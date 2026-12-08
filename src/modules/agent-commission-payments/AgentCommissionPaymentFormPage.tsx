import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Printer, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import {
  agentCommissionPaymentApi,
  buildAgentCommissionPaymentPayload,
  emptyAgentCommissionPaymentForm,
  recordToAgentCommissionPaymentForm,
  type AgentCommissionPaymentFormValues,
} from '../../services/agentCommissionPaymentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/agents/agent-commission-payment-entry-list';

const money = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
};

const formatDateDisplay = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function AgentCommissionPaymentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = id ? Number(id) : null;
  const isEdit = paymentId !== null && !Number.isNaN(paymentId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        billNo: Yup.string().required('Bill number is required'),
        paymentDate: Yup.string().required('Transaction date is required'),
        accountId: Yup.string().required('Account is required'),
        amount: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('Amount is required')
          .moreThan(0, 'Amount must be greater than zero')
          .required('Amount is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<AgentCommissionPaymentFormValues>(
    emptyAgentCommissionPaymentForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [billError, setBillError] = useState<string | null>(null);
  const [printAfterSave, setPrintAfterSave] = useState(false);

  const title = isEdit
    ? 'Edit Agent Commission Payment'
    : 'Agent Commission Payment Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, accountResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAccounts(accountResult.data);
    } catch {
      setBranches([]);
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || paymentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await agentCommissionPaymentApi.get(paymentId);
        if (!cancelled) setInitialValues(recordToAgentCommissionPaymentForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load commission payment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, paymentId]);

  const loadBillPreview = async (
    values: AgentCommissionPaymentFormValues,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setBillError(null);
    if (!values.branchId || !values.billNo) return;
    try {
      const preview = await agentCommissionPaymentApi.previewBill(
        Number(values.branchId),
        values.billSeries || 'AGCOM',
        Number(values.billNo)
      );
      void setFieldValue('billId', String(preview.billId));
      void setFieldValue('billSeries', preview.billSeries);
      void setFieldValue('billNo', String(preview.billNo));
      void setFieldValue('agentId', preview.agentId ? String(preview.agentId) : '');
      void setFieldValue('agentName', preview.agentName);
      void setFieldValue('billDate', preview.billDate ? String(preview.billDate).slice(0, 10) : '');
      void setFieldValue('billGrossAmount', String(preview.billGrossAmount ?? 0));
      void setFieldValue('tdsDeduction', String(preview.tdsAmount ?? 0));
      const net = Number(preview.finalBillAmount ?? 0);
      if (!isEdit && net > 0) {
        void setFieldValue('amount', String(net));
      }
    } catch (err: unknown) {
      setBillError(getApiMessage(err, 'Unable to load commission bill.'));
      void setFieldValue('agentName', '');
      void setFieldValue('billDate', '');
      void setFieldValue('billGrossAmount', '0');
    }
  };

  const submitForm = async (
    values: AgentCommissionPaymentFormValues,
    helpers: {
      setSubmitting: (value: boolean) => void;
      setStatus: (value?: string) => void;
      resetForm: (state?: { values: AgentCommissionPaymentFormValues }) => void;
    },
    shouldPrint: boolean
  ) => {
    setSuccessMessage(null);
    const payload = buildAgentCommissionPaymentPayload(values);
    try {
      if (isEdit && paymentId) {
        await agentCommissionPaymentApi.update(paymentId, payload);
        setSuccessMessage('Agent commission payment updated successfully.');
        if (shouldPrint) window.print();
        helpers.setSubmitting(false);
        return;
      }
      const response = await api.post('/agent-commission-payments', payload);
      const envelope = response.data as ApiEnvelope<{ paymentId: number }>;
      setSuccessMessage(
        envelope.message || 'Agent Commission payments inserted successfully'
      );
      if (shouldPrint) window.print();
      helpers.resetForm({ values: emptyAgentCommissionPaymentForm() });
      helpers.setSubmitting(false);
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save commission payment.'));
      helpers.setSubmitting(false);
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
        description="Transactions → Agents → Agent Commission Payment Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          await submitForm(values, helpers, printAfterSave);
          setPrintAfterSave(false);
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}
            {billError ? <div className="alert alert-warning py-2 mb-0">{billError}</div> : null}

            <div className="row g-3 align-items-start">
              <div className="col-12 col-xl-7">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Payment Entry</h6>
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
                            void agentCommissionPaymentApi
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
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">Series</label>
                      <Field name="paymentSeries" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">Payment No</label>
                      <Field name="paymentNo" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Bill Series
                      </label>
                      <Field name="billSeries" className="form-control form-control-sm" />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Bill No
                      </label>
                      <Field
                        name="billNo"
                        className="form-control form-control-sm"
                        onBlur={() => void loadBillPreview(values, setFieldValue)}
                      />
                      <ErrorMessage name="billNo" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Agent Name</label>
                      <Field name="agentName" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Trans Date
                      </label>
                      <Field type="date" name="paymentDate" className="form-control form-control-sm" />
                      <ErrorMessage name="paymentDate" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Bank / Other A/C
                      </label>
                      <Field
                        as="select"
                        name="accountId"
                        className="form-select form-select-sm"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('accountId', event.target.value);
                          const account = accounts.find(
                            (row) => String(row.accountId) === event.target.value
                          );
                          void setFieldValue('accountName', account?.accountName ?? '');
                        }}
                      >
                        <option value="">Select account</option>
                        {accounts.map((account) => (
                          <option key={account.accountId} value={String(account.accountId)}>
                            {account.accountName}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage name="accountId" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Narration</label>
                      <Field as="textarea" name="narration" className="form-control form-control-sm" rows={2} />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">TDS Deduction</label>
                      <Field name="tdsDeduction" className="form-control form-control-sm" />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">Receipt Adj</label>
                      <Field name="receiptAdj" className="form-control form-control-sm" />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Amount
                      </label>
                      <Field name="amount" className="form-control form-control-sm" />
                      <ErrorMessage name="amount" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Cheque Number</label>
                      <Field name="chequeNumber" className="form-control form-control-sm" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Cheque Date</label>
                      <Field type="date" name="chequeDate" className="form-control form-control-sm" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Agent Information</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Name</div>
                    <div className="value is-danger">{values.agentName || '—'}</div>
                    <div className="label">Bill Date</div>
                    <div className="value is-danger">{formatDateDisplay(values.billDate)}</div>
                    <div className="label">Bill Gross</div>
                    <div className="value is-danger">{money(values.billGrossAmount)}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3">
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => {
                  setPrintAfterSave(true);
                  const form = document.querySelector('form.member-receipt-form');
                  if (form instanceof HTMLFormElement) {
                    form.requestSubmit();
                  }
                }}
              >
                <Printer size={15} />
                Save &amp; Print
              </button>
              <button
                type="submit"
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => setPrintAfterSave(false)}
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
                  setBillError(null);
                  resetForm({ values: emptyAgentCommissionPaymentForm() });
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