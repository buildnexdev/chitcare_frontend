import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FocusEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildSuitFileSettlementPayload,
  emptySuitFileSettlementForm,
  recordToSuitFileSettlementForm,
  SETTLE_TYPE_OPTIONS,
  suitFileSettlementApi,
  type SuitFileSettlementFormValues,
} from '../../services/suitFileSettlementService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/suite-file-settlement-entry-list';

export default function SuitFileSettlementFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const settlementId = id ? Number(id) : null;
  const isEdit = settlementId !== null && !Number.isNaN(settlementId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        suitFileNo: Yup.string().required('Suit file number is required'),
        settleDate: Yup.string().required('Settlement date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileSettlementFormValues>(
    emptySuitFileSettlementForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Suit File Settlement Entry' : 'Suit File Settlement Entry';

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data))
      .catch(() => setBranches([]));
  }, []);

  useEffect(() => {
    if (!isEdit || settlementId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void suitFileSettlementApi
      .get(settlementId)
      .then((record) => {
        if (!cancelled) setInitialValues(recordToSuitFileSettlementForm(record));
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load settlement.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, settlementId]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) return;
    try {
      const preview = await suitFileSettlementApi.preview(Number(branchId), suitFileNo.trim());
      void setFieldValue('suitFileId', String(preview.suitFileId));
      void setFieldValue('suitFileNo', preview.suitFileNo || suitFileNo.trim());
      void setFieldValue('subscriberName', preview.subscriberName ?? '');
      void setFieldValue('chitReference', preview.chitReference ?? '');
      void setFieldValue('memberAddress', preview.memberAddress ?? '');
      void setFieldValue('sfDate', preview.sfDate ?? '');
      void setFieldValue('sfAmount', String(preview.sfAmount ?? ''));
      void setFieldValue('decreeDate', preview.decreeDate ?? '');
      void setFieldValue('decreeAmount', String(preview.decreeAmount ?? 0));
      void setFieldValue('intAsOnDecree', String(preview.intAsOnDecree ?? 0));
      void setFieldValue('interestAsOnEp', String(preview.interestAsOnEp ?? 0));
      void setFieldValue('totalInterest', String(preview.totalInterest ?? 0));
      void setFieldValue('noOfDays', String(preview.noOfDays ?? 0));
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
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
        description="Transactions → Suite File → Suit File Settlement Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileSettlementPayload(values);
          try {
            if (isEdit && settlementId) {
              await suitFileSettlementApi.update(settlementId, payload);
              setSuccessMessage('Suit Filed Settlement Inserted successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/suit-file-settlements', payload);
            const envelope = response.data as ApiEnvelope<{ settlementId: number }>;
            setSuccessMessage(
              envelope.message || 'Suit Filed Settlement Inserted successfully.'
            );
            helpers.resetForm({ values: emptySuitFileSettlementForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save settlement.'));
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
                  <h6 className="member-receipt-panel-title">Settlement Entry</h6>
                  <div className="row g-2">
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Branch
                      </label>
                      <Field as="select" name="branchId" className="form-select form-select-sm">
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
                      <ErrorMessage name="suitFileNo" component="div" className="text-danger small" />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Settle Date
                      </label>
                      <Field type="date" name="settleDate" className="form-control form-control-sm" />
                      <ErrorMessage name="settleDate" component="div" className="text-danger small" />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">Settle Type</label>
                      <Field as="select" name="settleType" className="form-select form-select-sm">
                        {SETTLE_TYPE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">Settle Amount</label>
                      <Field name="settleAmount" className="form-control form-control-sm text-end" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Authorized By</label>
                      <Field name="authorizedBy" className="form-control form-control-sm" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Remarks</label>
                      <Field as="textarea" name="remarks" className="form-control form-control-sm" rows={2} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel h-100">
                  <h6 className="member-receipt-panel-title">Member / Suit File / Decree Info</h6>
                  <div className="row g-2">
                    <div className="col-12">
                      <label className="form-label small mb-1">Name</label>
                      <Field name="subscriberName" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Chit Reference</label>
                      <Field name="chitReference" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Address</label>
                      <Field
                        as="textarea"
                        name="memberAddress"
                        className="form-control form-control-sm"
                        rows={2}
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
                    <div className="col-6">
                      <label className="form-label small mb-1">Decree Date</label>
                      <Field type="date" name="decreeDate" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">Decree Amount</label>
                      <Field name="decreeAmount" className="form-control form-control-sm text-end" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">Int. as on Decree</label>
                      <Field name="intAsOnDecree" className="form-control form-control-sm text-end" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">Interest as on EP</label>
                      <Field name="interestAsOnEp" className="form-control form-control-sm text-end" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">Total Interest</label>
                      <Field name="totalInterest" className="form-control form-control-sm text-end" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">No of Days</label>
                      <Field name="noOfDays" className="form-control form-control-sm text-end" readOnly />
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
                  resetForm({ values: emptySuitFileSettlementForm() });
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