/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payment form page for the bid payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, Ticket, UserRound, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  bidPaymentApi,
  buildBidPaymentPayload,
  emptyBidPaymentForm,
  recordToBidPaymentForm,
  type BidPaymentFormValues,
} from '../../services/bidPaymentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/member-receipt.css';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/bid-payment-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const clearedPosition: Partial<BidPaymentFormValues> = {
  groupMemberId: '',
  paidTo: '',
  memberAddress: '',
  currentInstallment: '',
  defaultsCount: '0',
  paidUpTo: '',
  auctionOn: '',
  instMonthYear: '',
  chitAmount: '0',
  companyCommission: '0',
  bidAmount: '0',
  bidPayable: '0',
  bpAdj: '0',
  bidAdvAdj: '0',
  paidAmt: '0',
  netPayable: '0',
};

/*
 * This function is used to define the previewToPatch type.
*/
const previewToPatch = (preview: Record<string, unknown>): Partial<BidPaymentFormValues> => ({
  groupMemberId: String(preview.groupMemberId ?? ''),
  paidTo: (preview.paidTo as string) || '',
  memberAddress: (preview.memberAddress as string) || '',
  currentInstallment: (preview.currentInstallment as string) || '',
  defaultsCount: String(preview.defaultsCount ?? 0),
  paidUpTo: (preview.paidUpTo as string) || '',
  auctionOn: preview.auctionOn ? String(preview.auctionOn).slice(0, 10) : '',
  instMonthYear: (preview.instMonthYear as string) || '',
  chitAmount: String(preview.chitAmount ?? 0),
  companyCommission: String(preview.companyCommission ?? 0),
  bidAmount: String(preview.bidAmount ?? 0),
  bidPayable: String(preview.bidPayable ?? 0),
  bpAdj: String(preview.bpAdj ?? 0),
  bidAdvAdj: String(preview.bidAdvAdj ?? 0),
  paidAmt: String(preview.paidAmt ?? 0),
  netPayable: String(preview.netPayable ?? 0),
});

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  groupMemberId: Yup.string().required('Subscriber could not be found for this ticket'),
  paymentSeries: Yup.string()
    .trim()
    .required('Series is required')
    .max(10, 'Max 10 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  paymentNo: Yup.string()
    .trim()
    .max(10, 'Max 10 digits')
    .matches(/^\d*$/, 'Payment number must be digits only'),
  paymentDate: Yup.string()
    .required('Transaction date is required')
    .test('not-future', 'Transaction date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-auction', 'Transaction date cannot be before the auction date', function (value) {
      const auctionOn = String(this.parent.auctionOn ?? '').slice(0, 10);
      return !value || !auctionOn || value >= auctionOn;
    }),
  accountId: Yup.string().required('Cash / Bank account is required'),
  amount: moneyField('Amount')
    .required('Amount is required')
    .test('gt0', 'Amount must be greater than zero', (value) => num(value) > 0)
    .test('within-payable', 'Amount cannot exceed the net payable', function (value) {
      return !this.parent.groupMemberId || num(value) <= num(this.parent.netPayable);
    }),
  narration: Yup.string().trim().max(250, 'Max 250 characters'),
  chequeNumber: Yup.string()
    .trim()
    .max(20, 'Max 20 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  chequeDate: Yup.string().when('chequeNumber', ([chequeNumber], field) =>
    String(chequeNumber ?? '').trim() ? field.required('Cheque date is required') : field
  ),
});

