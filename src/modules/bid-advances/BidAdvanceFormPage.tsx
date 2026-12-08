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
  bidAdvanceApi,
  buildBidAdvancePayload,
  emptyBidAdvanceForm,
  recordToBidAdvanceForm,
  type BidAdvanceFormValues,
} from '../../services/bidAdvanceService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/bid-advance-entry-list';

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
  void setFieldValue('currentInstallment', (preview.currentInstallment as string) || '');
  void setFieldValue('defaultsCount', String(preview.defaultsCount ?? 0));
  void setFieldValue('paidUpTo', (preview.paidUpTo as string) || '');
  void setFieldValue('chitAmount', String(preview.chitAmount ?? 0));
  void setFieldValue('companyCommission', String(preview.companyCommission ?? 0));
  void setFieldValue('advanceAmount', String(preview.advanceAmount ?? 0));
  void setFieldValue('lessAdjAmount', String(preview.lessAdjAmount ?? 0));
  void setFieldValue('totalPaid', String(preview.totalPaid ?? 0));
};

export default function BidAdvanceFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const advanceId = id ? Number(id) : null;
  const isEdit = advanceId !== null && !Number.isNaN(advanceId);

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

  const [initialValues, setInitialValues] = useState<BidAdvanceFormValues>(emptyBidAdvanceForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Bid Advance Entry' : 'Bid Advance Entry';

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
    if (!isEdit || advanceId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await bidAdvanceApi.get(advanceId);
        if (!cancelled) setInitialValues(recordToBidAdvanceForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bid advance.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, advanceId]);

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
      const preview = await bidAdvanceApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      applyPreview(preview, setFieldValue);
      if (!isEdit) {
        const next = await bidAdvanceApi.nextNumber(Number(branchId), 'BPA');
        void setFieldValue('paymentSeries', next.paymentSeries || 'BPA');
        void setFieldValue('paymentNo', String(next.paymentNo));
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member position.'));
      void setFieldValue('paidTo', '');
      void setFieldValue('memberAddress', '');
      void setFieldValue('chitAmount', '0');
      void setFieldValue('companyCommission', '0');
      void setFieldValue('advanceAmount', '0');
      void setFieldValue('lessAdjAmount', '0');
      void setFieldValue('totalPaid', '0');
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
      <PageHeader title={title} description="Transactions → Members → Bid Advance Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildBidAdvancePayload(values);
          try {
            if (isEdit && advanceId) {
              await bidAdvanceApi.update(advanceId, payload);
              setSuccessMessage('Bid advance updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/bid-advances', payload);
            const envelope = response.data as ApiEnvelope<{ advanceId: number }>;
            setSuccessMessage(
              envelope.message || 'credit balance entry details is inserted successfully.'
            );
            helpers.resetForm({ values: emptyBidAdvanceForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save bid advance.'));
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
                  <h6 className="member-receipt-panel-title">Bid Advance</h6>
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
                      <label className="form-label d-block">Type</label>
                      <div className="d-flex gap-3">
                        <label className="form-check">
                          <Field
                            type="radio"
                            name="advanceType"
                            value="Loan"
                            className="form-check-input"
                          />
                          <span className="form-check-label">Loan</span>
                        </label>
                        <label className="form-check">
                          <Field
                            type="radio"
                            name="advanceType"
                            value="BidAdvance"
                            className="form-check-input"
                          />
                          <span className="form-check-label">Bid Advance</span>
                        </label>
                      </div>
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
                        Trans Date <span className="text-danger">*</span>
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
                        Cash/Bank A/C <span className="text-danger">*</span>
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

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Interest</label>
                      <Field name="interest" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Amount <span className="text-danger">*</span>
                      </label>
                      <Field name="amount" className="form-control" />
                      <ErrorMessage name="amount" component="div" className="text-danger small" />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Narration</label>
                      <Field as="textarea" name="narration" className="form-control" rows={2} />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Cheque Number</label>
                      <Field name="chequeNumber" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Cheque Date</label>
                      <Field name="chequeDate" type="date" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Adj To</label>
                      <Field name="adjTo" className="form-control" />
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
                    <div className="label">Current Insta</div>
                    <div className="value is-danger">{values.currentInstallment || '—'}</div>
                    <div className="label">Default</div>
                    <div className="value is-danger">{values.defaultsCount || '0'}</div>
                    <div className="label">Paid Up To</div>
                    <div className="value is-danger">{values.paidUpTo || '—'}</div>
                  </div>
                </div>

                <div className="member-receipt-panel mt-3">
                  <h6 className="member-receipt-panel-title">Payment Position</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Chit Amount</div>
                    <div className="value is-danger">{money(values.chitAmount)}</div>
                    <div className="label">Comp Commission</div>
                    <div className="value is-danger">{money(values.companyCommission)}</div>
                    <div className="label">Advance Amount</div>
                    <div className="value is-danger">{money(values.advanceAmount)}</div>
                    <div className="label">Less Adj Amount</div>
                    <div className="value is-danger">{money(values.lessAdjAmount)}</div>
                    <div className="label">Total Paid</div>
                    <div className="value is-danger">{money(values.totalPaid)}</div>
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
                  resetForm({ values: emptyBidAdvanceForm() });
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