/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account voucher form page for the account vouchers.
 */
import { Field, FieldArray, Form, Formik, getIn, type FormikHelpers } from 'formik';
import { ListOrdered, Minus, Plus, Receipt } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { useChitReceiptModal } from '../../components/receipts/ChitReceiptModal';
import { loadReceiptCompany, slipFromVoucherForm } from '../../components/receipts/chitReceiptModel';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { LoadingSpinner } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountVoucherApi,
  buildAccountVoucherPayload,
  defaultVoucherSeries,
  emptyAccountVoucherForm,
  emptyVoucherLine,
  recordToAccountVoucherForm,
  sumVoucherLineAmounts,
  sumVoucherLineCredits,
  sumVoucherLineDebits,
  type AccountVoucherFormValues,
  type AccountVoucherLine,
  type AccountVoucherType,
} from '../../services/accountVoucherService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  MAX_AMOUNT,
  money,
  num,
  sanitizeMoney,
  todayIso,
} from '../member-receipts/receiptFormUtils';
import { voucherIcon } from './AccountVoucherListPage';

/*
 * This function is used to define the AccountVoucherFormPageProps type.
*/
export type AccountVoucherFormPageProps = {
  voucherType: AccountVoucherType;
  transactionLabel: string;
  listPath: string;
  entryPath: string;
};

const MONEY_RE = /^\d+(\.\d{1,2})?$/;
const CHEQUE_RE = /^[A-Za-z0-9/-]*$/;
const NARRATION_MAX = 250;
const HEADER_NARRATION_MAX = 500;

const ACCOUNT_PATTERN: Partial<Record<AccountVoucherType, RegExp>> = {
  CashReceipt: /cash/i,
  CashPayment: /cash/i,
  PettyCashReceipt: /petty/i,
  PettyCashPayment: /petty/i,
  BankDeposit: /bank/i,
  BankPayment: /bank/i,
};

/*
 * This function is used to define the filled type.
*/
const filled = (value: string | null | undefined) => Boolean(value?.trim());

/*
 * This function is used to define the lineIsBlank type.
*/
const lineIsBlank = (line: AccountVoucherLine) =>
  !line.accountId &&
  !filled(line.amount) &&
  !filled(line.debitAmount) &&
  !filled(line.creditAmount) &&
  !filled(line.narration) &&
  !filled(line.chequeNumber);

