import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import {
  buildCreditBalanceReturnPayload,
  creditBalanceReturnApi,
  emptyCreditBalanceReturnForm,
  recordToCreditBalanceReturnForm,
  type CreditBalanceReturnFormValues,
} from '../../services/creditBalanceReturnService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/credit-balance-return-entry-list';

const money = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
};

const applyPreview = (
  preview: Record<string, unknown>,
  setFieldValue: (field: string, value: unknown) => void
) => {
  void setFieldValue('groupMemberId', String(preview.groupMemberId ?? ''));
  void setFieldValue('paidTo', (preview.paidTo as string) || '');
  void setFieldValue('memberAddress', (preview.memberAddress as string) || '');
  void setFieldValue('payable', String(preview.payable ?? 0));
  void setFieldValue('paid', String(preview.paid ?? 0));
  void setFieldValue('netPayable', String(preview.netPayable ?? 0));
};

export default function CreditBalanceReturnFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const returnId = id ? Number(id) : null;
  const isEdit = returnId !== null && !Number.isNaN(returnId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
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

  const [initialValues, setInitialValues] = useState<CreditBalanceReturnFormValues>(
    emptyCreditBalanceReturnForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Credit Balance Return Entry' : 'Credit Balance Return Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult, accountResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
      setAccounts(accountResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || returnId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await creditBalanceReturnApi.get(returnId);
        if (!cancelled) setInitialValues(recordToCreditBalanceReturnForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load credit balance return.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, returnId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    try {
      const preview = await creditBalanceReturnApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      applyPreview(preview, setFieldValue);
      if (!isEdit) {
        const next = await creditBalanceReturnApi.nextNumber(Number(branchId), 'CBR');
        void setFieldValue('paymentSeries', next.paymentSeries || 'CBR');
        void setFieldValue('paymentNo', String(next.paymentNo));
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member position.'));
      void setFieldValue('paidTo', '');
      void setFieldValue('memberAddress', '');
      void setFieldValue('payable', '0');
      void setFieldValue('paid', '0');
      void setFieldValue('netPayable', '0');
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
        description="Transactions → Members → Credit Balance Return Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildCreditBalanceReturnPayload(values);
          try {
            if (isEdit && returnId) {
              await creditBalanceReturnApi.update(returnId, payload);
              setSuccessMessage('Credit balance return updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/credit-balance-returns', payload);
            const envelope = response.data as ApiEnvelope<{ returnId: number }>;
            setSuccessMessage(
              envelope.message || 'credit balance entry details is inserted successfully'
            );
            helpers.resetForm({ values: emptyCreditBalanceReturnForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save credit balance return.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}
            {previewError ? (
              <div className="alert alert-warning py-2 mb-0">{previewError}</div>
            ) : null}

            <div className="row g-3 align-items-start">
              <div className="col-12 col-xl-7">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Credit Balance Return</h6>
                  <div className="row g-2">
                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Branch <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select"
                        disabled={isEdit}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('branchId', event.target.value);
                          void setFieldValue('groupId', '');
                          void setFieldValue('ticketNumber', '');
                          void setFieldValue('paidTo', '');
                        }}
                      >
                        <option value="">Select</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage name="branchId" component="div" className="text-danger small" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Group &amp; Tkt <span className="text-danger">*</span>
                      </label>
                      <div className="d-flex gap-2">
                        <Field
                          as="select"
                          name="groupId"
                          className="form-select"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('groupId', event.target.value);
                            void setFieldValue('ticketNumber', '');
                            void setFieldValue('paidTo', '');
                          }}
                        >
                          <option value="">Group</option>
                          {groupsForBranch(values.branchId).map((group) => (
                            <option key={group.groupId} value={String(group.groupId)}>
                              {group.groupCode || group.groupName}
                            </option>
                          ))}
                        </Field>
                        <Field
                          name="ticketNumber"
                          className="form-control"
                          style={{ maxWidth: 90 }}
                          disabled={isEdit}
                          onBlur={() =>
                            void loadPreview(
                              values.branchId,
                              values.groupId,
                              values.ticketNumber,
                              setFieldValue
                            )
                          }
                        />
                      </div>
                      <ErrorMessage name="groupId" component="div" className="text-danger small" />
                      <ErrorMessage
                        name="ticketNumber"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Paid To</label>
                      <Field name="paidTo" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Series &amp; No</label>
                      <div className="d-flex gap-2">
                        <Field
                          name="paymentSeries"
                          className="form-control"
                          style={{ maxWidth: 100 }}
                          readOnly={isEdit}
                        />
                        <Field
                          name="paymentNo"
                          className="form-control"
                          style={{ maxWidth: 90 }}
                          readOnly={isEdit}
                        />
                      </div>
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Tran Date <span className="text-danger">*</span>
                      </label>
                      <Field name="paymentDate" type="date" className="form-control" />
                      <ErrorMessage
                        name="paymentDate"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">
                        All Accounts <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
                        name="accountId"
                        className="form-select"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const accountId = event.target.value;
                          void setFieldValue('accountId', accountId);
                          const account = accounts.find(
                            (row) => String(row.accountId) === accountId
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
                      <ErrorMessage
                        name="accountId"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Narration</label>
                      <Field as="textarea" name="narration" className="form-control" rows={2} />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Amount <span className="text-danger">*</span>
                      </label>
                      <Field name="amount" className="form-control" />
                      <ErrorMessage name="amount" component="div" className="text-danger small" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Cheque Number</label>
                      <Field name="chequeNumber" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Cheque Date</label>
                      <Field name="chequeDate" type="date" className="form-control" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Member Information</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Name</div>
                    <div className="value is-danger">{values.paidTo || '—'}</div>
                    <div className="label">Address</div>
                    <div className="value is-danger">{values.memberAddress || '—'}</div>
                  </div>
                </div>

                <div className="member-receipt-panel mt-3">
                  <h6 className="member-receipt-panel-title">Status</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Payable</div>
                    <div className="value is-danger">{money(values.payable)}</div>
                    <div className="label">Paid</div>
                    <div className="value is-danger">{money(values.paid)}</div>
                    <div className="label">Net Payable</div>
                    <div className="value is-danger">{money(values.netPayable)}</div>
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
                disabled={isSubmitting || (!dirty && !successMessage)}
                onClick={() => {
                  setSuccessMessage(null);
                  setPreviewError(null);
                  resetForm({ values: emptyCreditBalanceReturnForm() });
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