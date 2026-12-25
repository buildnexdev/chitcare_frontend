/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid advance form page for the bid advances.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import { LoadingSpinner } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  bidAdvanceApi,
  buildBidAdvancePayload,
  emptyBidAdvanceForm,
  recordToBidAdvanceForm,
  type BidAdvanceFormValues,
} from '../../services/bidAdvanceService';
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

const LIST_PATH = '/transactions/members/bid-advance-entry-list';
const DEFAULT_SERIES = 'BPA';
const MAX_INTEREST = 999999.99;

const clearedPosition = {
  groupMemberId: '',
  paidTo: '',
  memberAddress: '',
  currentInstallment: '',
  defaultsCount: '0',
  paidUpTo: '',
  chitAmount: '0',
  companyCommission: '0',
  advanceAmount: '0',
  lessAdjAmount: '0',
  totalPaid: '0',
};

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isEdit: boolean) =>
  Yup.object({
    branchId: Yup.string().required('Branch is required'),
    groupId: Yup.string().required('Group is required'),
    ticketNumber: Yup.string().trim().required('Ticket is required').max(40, 'Max 40 characters'),
    groupMemberId: isEdit
      ? Yup.string()
      : Yup.string().required('Member position could not be loaded for this ticket'),
    advanceType: Yup.string().oneOf(['Loan', 'BidAdvance'], 'Select a valid type').required(),
    paymentSeries: Yup.string()
      .trim()
      .required('Series is required')
      .max(40, 'Max 40 characters')
      .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
    paymentNo: Yup.string()
      .trim()
      .max(9, 'Max 9 digits')
      .matches(/^\d*$/, 'Payment number must be digits only'),
    paymentDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      ),
    accountId: Yup.string().required('Cash / Bank account is required'),
    amount: moneyField('Amount')
      .required('Amount is required')
      .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0),
    interest: moneyField('Interest').test(
      'interest-max',
      'Interest is too large',
      (value) => num(value) <= MAX_INTEREST
    ),
    narration: Yup.string().max(500, 'Max 500 characters'),
    chequeNumber: Yup.string()
      .trim()
      .max(60, 'Max 60 characters')
      .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
    chequeDate: Yup.string().when('chequeNumber', ([chequeNumber], field) =>
      String(chequeNumber ?? '').trim() ? field.required('Cheque date is required') : field
    ),
    adjTo: Yup.string().trim().max(120, 'Max 120 characters'),
  });

/*
 * This function is used to define the previewToPatch type.
*/
const previewToPatch = (preview: Record<string, unknown>): Partial<BidAdvanceFormValues> => ({
  groupMemberId: String(preview.groupMemberId ?? ''),
  paidTo: (preview.paidTo as string) || '',
  memberAddress: (preview.memberAddress as string) || '',
  currentInstallment: (preview.currentInstallment as string) || '',
  defaultsCount: String(preview.defaultsCount ?? 0),
  paidUpTo: (preview.paidUpTo as string) || '',
  chitAmount: String(preview.chitAmount ?? 0),
  companyCommission: String(preview.companyCommission ?? 0),
  advanceAmount: String(preview.advanceAmount ?? 0),
  lessAdjAmount: String(preview.lessAdjAmount ?? 0),
  totalPaid: String(preview.totalPaid ?? 0),
});

