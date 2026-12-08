import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FocusEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  AWARD_FEE_FIELD_KEYS,
  buildSuitFileDecreePayload,
  computeDecreeSummary,
  emptySuitFileDecreeForm,
  recordToSuitFileDecreeForm,
  sumAwardDecreeFees,
  suitFileDecreeApi,
  type SuitFileDecreeFormValues,
} from '../../services/suitFileDecreeService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/decree-details-entry-list';

const money = (value: number) =>
  Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const AWARD_FEE_LABELS: Record<(typeof AWARD_FEE_FIELD_KEYS)[number], string> = {
  courtFee: 'Court Fee',
  advocateFee: 'Advocate Fee',
  processFee: 'Process Fee',
  typingCharges: 'Typing Charges',
  stampsMisc: 'Stamps & Misc',
  advertisement: 'Advertisement',
};

export default function SuitFileDecreeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const decreeId = id ? Number(id) : null;
  const isEdit = decreeId !== null && !Number.isNaN(decreeId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        suitFileNo: Yup.string().required('Suit file number is required'),
        principalAmount: Yup.string().required('Principal amount is required'),
        decreeAmount: Yup.string().required('Decree amount is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileDecreeFormValues>(
    emptySuitFileDecreeForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Decree Details Entry' : 'Decree Details Entry';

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
    if (!isEdit || decreeId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileDecreeApi.get(decreeId);
        if (!cancelled) setInitialValues(recordToSuitFileDecreeForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load decree entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, decreeId]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) return;
    try {
      const preview = await suitFileDecreeApi.preview(Number(branchId), suitFileNo.trim());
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
      <PageHeader title={title} description="Transactions → Suite File → Decree Details Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileDecreePayload(values);
          try {
            if (isEdit && decreeId) {
              await suitFileDecreeApi.update(decreeId, payload);
              setSuccessMessage('Suit File Decree has been Inserted Successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/suit-file-decrees', payload);
            const envelope = response.data as ApiEnvelope<{ decreeId: number }>;
            setSuccessMessage(
              envelope.message || 'Suit File Decree has been Inserted Successfully.'
            );
            helpers.resetForm({ values: emptySuitFileDecreeForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save suit file decree.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => {
          const feeTotal = sumAwardDecreeFees(values);
          const summary = computeDecreeSummary(values);

          return (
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
                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">Suit File Decree</h6>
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
                        <ErrorMessage
                          name="suitFileNo"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Principal Amt
                        </label>
                        <Field
                          name="principalAmount"
                          className="form-control form-control-sm text-end"
                        />
                        <ErrorMessage
                          name="principalAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Decree Amt
                        </label>
                        <Field name="decreeAmount" className="form-control form-control-sm text-end" />
                        <ErrorMessage
                          name="decreeAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small mb-1">Decree Date</label>
                        <Field
                          type="date"
                          name="decreeDate"
                          className="form-control form-control-sm"
                        />
                      </div>
                      <div className="col-6 col-md-6">
                        <label className="form-label small mb-1">Int Bfr Decree</label>
                        <Field
                          name="interestBefore"
                          className="form-control form-control-sm text-end"
                        />
                      </div>
                      <div className="col-6 col-md-6">
                        <label className="form-label small mb-1">Int Aft Decree</label>
                        <Field
                          name="interestAfter"
                          className="form-control form-control-sm text-end"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Award Of Decree Cost</h6>
                    <div className="row g-2">
                      {AWARD_FEE_FIELD_KEYS.map((key) => (
                        <div key={key} className="col-6 col-md-4">
                          <label className="form-label small mb-1">{AWARD_FEE_LABELS[key]}</label>
                          <Field name={key} className="form-control form-control-sm text-end" />
                        </div>
                      ))}
                      <div className="col-12 col-md-4">
                        <label className="form-label small mb-1">Decree Cost</label>
                        <input
                          className="form-control form-control-sm text-end fw-bold text-danger"
                          value={money(feeTotal)}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-xl-5">
                  <div className="member-receipt-panel mb-3">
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
                        <label className="form-label small mb-1">Address</label>
                        <Field
                          as="textarea"
                          name="memberAddress"
                          className="form-control form-control-sm"
                          rows={2}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>

                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">Suit File Information</h6>
                    <div className="row g-2">
                      <div className="col-12">
                        <label className="form-label small mb-1">Chit Reference</label>
                        <Field
                          name="chitReference"
                          className="form-control form-control-sm"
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

                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Decree Information</h6>
                    <div className="row g-2">
                      <div className="col-6">
                        <label className="form-label small mb-1">No of Days</label>
                        <input
                          className="form-control form-control-sm text-end"
                          value={summary.noOfDays}
                          readOnly
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small mb-1">Decree Amount</label>
                        <input
                          className="form-control form-control-sm text-end"
                          value={money(summary.decreeAmount)}
                          readOnly
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small mb-1">Interest Amount</label>
                        <input
                          className="form-control form-control-sm text-end"
                          value={money(summary.interestAmount)}
                          readOnly
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small mb-1">Cost of Decree</label>
                        <input
                          className="form-control form-control-sm text-end text-danger fw-bold"
                          value={money(summary.decreeCost)}
                          readOnly
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label small mb-1">Claim Amount</label>
                        <input
                          className="form-control form-control-sm text-end fw-bold"
                          value={money(summary.claimAmount)}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2 mt-3">
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2"
                  disabled={
                    isSubmitting ||
                    Number(values.principalAmount || 0) <= 0 ||
                    Number(values.decreeAmount || 0) <= 0
                  }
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
                    resetForm({ values: emptySuitFileDecreeForm() });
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
          );
        }}
      </Formik>
    </div>
  );
}