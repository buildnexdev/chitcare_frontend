/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payment form page for the bid payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../components/ui';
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
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: BidPaymentFormValues, helpers: FormikHelpers<BidPaymentFormValues>) => {
    const blank = emptyBidPaymentForm();
    const next: BidPaymentFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      paymentDate: values.paymentDate || blank.paymentDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      try {
        const numbered = await bidPaymentApi.nextNumber(Number(next.branchId), 'BPY');
        next.paymentSeries = numbered.paymentSeries || 'BPY';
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
    values: BidPaymentFormValues,
    helpers: FormikHelpers<BidPaymentFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildBidPaymentPayload(values);
      if (isEdit && paymentId) {
        await bidPaymentApi.update(paymentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Bid payment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await bidPaymentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Bid payment of ₹${money(num(values.amount))} saved for ${values.paidTo}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bid payment.'));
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
            <LoadingSpinner label="Loading bid payment…" size="sm" />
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
          const patch = (next: Partial<BidPaymentFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.groupMemberId) && !loadingPreview;
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');
          const noAuction = Boolean(values.groupMemberId) && !values.auctionOn && !loadingPreview;

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <HandCoins size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="bidPayment" label="Payment Code" recordId={paymentId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}
              {noAuction ? (
                <div className="cg-entry-alert">
                  No auction entry was found for this ticket — the payable is estimated from the chit
                  value.
                </div>
              ) : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Bid Payment
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                                list="bid-payment-tickets"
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
                          <datalist id="bid-payment-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber && !previewError ? (
                          <EntryError name="groupMemberId" />
                        ) : null}
                      </EntryRow>
                      <EntryRow label="Paid To">
                        <input
                          type="text"
                          value={loadingPreview ? 'Loading…' : values.paidTo}
                          readOnly
                          aria-label="Paid To"
                        />
                      </EntryRow>
                      <EntryRow label="Series & No" required>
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
                                placeholder="Auto"
                                onChange={(event) =>
                                  void setFieldValue('paymentNo', event.target.value.replace(/\D/g, ''))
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
                      <EntryRow label="Narration">
                        <Field name="narration" as="textarea" rows={2} maxLength={250} />
                        <EntryError name="narration" />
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
                        <strong>{loadingPreview ? 'Loading…' : values.paidTo || '—'}</strong>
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
                        <span>Current Insta.</span>
                        <strong>{loaded ? values.currentInstallment || '—' : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Default</span>
                        <strong>{loaded ? values.defaultsCount || '0' : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Paid up to</span>
                        <strong>{values.paidUpTo || '—'}</strong>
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
                        <span>Auction On</span>
                        <strong>{loaded ? formatDate(values.auctionOn) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Inst.Month & Year</span>
                        <strong>{loaded ? values.instMonthYear || '—' : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Chit Amount</span>
                        <strong>{amountText(values.chitAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Comp.Commision</span>
                        <strong>{amountText(values.companyCommission)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bid Amount</span>
                        <strong>{amountText(values.bidAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bid Payable</span>
                        <strong>{amountText(values.bidPayable)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Less: B.P.Adj.</span>
                        <strong>{amountText(values.bpAdj)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Less: B.Adv.Adj.</span>
                        <strong>{amountText(values.bidAdvAdj)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Less: Paid Amt</span>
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
              printEntry.current = () => window.print();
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