/*
 * This function is used to define the BidAdvanceFormPage type.
*/
export default function BidAdvanceFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const advanceId = id ? Number(id) : null;
  const isEdit = advanceId !== null && !Number.isNaN(advanceId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<BidAdvanceFormValues>(emptyBidAdvanceForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const schema = useMemo(() => buildSchema(isEdit), [isEdit]);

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
        void bidAdvanceApi
          .nextNumber(Number(only), DEFAULT_SERIES)
          .then((next) =>
            setInitialValues((current) => ({
              ...current,
              paymentSeries: next.paymentSeries || DEFAULT_SERIES,
              paymentNo: String(next.paymentNo),
            }))
          )
          .catch(() => undefined);
      }
    });
  }, [isEdit]);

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
        if (!cancelled) {
          const form = recordToBidAdvanceForm(record);
          setInitialValues(form);
          if (form.groupId) void loadTickets(form.groupId);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bid advance.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, advanceId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadNextNumber = async (
    branchId: string,
    series: string,
    setValues: (patch: Partial<BidAdvanceFormValues>) => void
  ) => {
    if (isEdit || !branchId) return;
    try {
      const next = await bidAdvanceApi.nextNumber(Number(branchId), series.trim() || DEFAULT_SERIES);
      setValues({
        paymentSeries: next.paymentSeries || DEFAULT_SERIES,
        paymentNo: String(next.paymentNo),
      });
    } catch {
      setValues({ paymentSeries: series.trim() || DEFAULT_SERIES, paymentNo: '' });
    }
  };

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    series: string,
    setValues: (patch: Partial<BidAdvanceFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await bidAdvanceApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      setValues(previewToPatch(preview));
      if (!isEdit) {
        const next = await bidAdvanceApi.nextNumber(Number(branchId), series.trim() || DEFAULT_SERIES);
        setValues({
          paymentSeries: next.paymentSeries || DEFAULT_SERIES,
          paymentNo: String(next.paymentNo),
        });
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: BidAdvanceFormValues, helpers: FormikHelpers<BidAdvanceFormValues>) => {
    const blank = emptyBidAdvanceForm();
    const next: BidAdvanceFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      paymentDate: values.paymentDate || blank.paymentDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      try {
        const numbered = await bidAdvanceApi.nextNumber(Number(next.branchId), next.paymentSeries.trim() || DEFAULT_SERIES);
        next.paymentSeries = numbered.paymentSeries || DEFAULT_SERIES;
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
    values: BidAdvanceFormValues,
    helpers: FormikHelpers<BidAdvanceFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildBidAdvancePayload(values);
      if (isEdit && advanceId) {
        await bidAdvanceApi.update(advanceId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Bid advance updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await bidAdvanceApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Bid advance of ₹${money(num(values.amount))} saved for ${values.paidTo}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bid advance.'));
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
            <LoadingSpinner label="Loading bid advance…" size="sm" />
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
          const patch = (next: Partial<BidAdvanceFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.groupMemberId) && !loadingPreview;
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <HandCoins size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="bidAdvance" label="Advance Code" recordId={advanceId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Bid Advance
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
                            void loadNextNumber(event.target.value, values.paymentSeries, patch);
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
                                list="bid-advance-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    values.paymentSeries,
                                    patch
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    values.paymentSeries,
                                    patch
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="bid-advance-tickets">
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
                        {values.ticketNumber ? <EntryError name="groupMemberId" /> : null}
                      </EntryRow>
                      <EntryRow label="Paid To">
                        <input
                          readOnly
                          value={loadingPreview ? 'Loading…' : values.paidTo}
                          aria-label="Paid To"
                        />
                      </EntryRow>
                      <EntryRow label="Series & No" required>
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly={isEdit} maxLength={40} />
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
                                maxLength={9}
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
                          <option value="">All Accounts</option>
                          {accounts.map((account) => (
                            <option key={account.accountId} value={String(account.accountId)}>
                              {account.accountName}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="accountId" />
                      </EntryRow>
                      <EntryRow label="Narration">
                        <Field name="narration" as="textarea" rows={3} maxLength={500} />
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
                      <EntryRow label="Type" required>
                        <span className="rc-choice-row">
                          <label>
                            <Field type="radio" name="advanceType" value="Loan" />
                            Loan
                          </label>
                          <label>
                            <Field type="radio" name="advanceType" value="BidAdvance" />
                            BidAdvance
                          </label>
                        </span>
                        <EntryError name="advanceType" />
                      </EntryRow>
                      <EntryRow label="Interest">
                        <Field name="interest">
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
                                void setFieldValue('interest', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="interest" />
                      </EntryRow>
                      <EntryRow label="Adj. To">
                        <Field name="adjTo" maxLength={120} />
                        <EntryError name="adjTo" />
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
                        <Field name="chequeNumber" maxLength={60} />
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
                        <span>Paid Up to</span>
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
                        <span>Chit Amount</span>
                        <strong>{amountText(values.chitAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Comp.Commision</span>
                        <strong>{amountText(values.companyCommission)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Advance Amount</span>
                        <strong>{amountText(values.advanceAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Less:Adj.Amount</span>
                        <strong>{amountText(values.lessAdjAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Total Paid</span>
                        <strong>{amountText(values.totalPaid)}</strong>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('Bid Advance', [
                    ['Series & No', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Date', values.paymentDate],
                    ['Ticket', values.ticketNumber],
                    ['Paid To', values.paidTo],
                    ['Type', values.advanceType === 'Loan' ? 'Loan' : 'Bid Advance'],
                    ['Amount', values.amount ? money(num(values.amount)) : '—'],
                    ['Interest', values.interest],
                    ['Cheque No', values.chequeNumber],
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
