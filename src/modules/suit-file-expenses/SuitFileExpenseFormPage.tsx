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
  buildSuitFileExpensePayload,
  emptySuitFileExpenseForm,
  FEE_FIELD_KEYS,
  recordToSuitFileExpenseForm,
  sumSuitFileExpenseFees,
  suitFileExpenseApi,
  type SuitFileExpenseFormValues,
} from '../../services/suitFileExpenseService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/suite-file-expenses-entry-list';

const money = (value: number) =>
  Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const FEE_LABELS: Record<(typeof FEE_FIELD_KEYS)[number], string> = {
  vakalatFee: 'Vakalat Fee',
  courtFee: 'Court Fee',
  petitionFee: 'Petition Fee',
  processFee: 'Process Fee',
  typingCharges: 'Typing Charges',
  advocateFee: 'Advocate Fee',
  miscExpenses: 'Misc Expenses',
  advertisementFee: 'Advertisement Fee',
  beta: 'Beta',
};

export default function SuitFileExpenseFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const expenseId = id ? Number(id) : null;
  const isEdit = expenseId !== null && !Number.isNaN(expenseId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        suitFileNo: Yup.string().required('Suit file number is required'),
        expenseDate: Yup.string().required('Transaction date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileExpenseFormValues>(
    emptySuitFileExpenseForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Suit File Expenses Entry' : 'Suite File Expenses Entry';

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
    if (!isEdit || expenseId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileExpenseApi.get(expenseId);
        if (!cancelled) setInitialValues(recordToSuitFileExpenseForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load expense entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, expenseId]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) return;
    try {
      const preview = await suitFileExpenseApi.preview(Number(branchId), suitFileNo.trim());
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
      <PageHeader title={title} description="Transactions → Suite File → Suite File Expenses Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileExpensePayload(values);
          try {
            if (isEdit && expenseId) {
              await suitFileExpenseApi.update(expenseId, payload);
              setSuccessMessage('Suit File Expenses have been inserted successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/suit-file-expenses', payload);
            const envelope = response.data as ApiEnvelope<{ expenseId: number }>;
            setSuccessMessage(
              envelope.message || 'Suit File Expenses have been inserted successfully.'
            );
            helpers.resetForm({ values: emptySuitFileExpenseForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save suit file expense.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => {
          const feeTotal = sumSuitFileExpenseFees(values);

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
                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Expenses Entry</h6>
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
                              void suitFileExpenseApi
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
                        <ErrorMessage name="suitFileNo" component="div" className="text-danger small" />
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
                          name="expenseDate"
                          className="form-control form-control-sm"
                        />
                        <ErrorMessage name="expenseDate" component="div" className="text-danger small" />
                      </div>

                      {FEE_FIELD_KEYS.map((key) => (
                        <div key={key} className="col-6 col-md-4">
                          <label className="form-label small mb-1">{FEE_LABELS[key]}</label>
                          <Field name={key} className="form-control form-control-sm text-end" />
                        </div>
                      ))}

                      <div className="col-12 col-md-4">
                        <label className="form-label small mb-1">Total</label>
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
                  disabled={isSubmitting || feeTotal <= 0}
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
                    resetForm({ values: emptySuitFileExpenseForm() });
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