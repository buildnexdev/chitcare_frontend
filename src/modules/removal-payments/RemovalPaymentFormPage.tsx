/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal payment form page for the removal payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import { LoadingSpinner } from '../../components/ui';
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
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: RemovalPaymentFormValues, helpers: FormikHelpers<RemovalPaymentFormValues>) => {
    const blank = emptyRemovalPaymentForm();
    const next: RemovalPaymentFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      paymentDate: values.paymentDate || blank.paymentDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      try {
        const numbered = await removalPaymentApi.nextNumber(Number(next.branchId), SERIES);
        next.paymentSeries = numbered.paymentSeries || SERIES;
        next.paymentNo = String(numbered.paymentNo);
      } catch {
        next.paymentNo = '';
      }
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: RemovalPaymentFormValues,
    helpers: FormikHelpers<RemovalPaymentFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildRemovalPaymentPayload(values);
      if (isEdit && paymentId) {
        await removalPaymentApi.update(paymentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Removal payment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await removalPaymentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Payment of ₹${money(num(values.amount))} saved for ${values.cancelMember}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save removal payment.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Payment Entry' : 'Payment Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading removal payment…" size="sm" />
          </div>
        ) : (
          <div className="cg-entry-alert">{loadError}</div>
        )}
      </div>
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={handleSubmit}
      >
        {({ values, setFieldValue, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<RemovalPaymentFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.cancelMember) && !loadingPreview;
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');
          const overPaying = loaded && num(values.amount) > num(values.netPayable);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <HandCoins size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="removalPayment" label="Payment Code" recordId={paymentId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}
              {overPaying ? (
                <div className="cg-entry-alert">
                  Amount is more than the net payable of ₹{money(num(values.netPayable))}.
                </div>
              ) : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Payments to Removal Members
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Group & Tkt No" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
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
                                {group.groupCode}
                              </option>
                            ))}
                          </Field>
                          <Field name="ticketNumber">
                            {({
                              field,
                            }: {
                              field: {
                                name: string;
                                value: string;
                                onChange: (event: ChangeEvent<HTMLInputElement>) => void;
                                onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                              };
                            }) => (
                              <input
                                {...field}
                                type="text"
                                disabled={isEdit || !values.groupId || loadingTickets}
                                aria-label="Ticket number"
                                list="removal-payment-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="removal-payment-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? (
                                <option key={ticket.groupMemberId} value={value} />
                              ) : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber ? <EntryError name="cancelMember" /> : null}
                      </EntryRow>
                      <EntryRow label="Cancel Member">
                        <input
                          readOnly
                          value={loadingPreview ? 'Loading…' : values.cancelMember}
                          aria-label="Cancel Member"
                        />
                      </EntryRow>
                      <EntryRow label="V.Sr. & V.No" required>
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly={isEdit} maxLength={10} />
                          <Field name="paymentNo">
                            {({
                              field,
                            }: {
                              field: {
                                name: string;
                                value: string;
                                onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                              };
                            }) => (
                              <input
                                {...field}
                                readOnly={isEdit}
                                inputMode="numeric"
                                maxLength={10}
                                onChange={(event) =>
                                  void setFieldValue(
                                    'paymentNo',
                                    event.target.value.replace(/\D/g, '')
                                  )
                                }
                              />
                            )}
                          </Field>
                        </span>
                        <EntryError name="paymentSeries" />
                        <EntryError name="paymentNo" />
                      </EntryRow>
                      <EntryRow label="Trans.Date" required>
                        <DateField name="paymentDate" />
                        <EntryError name="paymentDate" />
                      </EntryRow>
                      <EntryRow label="Cash/Bank A/C" required>
                        <Field
                          as="select"
                          name="accountId"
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
                        <EntryError name="accountId" />
                      </EntryRow>
                      <EntryRow label="B.O.C.">
                        <Field name="boc">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              className="is-amount"
                              inputMode="decimal"
                              onChange={(event) =>
                                void setFieldValue('boc', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="boc" />
                      </EntryRow>
                      <EntryRow label="INCL Charges">
                        <Field name="inclCharges">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              className="is-amount"
                              inputMode="decimal"
                              onChange={(event) =>
                                void setFieldValue('inclCharges', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="inclCharges" />
                      </EntryRow>
                      <EntryRow label="Forfeited">
                        <Field name="forfeited">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              className="is-amount"
                              inputMode="decimal"
                              onChange={(event) =>
                                void setFieldValue('forfeited', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="forfeited" />
                      </EntryRow>
                      <EntryRow label="Amount" required>
                        <Field name="amount">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              className="is-amount"
                              inputMode="decimal"
                              onChange={(event) =>
                                void setFieldValue('amount', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="amount" />
                      </EntryRow>
                      <EntryRow label="Narration">
                        <Field name="narration" as="textarea" rows={3} maxLength={250} />
                        <EntryError name="narration" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <CreditCard size={15} aria-hidden="true" />
                      Cheque / D.D. Details
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Number">
                        <Field name="chequeNumber" maxLength={20} />
                        <EntryError name="chequeNumber" />
                      </EntryRow>
                      <EntryRow label="Cheque Date" required={Boolean(values.chequeNumber.trim())}>
                        <DateField name="chequeDate" />
                        <EntryError name="chequeDate" />
                      </EntryRow>
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Member Information
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong>{loadingPreview ? 'Loading…' : values.cancelMember || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong style={{ whiteSpace: 'pre-wrap' }}>
                          {values.memberAddress || '—'}
                        </strong>
                      </div>
                    </div>
                  </section>
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Status
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Enrollment On</span>
                        <strong>{loaded ? formatDate(values.enrollmentDate) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Cancelled On</span>
                        <strong>{loaded ? formatDate(values.cancelledOn) : '—'}</strong>
                      </div>
                    </div>
                  </section>
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Payment Position
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Subscription Paid</span>
                        <strong>{amountText(values.subscriptionPaid)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>B.O.C.</span>
                        <strong>{amountText(values.boc)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Stamps & Other</span>
                        <strong>{amountText(values.stampsOther)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Forfeited</span>
                        <strong>{amountText(values.forfeited)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Rect.Adjustment</span>
                        <strong>{amountText(values.receiptAdjustment)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Paid Amt</span>
                        <strong>{amountText(values.paidAmt)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Net Payable</span>
                        <strong>{amountText(values.netPayable)}</strong>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('Payments to Removal Members', [
                    ['Voucher', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Date', formatDate(values.paymentDate)],
                    ['Ticket', values.ticketNumber],
                    ['Cancel Member', values.cancelMember],
                    ['Account', values.accountName],
                    ['Amount', values.amount ? money(num(values.amount)) : '—'],
                    ['Cheque No', values.chequeNumber],
                    ['Net Payable', loaded ? money(num(values.netPayable)) : '—'],
                  ]);
              return null;
            })()}
              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update' : 'Save'}
                listPath={LIST_PATH}
                onPrint={() => printEntry.current()}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
              />
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
