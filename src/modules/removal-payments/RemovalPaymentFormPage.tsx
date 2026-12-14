/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal payment form page for the removal payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, ReceiptText, Ticket, UserRound, Wallet } from 'lucide-react';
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
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildRemovalPaymentPayload,
  emptyRemovalPaymentForm,
  recordToRemovalPaymentForm,
  removalPaymentApi,
  type RemovalPaymentFormValues,
} from '../../services/removalPaymentService';
import '../../styles/member-receipt.css';
import {
  money,
  moneyField,
  num,
  sanitizeMoney,
  todayIso,
} from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/payments-to-member-removal-entry-list';
const SERIES = 'CMP';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  cancelMember: Yup.string().test(
    'position',
    'No active member removal was found for this ticket',
    function (value) {
      return !this.parent.ticketNumber || Boolean(value?.trim());
    }
  ),
  paymentSeries: Yup.string()
    .trim()
    .max(10, 'Max 10 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  paymentNo: Yup.string()
    .trim()
    .max(10, 'Max 10 digits')
    .matches(/^\d*$/, 'Voucher number must be digits only'),
  paymentDate: Yup.string()
    .required('Transaction date is required')
    .test('not-future', 'Transaction date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-removal', 'Transaction date cannot be before the removal date', function (value) {
      const removed = String(this.parent.cancelledOn ?? '').slice(0, 10);
      return !value || !removed || value >= removed;
    }),
  accountId: Yup.string().required('Cash / Bank account is required'),
  boc: moneyField('B.O.C.'),
  inclCharges: moneyField('Incl. charges'),
  forfeited: moneyField('Forfeited'),
  amount: moneyField('Amount')
    .required('Amount is required')
    .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0),
  narration: Yup.string().trim().max(250, 'Max 250 characters'),
  chequeNumber: Yup.string()
    .trim()
    .max(20, 'Max 20 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  chequeDate: Yup.string().when('chequeNumber', ([chequeNumber], field) =>
    String(chequeNumber ?? '').trim() ? field.required('Cheque date is required') : field
  ),
});

const clearedPosition = {
  removalId: '',
  groupMemberId: '',
  cancelMember: '',
  memberAddress: '',
  enrollmentDate: '',
  cancelledOn: '',
  subscriptionPaid: '0',
  boc: '0',
  inclCharges: '0',
  stampsOther: '0',
  forfeited: '0',
  receiptAdjustment: '0',
  paidAmt: '0',
  netPayable: '0',
};