/*
 * This function is used to define the lineHasCheque type.
*/
const lineHasCheque = (line: AccountVoucherLine) =>
  Boolean(line.chequeNumber || line.chequeDate || line.chequeBank || line.chequePlace);

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the moneyText type.
*/
const moneyText = (label: string) =>
  Yup.string()
    .trim()
    .test('money', `${label} must be a valid amount`, (value) => !value || MONEY_RE.test(value))
    .test('max', `${label} is too large`, (value) => num(value) <= MAX_AMOUNT);

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isJournal: boolean) => {
  const line = Yup.object({
    accountId: Yup.string().test('account', 'Select an account', function (value) {
      const row = this.parent as AccountVoucherLine;
      return lineIsBlank(row) || Boolean(value);
    }),
    narration: Yup.string().trim().max(NARRATION_MAX, `Max ${NARRATION_MAX} characters`),
    amount: isJournal
      ? Yup.string()
      : moneyText('Amount').test('required', 'Enter the amount', function (value) {
          const row = this.parent as AccountVoucherLine;
          return lineIsBlank(row) || num(value) > 0;
        }),
    debitAmount: isJournal
      ? moneyText('Debit').test('one-side', 'Enter debit or credit, not both', function (value) {
          const row = this.parent as AccountVoucherLine;
          return !(num(value) > 0 && num(row.creditAmount) > 0);
        })
      : Yup.string(),
    creditAmount: isJournal
      ? moneyText('Credit').test('required', 'Enter a debit or credit amount', function (value) {
          const row = this.parent as AccountVoucherLine;
          return lineIsBlank(row) || num(value) > 0 || num(row.debitAmount) > 0;
        })
      : Yup.string(),
    chequeNumber: Yup.string()
      .trim()
      .matches(CHEQUE_RE, 'Only letters, digits, / and -')
      .max(20, 'Max 20 characters'),
    chequeDate: Yup.string().test('cheque-date', 'Cheque date is required', function (value) {
      const row = this.parent as AccountVoucherLine;
      return !row.chequeNumber?.trim() || Boolean(value);
    }),
    chequeBank: Yup.string().trim().max(100, 'Max 100 characters'),
    chequePlace: Yup.string().trim().max(60, 'Max 60 characters'),
  });

  return Yup.object({
    branchId: Yup.string().required('Branch is required'),
    headerAccountId: isJournal ? Yup.string() : Yup.string().required('Account is required'),
    voucherDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      ),
    headerNarration: Yup.string()
      .trim()
      .max(HEADER_NARRATION_MAX, `Max ${HEADER_NARRATION_MAX} characters`),
    lines: Yup.array()
      .of(line)
      .test('has-amount', 'Add at least one line with an amount', (lines) =>
        (lines ?? []).some((row) =>
          isJournal
            ? num(row?.debitAmount) > 0 || num(row?.creditAmount) > 0
            : num(row?.amount) > 0
        )
      )
      .test('balanced', 'Total debit and credit must be equal', (lines) => {
        if (!isJournal) return true;
        const rows = (lines ?? []) as AccountVoucherLine[];
        return Math.abs(sumVoucherLineDebits(rows) - sumVoucherLineCredits(rows)) < 0.01;
      })
      .test('self-posting', 'A line cannot use the same account as the voucher header', function (lines) {
        if (isJournal) return true;
        const header = (this.parent as AccountVoucherFormValues).headerAccountId;
        return !header || !(lines ?? []).some((row) => row?.accountId === header);
      }),
  });
};

