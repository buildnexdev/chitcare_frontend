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
  buildSuitFileEpDeclarationPayload,
  computeEpDeclarationAmounts,
  emptySuitFileEpDeclarationForm,
  EP_AWARD_FEE_KEYS,
  recordToSuitFileEpDeclarationForm,
  suitFileEpDeclarationApi,
  type SuitFileEpDeclarationFormValues,
} from '../../services/suitFileEpDeclarationService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/ep-declaration-entry-list';

const money = (value: number) =>
  Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const AWARD_LABELS: Record<(typeof EP_AWARD_FEE_KEYS)[number], string> = {
  courtFee: 'Court Fee',
  advocateFee: 'Advocate Fee',
  typingCharges: 'Typing Charges',
  stampsMisc: 'Stamps / Misc',
};

export default function SuitFileEpDeclarationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const epId = id ? Number(id) : null;
  const isEdit = epId !== null && !Number.isNaN(epId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        suitFileNo: Yup.string().required('Suit file number is required'),
        epDate: Yup.string().required('EP date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileEpDeclarationFormValues>(
    emptySuitFileEpDeclarationForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit EP Declaration Entry' : 'EP Declaration Entry';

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
    if (!isEdit || epId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileEpDeclarationApi.get(epId);
        if (!cancelled) setInitialValues(recordToSuitFileEpDeclarationForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load EP declaration.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, epId]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) return;
    try {
      const preview = await suitFileEpDeclarationApi.preview(Number(branchId), suitFileNo.trim());
      void setFieldValue('suitFileId', String(preview.suitFileId));
      void setFieldValue('suitFileNo', preview.suitFileNo || suitFileNo.trim());
      void setFieldValue('subscriberName', preview.subscriberName ?? '');
      void setFieldValue('chitReference', preview.chitReference ?? '');
      void setFieldValue('memberAddress', preview.memberAddress ?? '');
      void setFieldValue('sfDate', preview.sfDate ?? '');
      void setFieldValue('sfAmount', String(preview.sfAmount ?? ''));
      void setFieldValue('epFiledCount', String(preview.epFiledCount ?? 0));
      void setFieldValue('decreeDate', preview.decreeDate ?? '');
      void setFieldValue('decreeAmt', String(preview.decreeAmt ?? 0));
      void setFieldValue('decreeCost', String(preview.decreeCost ?? 0));
      void setFieldValue('interestAmt', String(preview.interestAmt ?? 0));
      void setFieldValue('decreeAmountInfo', preview.decreeAmountInfo ?? '');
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
      <PageHeader title={title} description="Transactions → Suite File → EP Declaration Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileEpDeclarationPayload(values);
          try {
            if (isEdit && epId) {
              await suitFileEpDeclarationApi.update(epId, payload);
              setSuccessMessage('Suit File EP has been Inserted Successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/suit-file-ep-declarations', payload);
            const envelope = response.data as ApiEnvelope<{ epId: number }>;
            setSuccessMessage(
              envelope.message || 'Suit File EP has been Inserted Successfully.'
            );
            helpers.resetForm({ values: emptySuitFileEpDeclarationForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save EP declaration.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => {
          const amounts = computeEpDeclarationAmounts(values);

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
                    <h6 className="member-receipt-panel-title">SUIT FILE EP</h6>
                    <div className="row g-2">
                      <div className="col-12 col-md-4">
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
                              void suitFileEpDeclarationApi
                                .nextNumber(Number(event.target.value))
                                .then((next) => void setFieldValue('epNo', next.epNo))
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
                      <div className="col-12 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> SF No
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
                      <div className="col-6 col-md-2">
                        <label className="form-label small mb-1">EP No</label>
                        <Field name="epNo" className="form-control form-control-sm" />
                      </div>
                      <div className="col-6 col-md-2">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> EP Date
                        </label>
                        <Field type="date" name="epDate" className="form-control form-control-sm" />
                        <ErrorMessage name="epDate" component="div" className="text-danger small" />
                      </div>
                    </div>
                  </div>

                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">EP AMOUNT</h6>
                    <div className="row g-2">
                      {(
                        [
                          ['decreeAmt', 'Decree Amount'],
                          ['decreeCost', 'Decree Cost'],
                          ['interestAmt', 'Interest Amount'],
                          ['totalAmt', 'Total Amount'],
                          ['lessPayment', 'Less Payment'],
                          ['lessInterest', 'Less Interest'],
                          ['balance', 'Balance'],
                        ] as const
                      ).map(([name, label]) => (
                        <div key={name} className="col-6 col-md-4">
                          <label className="form-label small mb-1">{label}</label>
                          {name === 'totalAmt' || name === 'balance' ? (
                            <input
                              className="form-control form-control-sm text-end fw-semibold"
                              readOnly
                              value={money(
                                name === 'totalAmt' ? amounts.totalAmt : amounts.balance
                              )}
                            />
                          ) : (
                            <Field name={name} className="form-control form-control-sm text-end" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">AWARD OF EP COST</h6>
                    <div className="row g-2">
                      {EP_AWARD_FEE_KEYS.map((key) => (
                        <div key={key} className="col-6 col-md-3">
                          <label className="form-label small mb-1">{AWARD_LABELS[key]}</label>
                          <Field name={key} className="form-control form-control-sm text-end" />
                        </div>
                      ))}
                      <div className="col-6 col-md-3">
                        <label className="form-label small mb-1">EP Cost</label>
                        <input
                          className="form-control form-control-sm text-end"
                          readOnly
                          value={money(amounts.epCost)}
                        />
                      </div>
                      <div className="col-6 col-md-3">
                        <label className="form-label small mb-1">Claim Amount</label>
                        <input
                          className="form-control form-control-sm text-end fw-bold text-danger"
                          readOnly
                          value={money(amounts.totalEpClaim)}
                        />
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
                        <label className="form-label small mb-1">EP Filed Count</label>
                        <Field name="epFiledCount" className="form-control form-control-sm text-end" readOnly />
                      </div>
                      <div className="col-6">
                        <label className="form-label small mb-1">Decree Date</label>
                        <Field type="date" name="decreeDate" className="form-control form-control-sm" readOnly />
                      </div>
                      <div className="col-12">
                        <label className="form-label small mb-1">Decree Amount Info</label>
                        <Field name="decreeAmountInfo" className="form-control form-control-sm" readOnly />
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
                    resetForm({ values: emptySuitFileEpDeclarationForm() });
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