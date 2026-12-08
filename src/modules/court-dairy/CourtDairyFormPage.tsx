import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FocusEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildCourtDairyPayload,
  CASE_STATUS_OPTIONS,
  emptyCourtDairyForm,
  recordToCourtDairyForm,
  courtDairyApi,
  type CourtDairyFormValues,
} from '../../services/courtDairyService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/court-dairy-entry-list';

export default function CourtDairyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dairyId = id ? Number(id) : null;
  const isEdit = dairyId !== null && !Number.isNaN(dairyId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        suitFileNo: Yup.string().required('Suit file number is required'),
        entryDate: Yup.string().required('Transaction date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<CourtDairyFormValues>(emptyCourtDairyForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit
    ? 'Edit Court Dairy Particulars Entry'
    : 'Court Dairy Particulars Entry';

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || dairyId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await courtDairyApi.get(dairyId);
        if (!cancelled) setInitialValues(recordToCourtDairyForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load court dairy entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, dairyId]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) return;
    try {
      const preview = await courtDairyApi.preview(Number(branchId), suitFileNo.trim());
      void setFieldValue('suitFileId', String(preview.suitFileId));
      void setFieldValue('suitFileNo', preview.suitFileNo || suitFileNo.trim());
      void setFieldValue('subscriberName', preview.subscriberName ?? '');
      void setFieldValue('chitReference', preview.chitReference ?? '');
      void setFieldValue('memberAddress', preview.memberAddress ?? '');
      void setFieldValue('sfDate', preview.sfDate ?? '');
      void setFieldValue('sfAmount', String(preview.sfAmount ?? ''));
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
      void setFieldValue('suitFileId', '');
      void setFieldValue('subscriberName', '');
      void setFieldValue('chitReference', '');
      void setFieldValue('memberAddress', '');
      void setFieldValue('sfDate', '');
      void setFieldValue('sfAmount', '');
    }
  };

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title={title}
        description="Transactions → Suite File → Court Dairy Particulars Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildCourtDairyPayload(values);
          try {
            if (isEdit && dairyId) {
              await courtDairyApi.update(dairyId, payload);
              setSuccessMessage('Court Dairy Particulars have been inserted successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/court-dairy', payload);
            const envelope = response.data as ApiEnvelope<{ dairyId: number }>;
            setSuccessMessage(
              envelope.message || 'Court Dairy Particulars have been inserted successfully.'
            );
            const branchId = values.branchId;
            const reset = emptyCourtDairyForm();
            if (branchId) {
              reset.branchId = branchId;
              try {
                const next = await courtDairyApi.nextNumber(Number(branchId), 'SFT');
                reset.paymentSeries = next.paymentSeries;
                reset.paymentNo = String(next.paymentNo);
              } catch {
                /* ignore */
              }
            }
            helpers.resetForm({ values: reset });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save court dairy particulars.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {previewError ? (
              <div className="alert alert-warning py-2 mb-0">{previewError}</div>
            ) : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}

            <div className="row g-3 align-items-start">
              <div className="col-12 col-xl-7">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Court Dairy Particulars</h6>
                  <div className="row g-2">
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Branch
                      </label>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select form-select-sm"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('branchId', event.target.value);
                          if (!isEdit && event.target.value) {
                            void courtDairyApi
                              .nextNumber(Number(event.target.value), values.paymentSeries)
                              .then((next) => {
                                void setFieldValue('paymentSeries', next.paymentSeries);
                                void setFieldValue('paymentNo', String(next.paymentNo));
                              })
                              .catch(() => undefined);
                          }
                        }}
                      >
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage name="branchId" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Suit File No
                      </label>
                      <Field
                        name="suitFileNo"
                        className="form-control form-control-sm"
                        onBlur={(event: FocusEvent<HTMLInputElement>) => {
                          void loadPreview(values.branchId, event.target.value, setFieldValue);
                        }}
                      />
                      <ErrorMessage
                        name="suitFileNo"
                        component="div"
                        className="text-danger small"
                      />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">Series</label>
                      <Field name="paymentSeries" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">No</label>
                      <Field name="paymentNo" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Tran Date
                      </label>
                      <Field
                        type="date"
                        name="entryDate"
                        className="form-control form-control-sm"
                      />
                      <ErrorMessage name="entryDate" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Case Status</label>
                      <Field as="select" name="caseStatus" className="form-select form-select-sm">
                        <option value="">Select status</option>
                        {CASE_STATUS_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Next Hearing</label>
                      <Field
                        type="date"
                        name="nextHearingDate"
                        className="form-control form-control-sm"
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Case Stage</label>
                      <Field
                        as="textarea"
                        name="caseStage"
                        className="form-control form-control-sm"
                        rows={2}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Remarks</label>
                      <Field
                        as="textarea"
                        name="remarks"
                        className="form-control form-control-sm"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel h-100">
                  <h6 className="member-receipt-panel-title">Member Information</h6>
                  <div className="row g-2">
                    <div className="col-12">
                      <label className="form-label small mb-1">Name</label>
                      <Field
                        name="subscriberName"
                        className="form-control form-control-sm"
                        readOnly
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Chit Reference</label>
                      <Field
                        name="chitReference"
                        className="form-control form-control-sm"
                        readOnly
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Address</label>
                      <Field
                        as="textarea"
                        name="memberAddress"
                        className="form-control form-control-sm"
                        rows={3}
                        readOnly
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">SF Date</label>
                      <Field type="date" name="sfDate" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">SF Amount</label>
                      <Field name="sfAmount" className="form-control form-control-sm text-end" readOnly />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3">
              <button
                type="submit"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
              >
                <Save size={15} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => {
                  setSuccessMessage(null);
                  setPreviewError(null);
                  resetForm({ values: emptyCourtDairyForm() });
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                onClick={() => navigate(LIST_PATH)}
              >
                <List size={15} />
                Go To List
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}