/*
 * This function is used to define the AccountVoucherFormPage type.
*/
export default function AccountVoucherFormPage({
  voucherType,
  transactionLabel,
  listPath,
}: AccountVoucherFormPageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const voucherId = id ? Number(id) : null;
  const isEdit = voucherId !== null && !Number.isNaN(voucherId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);
  const isJournal = voucherType === 'Journal';
  const isReceiptVoucher = voucherType === 'CashReceipt' || voucherType === 'PettyCashReceipt';
  const [printFlash, setPrintFlash] = useState<string | null>(null);
  const receiptModal = useChitReceiptModal(() => {
    if (!printFlash) return;
    const flash = printFlash;
    setPrintFlash(null);
    navigate(listPath, { state: { flash } });
  });
  const singular = transactionLabel.replace(/s$/, '');

  const schema = useMemo(() => buildSchema(isJournal), [isJournal]);

  const [initialValues, setInitialValues] = useState<AccountVoucherFormValues>(() =>
    emptyAccountVoucherForm(voucherType)
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allAccounts, setAllAccounts] = useState<AccountListRecord[]>([]);

  const headerAccounts = useMemo(() => {
    const pattern = ACCOUNT_PATTERN[voucherType];
    if (!pattern) return allAccounts;
    const matching = allAccounts.filter((row) => pattern.test(row.accountName || ''));
    return matching.length > 0 ? matching : allAccounts;
  }, [allAccounts, voucherType]);

  const accountById = useMemo(
    () => new Map(allAccounts.map((row) => [String(row.accountId), row])),
    [allAccounts]
  );

  const fetchNextNumber = useCallback(
    async (branchId: string, series: string) => {
      try {
        const next = await accountVoucherApi.nextNumber(Number(branchId), voucherType, series);
        return { voucherSeries: next.voucherSeries, voucherNo: String(next.voucherNo) };
      } catch {
        return null;
      }
    },
    [voucherType]
  );

  useEffect(() => {
    void (async () => {
      try {
        const [branchResult, accountResult] = await Promise.all([
          branchApi.list({ page: 1, pageSize: 200 }),
          accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
        ]);
        setBranches(branchResult.data);
        setAllAccounts(accountResult.data);
        if (!isEdit && branchResult.data.length === 1) {
          const branchId = String(branchResult.data[0].branchID);
          const next = await fetchNextNumber(branchId, defaultVoucherSeries(voucherType));
          setInitialValues((current) => ({ ...current, branchId, ...(next ?? {}) }));
        }
      } catch {
        setBranches([]);
        setAllAccounts([]);
      }
    })();
  }, [isEdit, fetchNextNumber, voucherType]);

  useEffect(() => {
    if (!isEdit || voucherId === null) return;
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await accountVoucherApi.get(voucherId);
        if (cancelled) return;
        setInitialValues(recordToAccountVoucherForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load voucher.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, voucherId]);


  const resetForNew = async (values: AccountVoucherFormValues, helpers: FormikHelpers<AccountVoucherFormValues>) => {
    const blank = emptyAccountVoucherForm(voucherType);
    const next: AccountVoucherFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      voucherDate: values.voucherDate || blank.voucherDate,
      voucherSeries: values.voucherSeries || blank.voucherSeries,
    };
    if (next.branchId) {
      const numbered = await fetchNextNumber(next.branchId, next.voucherSeries || defaultVoucherSeries(voucherType));
      if (numbered) {
        next.voucherSeries = numbered.voucherSeries;
        next.voucherNo = numbered.voucherNo;
      }
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });

  };

  const handleSubmit = async (
    values: AccountVoucherFormValues,
    helpers: FormikHelpers<AccountVoucherFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    const payload = buildAccountVoucherPayload(voucherType, values);
    try {
      if (isEdit && voucherId) {
        await accountVoucherApi.update(voucherId, payload);
        if (isReceiptVoucher && mode === 'print') {
          setPrintFlash(`Voucher ${values.voucherSeries} ${values.voucherNo} updated.`);
          printEntry.current();
          return;
        }
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: `Voucher ${values.voucherSeries} ${values.voucherNo} updated.`,
          listPath: listPath,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      const saved = await accountVoucherApi.create(payload);
      const label = `${saved?.voucherSeries ?? values.voucherSeries} ${saved?.voucherNo ?? values.voucherNo}`.trim();
      if (isReceiptVoucher && mode === 'print') {
        setPrintFlash(`Voucher ${label} posted.`);
        printEntry.current();
        return;
      }
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Voucher ${label} posted.`,
          listPath: listPath,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save voucher.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? `Edit ${singular}` : transactionLabel;

  const balanceTag = (accountId: string) => {
    const account = accountById.get(accountId);
    if (!account) return '';
    const balance = Number(account.currentBalance || 0);
    const amount = money(Math.abs(balance));
    return balance < 0 ? `${amount} Dr` : `${amount} Cr`;
  };

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading voucher…" size="sm" />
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
        {({ values, errors, touched, setValues, submitCount, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<AccountVoucherFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const patchLine = (index: number, next: Partial<AccountVoucherLine>) =>
            void setValues(
              (current) => ({
                ...current,
                lines: current.lines.map((row, i) => (i === index ? { ...row, ...next } : row)),
              }),
              true
            );

          const grandTotal = sumVoucherLineAmounts(values.lines);
          const debitTotal = sumVoucherLineDebits(values.lines);
          const creditTotal = sumVoucherLineCredits(values.lines);
          const difference = debitTotal - creditTotal;
          const headerAccount = accountById.get(values.headerAccountId);
          const linesError = typeof errors.lines === 'string' ? errors.lines : null;
          const lineAccounts = isJournal
            ? allAccounts
            : allAccounts.filter((row) => String(row.accountId) !== values.headerAccountId);
          const hasEnteredAmount = values.lines.some((row) =>
            isJournal ? num(row.debitAmount) > 0 || num(row.creditAmount) > 0 : num(row.amount) > 0
          );
          const currentBalanceText = headerAccount
            ? money(headerAccount.currentBalance)
            : values.currentBalanceLabel
              ? money(num(values.currentBalanceLabel))
              : '—';

          const rowErrors = (Array.isArray(errors.lines) ? errors.lines : []) as Array<
            Partial<Record<keyof AccountVoucherLine, string>> | undefined
          >;
          const lineField = (index: number, key: keyof AccountVoucherLine) => `lines.${index}.${key}`;
          const lineError = (index: number, key: keyof AccountVoucherLine) => {
            const message = rowErrors[index]?.[key];
            return message && (getIn(touched, lineField(index, key)) || submitCount > 0)
              ? message
              : undefined;
          };
          const rowHasError = (index: number) =>
            Boolean(rowErrors[index]) && (Boolean(getIn(touched, `lines.${index}`)) || submitCount > 0);

          const printSlip = () => {
            if (isReceiptVoucher) {
              void receiptModal.showAsync(async () => {
                const company = await loadReceiptCompany();
                return slipFromVoucherForm(values, company, { grandTotal });
              });
              return;
            }
            const rows: Array<[string, string]> = [
              ['Transaction', transactionLabel],
              [
                'Branch',
                branches.find((row) => String(row.branchID) === values.branchId)?.branchName || '',
              ],
            ];
            if (!isJournal) {
              rows.push(['Account', values.headerAccountName]);
              rows.push(['Cur. Bal', currentBalanceText === '—' ? '' : currentBalanceText]);
            }
            rows.push(['Transaction Date', formatDate(values.voucherDate)]);
            rows.push(['Voucher No', `${values.voucherSeries} ${values.voucherNo}`.trim()]);
            values.lines.forEach((line, index) => {
              if (lineIsBlank(line) && !lineHasCheque(line)) return;
              const particular = [line.accountName, line.narration].filter(Boolean).join(' / ');
              if (isJournal) {
                rows.push([`Line ${index + 1}`, particular]);
                rows.push([`Line ${index + 1} Debit`, line.debitAmount ? money(num(line.debitAmount)) : '']);
                rows.push([
                  `Line ${index + 1} Credit`,
                  line.creditAmount ? money(num(line.creditAmount)) : '',
                ]);
              } else {
                rows.push([`Line ${index + 1}`, particular]);
                rows.push([`Line ${index + 1} Amount`, line.amount ? money(num(line.amount)) : '']);
              }
              if (lineHasCheque(line)) {
                rows.push([`Line ${index + 1} Cheque`, line.chequeNumber]);
                rows.push([`Line ${index + 1} Cheque Date`, formatDate(line.chequeDate)]);
                rows.push([`Line ${index + 1} Bank`, line.chequeBank]);
                rows.push([`Line ${index + 1} Place`, line.chequePlace]);
              }
            });
            if (isJournal) {
              rows.push(['Total Debit', hasEnteredAmount ? money(debitTotal) : '']);
              rows.push(['Total Credit', hasEnteredAmount ? money(creditTotal) : '']);
            } else {
              rows.push(['Grand Total', hasEnteredAmount ? money(grandTotal) : '']);
            }
            rows.push(['Narration', values.headerNarration]);
            printTransactionSlip(transactionLabel, rows);
          };

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  {voucherIcon(voucherType, 18)}
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="accountVoucher" label="Voucher Code" recordId={voucherId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Receipt size={15} aria-hidden="true" />
                  Voucher Details
                </h3>
                <div className="rc-voucher-grid">
                  <div className="cg-entry-col rc-refund-form">
                    <EntryRow label="Transaction" required>
                      <input readOnly value={transactionLabel} aria-label="Transaction" />
                    </EntryRow>
                    <EntryRow label="Branch" required>
                      <Field
                        as="select"
                        name="branchId"
                        disabled={isEdit}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const branchId = event.target.value;
                          patch({ branchId, voucherNo: '' });
                          if (!isEdit && branchId) {
                            void fetchNextNumber(
                              branchId,
                              values.voucherSeries || defaultVoucherSeries(voucherType)
                            ).then((next) => next && patch(next));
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
                      <EntryError name="branchId" />
                    </EntryRow>
                    {!isJournal ? (
                      <EntryRow label="Account" required>
                        <Field
                          as="select"
                          name="headerAccountId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const account = accountById.get(event.target.value);
                            patch({
                              headerAccountId: event.target.value,
                              headerAccountName: account?.accountName ?? '',
                              currentBalanceLabel: account ? String(account.currentBalance ?? '') : '',
                            });
                          }}
                        >
                          <option value="">Select account</option>
                          {headerAccounts.map((account) => (
                            <option key={account.accountId} value={String(account.accountId)}>
                              {account.accountName}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="headerAccountId" />
                      </EntryRow>
                    ) : null}
                  </div>
                  <div className="cg-entry-col rc-refund-form">
                    <EntryRow label="Transaction Date" required>
                      <DateField name="voucherDate" />
                      <EntryError name="voucherDate" />
                    </EntryRow>
                    <EntryRow label="Voucher No" required>
                      <span className="rc-series-pair">
                        <Field name="voucherSeries" readOnly maxLength={40} />
                        <Field name="voucherNo" readOnly placeholder="Auto" />
                      </span>
                    </EntryRow>
                    {!isJournal ? (
                      <EntryRow label="Cur. Bal">
                        <input readOnly value={currentBalanceText} aria-label="Current balance" />
                      </EntryRow>
                    ) : null}
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <ListOrdered size={15} aria-hidden="true" />
                  Particulars (Account:Narration)
                </h3>
                <FieldArray name="lines">
                  {({ push, remove }) => (
                    <div className="rc-voucher-lines">
                      <div className={`rc-voucher-board${isJournal ? ' is-journal' : ''}`}>
                        <div className={`rc-voucher-head${isJournal ? ' is-journal' : ''}`}>
                          <span className="is-index">#</span>
                          <span>Particulars</span>
                          {isJournal ? (
                            <span className="rc-voucher-head-amounts is-journal">
                              <span className="is-num">Debit</span>
                              <span className="is-num">Credit</span>
                            </span>
                          ) : (
                            <span className="is-num">Amount</span>
                          )}
                          <span className="is-actions"> </span>
                          <span>Cheque</span>
                        </div>
                        {values.lines.map((row, index) => (
                          <div
                            key={row.lineId ?? `line-${index}`}
                            className={`rc-voucher-line${isJournal ? ' is-journal' : ''}${
                              rowHasError(index) ? ' is-error' : ''
                            }`}
                          >
                            <div className="rc-voucher-index" aria-hidden="true">
                              {index + 1}
                            </div>
                            <div className="rc-voucher-particulars">
                              <span className="rc-voucher-account">
                                <Field
                                  as="select"
                                  name={lineField(index, 'accountId')}
                                  title={lineError(index, 'accountId')}
                                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                                    patchLine(index, {
                                      accountId: event.target.value,
                                      accountName:
                                        accountById.get(event.target.value)?.accountName ?? '',
                                    })
                                  }
                                >
                                  <option value="">Select account</option>
                                  {lineAccounts.map((account) => (
                                    <option key={account.accountId} value={String(account.accountId)}>
                                      {account.accountName}
                                    </option>
                                  ))}
                                </Field>
                                {row.accountId ? <em>{balanceTag(row.accountId)}</em> : null}
                              </span>
                              <Field
                                as="textarea"
                                name={lineField(index, 'narration')}
                                rows={2}
                                maxLength={NARRATION_MAX}
                                placeholder="Narration"
                              />
                              {rowHasError(index) ? (
                                <div className="gr-field-error">
                                  {Object.values(rowErrors[index] ?? {}).find(Boolean)}
                                </div>
                              ) : null}
                            </div>
                            <div className={`rc-voucher-amounts${isJournal ? ' is-journal' : ''}`}>
                              {isJournal ? (
                                <>
                                  <label className="rc-voucher-amount">
                                    <span>Debit</span>
                                    <input
                                      inputMode="decimal"
                                      placeholder="0.00"
                                      value={row.debitAmount}
                                      title={lineError(index, 'debitAmount')}
                                      className="is-amount"
                                      onChange={(event) =>
                                        patchLine(index, {
                                          debitAmount: sanitizeMoney(event.target.value),
                                        })
                                      }
                                    />
                                  </label>
                                  <label className="rc-voucher-amount">
                                    <span>Credit</span>
                                    <input
                                      inputMode="decimal"
                                      placeholder="0.00"
                                      value={row.creditAmount}
                                      title={lineError(index, 'creditAmount')}
                                      className="is-amount"
                                      onChange={(event) =>
                                        patchLine(index, {
                                          creditAmount: sanitizeMoney(event.target.value),
                                        })
                                      }
                                    />
                                  </label>
                                </>
                              ) : (
                                <label className="rc-voucher-amount">
                                  <span>Amount</span>
                                  <input
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    value={row.amount}
                                    title={lineError(index, 'amount')}
                                    className="is-amount"
                                    onChange={(event) =>
                                      patchLine(index, { amount: sanitizeMoney(event.target.value) })
                                    }
                                  />
                                </label>
                              )}
                            </div>
                            <div className="rc-voucher-line-actions">
                              <button
                                type="button"
                                className="rc-voucher-add"
                                title="Add line"
                                onClick={() => push(emptyVoucherLine())}
                              >
                                <Plus size={14} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="rc-voucher-remove"
                                title="Remove line"
                                disabled={values.lines.length <= 1}
                                onClick={() => remove(index)}
                              >
                                <Minus size={14} aria-hidden="true" />
                              </button>
                            </div>
                            <div className="rc-voucher-cheque">
                              <p className="rc-voucher-cheque-title">Cheque details</p>
                              <label>
                                <span>Number</span>
                                <Field name={lineField(index, 'chequeNumber')} maxLength={20} />
                              </label>
                              <label>
                                <span>Date</span>
                                <DateField name={lineField(index, 'chequeDate')} />
                              </label>
                              <label>
                                <span>Bank</span>
                                <Field name={lineField(index, 'chequeBank')} maxLength={100} />
                              </label>
                              <label>
                                <span>Place</span>
                                <Field name={lineField(index, 'chequePlace')} maxLength={60} />
                              </label>
                            </div>
                          </div>
                        ))}
                        {linesError && submitCount > 0 ? (
                          <div className="gr-field-error rc-voucher-lines-error">{linesError}</div>
                        ) : null}
                        <div className={`rc-voucher-total${isJournal ? ' is-journal' : ''}`}>
                          <span>Grand Total</span>
                          {isJournal ? (
                            <div className="rc-voucher-total-amounts is-journal">
                              <strong>{hasEnteredAmount ? money(debitTotal) : '—'}</strong>
                              <strong
                                className={
                                  hasEnteredAmount && Math.abs(difference) >= 0.01
                                    ? 'is-unbalanced'
                                    : undefined
                                }
                              >
                                {hasEnteredAmount ? money(creditTotal) : '—'}
                              </strong>
                            </div>
                          ) : (
                            <strong>{hasEnteredAmount ? money(grandTotal) : '—'}</strong>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </FieldArray>
              </section>

              <section>
                <div className="rc-voucher-narration">
                  <EntryRow label="Narration">
                    <Field
                      as="textarea"
                      name="headerNarration"
                      rows={2}
                      maxLength={HEADER_NARRATION_MAX}
                    />
                    <EntryError name="headerNarration" />
                  </EntryRow>
                </div>
              </section>

              {(() => {
              printEntry.current = printSlip;
              return null;
            })()}
              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update' : 'Save'}
                listPath={listPath}
                onPrint={() => printEntry.current()}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
              />
            </Form>
          );
        }}
      </Formik>
      {receiptModal.modal}
    </div>
  );
}