/*
 * This function is used to define the BidPaymentFormPage type.
*/
export default function BidPaymentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = id ? Number(id) : null;
  const isEdit = paymentId !== null && !Number.isNaN(paymentId);

  const [initialValues, setInitialValues] = useState<BidPaymentFormValues>(emptyBidPaymentForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const loadTickets = useCallback(async (groupId: string) => {
    if (!groupId) {
      setTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const result = await memberReceiptApi.groupMembers(Number(groupId));
      setTickets(result.data ?? []);
    } catch {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
      accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
    ]).then(([branchResult, groupResult, accountResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
      setAccounts(accountResult.status === 'fulfilled' ? accountResult.value.data : []);
      if (!isEdit && branchRows.length === 1) {
        const only = String(branchRows[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
      }
    });
  }, [isEdit]);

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
        const record = await bidPaymentApi.get(paymentId);
        if (cancelled) return;
        const form = recordToBidPaymentForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bid payment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, paymentId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<BidPaymentFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await bidPaymentApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      const net = Number(preview.netPayable ?? 0);
      setValues({
        ...previewToPatch(preview),
        ...(!isEdit && net > 0 ? { amount: String(net) } : {}),
      });
      if (!isEdit) {
        const next = await bidPaymentApi.nextNumber(Number(branchId), 'BPY');
        setValues({ paymentSeries: next.paymentSeries || 'BPY', paymentNo: String(next.paymentNo) });
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load payment position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: BidPaymentFormValues,
    helpers: FormikHelpers<BidPaymentFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildBidPaymentPayload(values);
      if (isEdit && paymentId) {
        await bidPaymentApi.update(paymentId, payload);
        navigate(LIST_PATH, { state: { flash: 'Bid payment updated successfully.' } });
        return;
      }
      await bidPaymentApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Bid payment of ₹${money(num(values.amount))} saved for ${values.paidTo}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bid payment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<HandCoins size={18} />}
      title={isEdit ? 'Edit Bid Payment' : 'New Bid Payment'}
      subtitle="Transactions → Members → Bid Payment Entry"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, setFieldValue, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof BidPaymentFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<BidPaymentFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const noAuction = Boolean(values.groupMemberId) && !values.auctionOn && !loadingPreview;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Ticket">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              patch({
                                branchId: event.target.value,
                                groupId: '',
                                ticketNumber: '',
                                ...clearedPosition,
                              });
                              setTickets([]);
                              setPreviewError(null);
                            }}
                          >
                            <option value="">Select branch</option>
                            {branches.map((branch) => (
                              <option key={branch.branchID} value={String(branch.branchID)}>
                                {branch.branchName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="groupId">Group</ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            className={`form-select${invalid('groupId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '', ...clearedPosition });
                              setPreviewError(null);
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'Select group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((group) => (
                              <option key={group.groupId} value={String(group.groupId)}>
                                {group.groupCode} — {group.groupName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="groupId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="ticketNumber">Ticket</ReqLabel>
                          <Field
                            as="select"
                            id="ticketNumber"
                            name="ticketNumber"
                            disabled={isEdit || !values.groupId || loadingTickets}
                            className={`form-select${invalid('ticketNumber') || invalid('groupMemberId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              void setFieldValue('ticketNumber', ticketNumber);
                              void loadPreview(values.branchId, values.groupId, ticketNumber, patch);
                            }}
                          >
                            <option value="">
                              {!values.groupId
                                ? 'Select group first'
                                : loadingTickets
                                  ? 'Loading tickets…'
                                  : tickets.length
                                    ? 'Select ticket'
                                    : 'No tickets in this group'}
                            </option>
                            {values.ticketNumber &&
                            !tickets.some(
                              (t) => (t.ticketNumber || t.chitNumber) === values.ticketNumber
                            ) ? (
                              <option value={values.ticketNumber}>{values.ticketNumber}</option>
                            ) : null}
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? (
                                <option key={ticket.groupMemberId} value={value}>
                                  {value} — {ticket.subscriberName}
                                </option>
                              ) : null;
                            })}
                          </Field>
                          <MasterFieldError name="ticketNumber" />
                          {values.ticketNumber && !previewError ? (
                            <MasterFieldError name="groupMemberId" />
                          ) : null}
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="paidTo">Paid To</ReqLabel>
                          <Field
                            id="paidTo"
                            name="paidTo"
                            readOnly
                            placeholder={loadingPreview ? 'Loading…' : 'Auto-filled from ticket'}
                            className="form-control"
                          />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                        {noAuction ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">
                              No auction entry was found for this ticket — the payable is estimated from
                              the chit value.
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Wallet size={15} />} title="Payment Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="paymentSeries">Series &amp; No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="paymentSeries"
                              name="paymentSeries"
                              readOnly={isEdit}
                              maxLength={10}
                              className={`form-control${invalid('paymentSeries')}`}
                              style={{ maxWidth: 90 }}
                            />
                            <Field
                              id="paymentNo"
                              name="paymentNo"
                              readOnly={isEdit}
                              inputMode="numeric"
                              maxLength={10}
                              placeholder="Auto"
                              className={`form-control${invalid('paymentNo')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('paymentNo', event.target.value.replace(/\D/g, ''))
                              }
                            />
                          </div>
                          <MasterFieldError name="paymentSeries" />
                          <MasterFieldError name="paymentNo" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="paymentDate">Transaction Date</ReqLabel>
                          <Field
                            id="paymentDate"
                            name="paymentDate"
                            type="date"
                            max={todayIso()}
                            min={values.auctionOn || undefined}
                            className={`form-control${invalid('paymentDate')}`}
                          />
                          <MasterFieldError name="paymentDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="amount">Amount (₹)</ReqLabel>
                          <Field
                            id="amount"
                            name="amount"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('amount')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('amount', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="amount" />
                        </div>
                        <div className="col-12">
                          <ReqLabel required htmlFor="accountId">Cash / Bank A/c</ReqLabel>
                          <Field
                            as="select"
                            id="accountId"
                            name="accountId"
                            className={`form-select${invalid('accountId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const accountId = event.target.value;
                              const account = accounts.find(
                                (row) => String(row.accountId) === accountId
                              );
                              patch({ accountId, accountName: account?.accountName ?? '' });
                            }}
                          >
                            <option value="">Select account</option>
                            {accounts.map((account) => (
                              <option key={account.accountId} value={String(account.accountId)}>
                                {account.accountName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="accountId" />
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="narration">Narration</ReqLabel>
                          <Field
                            id="narration"
                            name="narration"
                            as="textarea"
                            rows={2}
                            maxLength={250}
                            placeholder="Optional note for this payment"
                            className={`form-control${invalid('narration')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="narration" />
                            <small className="text-muted ms-auto">{values.narration.length}/250</small>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<CreditCard size={15} />}
                      title="Cheque Details"
                      hint="Leave blank for cash payments."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="chequeNumber">Cheque Number</ReqLabel>
                          <Field
                            id="chequeNumber"
                            name="chequeNumber"
                            maxLength={20}
                            className={`form-control${invalid('chequeNumber')}`}
                          />
                          <MasterFieldError name="chequeNumber" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required={Boolean(values.chequeNumber.trim())} htmlFor="chequeDate">
                            Cheque Date
                          </ReqLabel>
                          <Field
                            id="chequeDate"
                            name="chequeDate"
                            type="date"
                            className={`form-control${invalid('chequeDate')}`}
                          />
                          <MasterFieldError name="chequeDate" />
                        </div>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <UserRound size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {loadingPreview ? 'Loading member…' : values.paidTo || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.groupMemberId
                              ? `Ticket ${values.ticketNumber} · Auction on ${formatDate(values.auctionOn)}`
                              : 'Pick a group and ticket to see the payment position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Chit Amount</span>
                          <strong>₹{money(num(values.chitAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Bid Amount</span>
                          <strong>₹{money(num(values.bidAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Comp. Comm.</span>
                          <strong>₹{money(num(values.companyCommission))}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Bid Payable</span>
                          <strong>₹{money(num(values.bidPayable))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Less BP adj.</dt>
                        <dd>₹{money(num(values.bpAdj))}</dd>
                        <dt>Less B.Adv adj.</dt>
                        <dd>₹{money(num(values.bidAdvAdj))}</dd>
                        <dt>Less paid</dt>
                        <dd>₹{money(num(values.paidAmt))}</dd>
                        <dt>This payment</dt>
                        <dd>₹{money(num(values.amount))}</dd>
                        <dt>Inst. month</dt>
                        <dd>{values.instMonthYear || '—'}</dd>
                        <dt>Current inst.</dt>
                        <dd>{values.currentInstallment || '—'}</dd>
                        <dt>Defaults</dt>
                        <dd>{values.defaultsCount || '0'}</dd>
                        <dt>Paid up to</dt>
                        <dd>{values.paidUpTo || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Payment' : 'Save Payment'}
                  onCancel={() => navigate(LIST_PATH)}
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