/*
 * This function is used to define the RemovalPaymentFormPage type.
*/
export default function RemovalPaymentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = id ? Number(id) : null;
  const isEdit = paymentId !== null && !Number.isNaN(paymentId);

  const [initialValues, setInitialValues] = useState<RemovalPaymentFormValues>(
    emptyRemovalPaymentForm()
  );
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
        void removalPaymentApi
          .nextNumber(Number(only), SERIES)
          .then((next) =>
            setInitialValues((current) => ({
              ...current,
              paymentSeries: next.paymentSeries || SERIES,
              paymentNo: String(next.paymentNo),
            }))
          )
          .catch(() => undefined);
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
        const record = await removalPaymentApi.get(paymentId);
        if (cancelled) return;
        const form = recordToRemovalPaymentForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load removal payment.'));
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

  const loadNextNumber = async (
    branchId: string,
    setValues: (patch: Partial<RemovalPaymentFormValues>) => void
  ) => {
    if (isEdit || !branchId) return;
    try {
      const next = await removalPaymentApi.nextNumber(Number(branchId), SERIES);
      setValues({ paymentSeries: next.paymentSeries || SERIES, paymentNo: String(next.paymentNo) });
    } catch {
      setValues({ paymentSeries: SERIES, paymentNo: '' });
    }
  };

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<RemovalPaymentFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await removalPaymentApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      const net = Number(preview.netPayable ?? 0);
      setValues({
        removalId: String(preview.removalId ?? ''),
        groupMemberId: String(preview.groupMemberId ?? ''),
        cancelMember: (preview.cancelMember as string) || '',
        memberAddress: (preview.memberAddress as string) || '',
        enrollmentDate: preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '',
        cancelledOn: preview.cancelledOn ? String(preview.cancelledOn).slice(0, 10) : '',
        subscriptionPaid: String(preview.subscriptionPaid ?? 0),
        boc: String(preview.boc ?? 0),
        inclCharges: String(preview.inclCharges ?? 0),
        stampsOther: String(preview.stampsOther ?? 0),
        forfeited: String(preview.forfeited ?? 0),
        receiptAdjustment: String(preview.receiptAdjustment ?? 0),
        paidAmt: String(preview.paidAmt ?? 0),
        netPayable: String(net),
        ...(!isEdit && net > 0 ? { amount: String(net) } : {}),
      });
      if (!isEdit) void loadNextNumber(branchId, setValues);
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load removal member position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: RemovalPaymentFormValues,
    helpers: FormikHelpers<RemovalPaymentFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildRemovalPaymentPayload(values);
      if (isEdit && paymentId) {
        await removalPaymentApi.update(paymentId, payload);
        navigate(LIST_PATH, { state: { flash: 'Removal payment updated successfully.' } });
        return;
      }
      await removalPaymentApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Payment of ₹${money(num(values.amount))} saved for ${values.cancelMember}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save removal payment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<HandCoins size={18} />}
      title={isEdit ? 'Edit Payment to Removed Member' : 'New Payment to Removed Member'}
      subtitle="Transactions → Members → Payments To Member Removal"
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
            const invalid = (name: keyof RemovalPaymentFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<RemovalPaymentFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const moneyInput = (name: keyof RemovalPaymentFormValues, label: string, required = false) => (
              <div className="col-12 col-md-3">
                <ReqLabel required={required} htmlFor={name}>
                  {label}
                </ReqLabel>
                <Field
                  id={name}
                  name={name}
                  inputMode="decimal"
                  placeholder="0.00"
                  className={`form-control text-end${invalid(name)}`}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    void setFieldValue(name, sanitizeMoney(event.target.value))
                  }
                />
                <MasterFieldError name={name} />
              </div>
            );
            const overPaying =
              Boolean(values.cancelMember) && num(values.amount) > num(values.netPayable);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Removed Member">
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
                              const branchId = event.target.value;
                              patch({ branchId, groupId: '', ticketNumber: '', ...clearedPosition });
                              setTickets([]);
                              setPreviewError(null);
                              void loadNextNumber(branchId, patch);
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
                            className={`form-select${invalid('ticketNumber') || invalid('cancelMember')}`}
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
                            <MasterFieldError name="cancelMember" />
                          ) : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Wallet size={15} />} title="Payment Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="paymentNo">V.Sr &amp; V.No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="paymentSeries"
                              name="paymentSeries"
                              aria-label="Voucher series"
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
                            min={values.cancelledOn || undefined}
                            className={`form-control${invalid('paymentDate')}`}
                          />
                          <MasterFieldError name="paymentDate" />
                        </div>
                        <div className="col-12 col-md-4">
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
                        {moneyInput('boc', 'B.O.C. (₹)')}
                        {moneyInput('inclCharges', 'Incl. Charges (₹)')}
                        {moneyInput('forfeited', 'Forfeited (₹)')}
                        {moneyInput('amount', 'Amount (₹)', true)}
                        {overPaying ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">
                              Amount is more than the net payable of ₹{money(num(values.netPayable))}.
                            </div>
                          </div>
                        ) : null}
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
                            {loadingPreview
                              ? 'Loading member…'
                              : values.cancelMember || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.cancelMember
                              ? `Ticket ${values.ticketNumber} · Removed ${formatDate(values.cancelledOn)}`
                              : 'Pick a group and ticket of a removed member'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Subscription Paid</span>
                          <strong>₹{money(num(values.subscriptionPaid))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Already Paid</span>
                          <strong>₹{money(num(values.paidAmt))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <div className="rc-side-title">
                        <ReceiptText size={14} />
                        Deductions
                      </div>
                      <dl className="rc-side-meta">
                        <dt>B.O.C.</dt>
                        <dd>₹{money(num(values.boc))}</dd>
                        <dt>Incl. charges</dt>
                        <dd>₹{money(num(values.inclCharges))}</dd>
                        <dt>Stamps &amp; other</dt>
                        <dd>₹{money(num(values.stampsOther))}</dd>
                        <dt>Forfeited</dt>
                        <dd>₹{money(num(values.forfeited))}</dd>
                        <dt>Rect. adjust.</dt>
                        <dd>₹{money(num(values.receiptAdjustment))}</dd>
                      </dl>

                      <dl className="rc-side-meta">
                        <dt>This payment</dt>
                        <dd>₹{money(num(values.amount))}</dd>
                        <dt>Enrolled on</dt>
                        <dd>{formatDate(values.enrollmentDate)}</dd>
                        <dt>Removed on</dt>
                        <dd>{formatDate(values.cancelledOn)}</dd>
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
