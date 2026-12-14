/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account voucher form page for the account vouchers.
 */
import { Field, FieldArray, Form, Formik, getIn, type FormikHelpers } from 'formik';
import { FileText, ListOrdered, Plus, Receipt, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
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
import { notifySuccess } from '../../components/ui';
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

const BANK_TYPES: AccountVoucherType[] = ['BankDeposit', 'BankPayment'];

const ACCOUNT_LABEL: Record<AccountVoucherType, string> = {
  CashReceipt: 'Cash Account',
  CashPayment: 'Cash Account',
  PettyCashReceipt: 'Petty Cash Account',
  PettyCashPayment: 'Petty Cash Account',
  BankDeposit: 'Bank Account',
  BankPayment: 'Bank Account',
  Journal: 'Account',
};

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
  const isJournal = voucherType === 'Journal';
  const singular = transactionLabel.replace(/s$/, '');

  const schema = useMemo(() => buildSchema(isJournal), [isJournal]);

  const [initialValues, setInitialValues] = useState<AccountVoucherFormValues>(() =>
    emptyAccountVoucherForm(voucherType)
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allAccounts, setAllAccounts] = useState<AccountListRecord[]>([]);
  const [showCheque, setShowCheque] = useState(isJournal || BANK_TYPES.includes(voucherType));
  const saveAndNew = useRef(false);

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
        const form = recordToAccountVoucherForm(record);
        setInitialValues(form);
        if (form.lines.some(lineHasCheque)) setShowCheque(true);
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

  const handleSubmit = async (
    values: AccountVoucherFormValues,
    helpers: FormikHelpers<AccountVoucherFormValues>
  ) => {
    helpers.setStatus(null);
    const payload = buildAccountVoucherPayload(voucherType, values);
    try {
      if (isEdit && voucherId) {
        await accountVoucherApi.update(voucherId, payload);
        navigate(listPath, { state: { flash: `Voucher ${values.voucherSeries} ${values.voucherNo} updated.` } });
        return;
      }
      const saved = await accountVoucherApi.create(payload);
      const label = `${saved?.voucherSeries ?? values.voucherSeries} ${saved?.voucherNo ?? values.voucherNo}`.trim();
      if (saveAndNew.current) {
        saveAndNew.current = false;
        notifySuccess(`Voucher ${label} posted.`);
        const next = await fetchNextNumber(values.branchId, values.voucherSeries);
        helpers.resetForm({
          values: {
            ...emptyAccountVoucherForm(voucherType),
            branchId: values.branchId,
            voucherDate: values.voucherDate,
            headerAccountId: values.headerAccountId,
            headerAccountName: values.headerAccountName,
            currentBalanceLabel: values.currentBalanceLabel,
            ...(next ?? {}),
          },
        });
        return;
      }
      navigate(listPath, { state: { flash: `Voucher ${label} posted.` } });
    } catch (err: unknown) {
      saveAndNew.current = false;
      helpers.setStatus(getApiMessage(err, 'Unable to save voucher.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={voucherIcon(voucherType)}
      title={isEdit ? `Edit ${singular}` : `New ${singular}`}
      subtitle={`Transactions → Accounts → ${transactionLabel}`}
      listPath={listPath}
    >
      <MasterFormState loading={loadingRecord} error={loadError} />
      {loadingRecord || loadError ? null : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, setValues, submitForm, submitCount, isSubmitting, status }) => {
            const invalid = (name: string) =>
              getIn(touched, name) && getIn(errors, name) ? ' is-invalid' : '';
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
            const filledLines = values.lines.filter((row) => !lineIsBlank(row)).length;
            const headerAccount = accountById.get(values.headerAccountId);
            const branchName =
              branches.find((row) => String(row.branchID) === values.branchId)?.branchName ?? '—';
            const linesError = typeof errors.lines === 'string' ? errors.lines : null;
            const lineAccounts = isJournal
              ? allAccounts
              : allAccounts.filter((row) => String(row.accountId) !== values.headerAccountId);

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
            const lineInvalid = (index: number, key: keyof AccountVoucherLine) =>
              lineError(index, key) ? ' is-invalid' : '';
            const rowHasError = (index: number) =>
              Boolean(rowErrors[index]) && (Boolean(getIn(touched, `lines.${index}`)) || submitCount > 0);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Receipt size={15} />} title="Voucher Details">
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
                          <MasterFieldError name="branchId" />
                        </div>

                        {!isJournal ? (
                          <div className="col-12 col-md-4">
                            <ReqLabel required htmlFor="headerAccountId">
                              {ACCOUNT_LABEL[voucherType]}
                            </ReqLabel>
                            <Field
                              as="select"
                              id="headerAccountId"
                              name="headerAccountId"
                              className={`form-select${invalid('headerAccountId')}`}
                              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                                const account = accountById.get(event.target.value);
                                patch({
                                  headerAccountId: event.target.value,
                                  headerAccountName: account?.accountName ?? '',
                                  currentBalanceLabel: account ? money(account.currentBalance) : '',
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
                            <MasterFieldError name="headerAccountId" />
                          </div>
                        ) : null}

                        <div className="col-6 col-md-2">
                          <ReqLabel required htmlFor="voucherDate">Date</ReqLabel>
                          <Field
                            type="date"
                            id="voucherDate"
                            name="voucherDate"
                            max={todayIso()}
                            className={`form-control${invalid('voucherDate')}`}
                          />
                          <MasterFieldError name="voucherDate" />
                        </div>

                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="voucherNo">Voucher No</ReqLabel>
                          <input
                            id="voucherNo"
                            className="form-control"
                            value={`${values.voucherSeries} ${values.voucherNo || '—'}`.trim()}
                            readOnly
                            title="Generated automatically"
                          />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<ListOrdered size={15} />}
                      title="Particulars"
                      hint={
                        isJournal
                          ? 'Enter each account with its debit or credit. Total debit must equal total credit.'
                          : `Enter each account ${voucherType.endsWith('Receipt') || voucherType === 'BankDeposit' ? 'received from' : 'paid to'} with its amount.`
                      }
                    >
                      {!isJournal && !BANK_TYPES.includes(voucherType) ? (
                        <label className="mc-choice mb-2">
                          <input
                            type="checkbox"
                            checked={showCheque}
                            disabled={values.lines.some(lineHasCheque)}
                            onChange={(event) => setShowCheque(event.target.checked)}
                          />
                          <span>Cheque details</span>
                        </label>
                      ) : null}

                      <FieldArray name="lines">
                        {({ push, remove }) => (
                          <>
                            <div className="cg-table-wrap rc-lines-wrap">
                              <table
                                className="cg-table enr-table rc-lines-table"
                                style={showCheque ? undefined : { minWidth: 0 }}
                              >
                                <thead>
                                  <tr>
                                    <th className="is-center" style={{ width: 44 }}>#</th>
                                    <th style={{ minWidth: 200 }}>Account</th>
                                    <th style={{ minWidth: 180 }}>Narration</th>
                                    {isJournal ? (
                                      <>
                                        <th className="is-num" style={{ width: 130 }}>Debit</th>
                                        <th className="is-num" style={{ width: 130 }}>Credit</th>
                                      </>
                                    ) : (
                                      <th className="is-num" style={{ width: 140 }}>Amount</th>
                                    )}
                                    {showCheque ? (
                                      <>
                                        <th style={{ minWidth: 120 }}>Chq No</th>
                                        <th style={{ minWidth: 140 }}>Chq Date</th>
                                        <th style={{ minWidth: 130 }}>Bank</th>
                                        <th style={{ minWidth: 110 }}>Place</th>
                                      </>
                                    ) : null}
                                    <th className="is-center" style={{ width: 56 }} />
                                  </tr>
                                </thead>
                                <tbody>
                                  {values.lines.map((row, index) => (
                                    <tr key={row.lineId ?? `line-${index}`} className={rowHasError(index) ? 'rc-line-error' : undefined}>
                                      <td className="is-center">{index + 1}</td>
                                      <td>
                                        <Field
                                          as="select"
                                          name={lineField(index, 'accountId')}
                                          className={`form-select form-select-sm${lineInvalid(index, 'accountId')}`}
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
                                      </td>
                                      <td>
                                        <Field
                                          name={lineField(index, 'narration')}
                                          maxLength={NARRATION_MAX}
                                          placeholder="Particulars"
                                          className={`form-control form-control-sm${lineInvalid(index, 'narration')}`}
                                        />
                                      </td>
                                      {isJournal ? (
                                        <>
                                          <td>
                                            <input
                                              inputMode="decimal"
                                              placeholder="0.00"
                                              value={row.debitAmount}
                                              title={lineError(index, 'debitAmount')}
                                              className={`form-control form-control-sm text-end${lineInvalid(index, 'debitAmount')}`}
                                              onChange={(event) =>
                                                patchLine(index, { debitAmount: sanitizeMoney(event.target.value) })
                                              }
                                            />
                                          </td>
                                          <td>
                                            <input
                                              inputMode="decimal"
                                              placeholder="0.00"
                                              value={row.creditAmount}
                                              title={lineError(index, 'creditAmount')}
                                              className={`form-control form-control-sm text-end${lineInvalid(index, 'creditAmount')}`}
                                              onChange={(event) =>
                                                patchLine(index, { creditAmount: sanitizeMoney(event.target.value) })
                                              }
                                            />
                                          </td>
                                        </>
                                      ) : (
                                        <td>
                                          <input
                                            inputMode="decimal"
                                            placeholder="0.00"
                                            value={row.amount}
                                            title={lineError(index, 'amount')}
                                            className={`form-control form-control-sm text-end${lineInvalid(index, 'amount')}`}
                                            onChange={(event) =>
                                              patchLine(index, { amount: sanitizeMoney(event.target.value) })
                                            }
                                          />
                                        </td>
                                      )}
                                      {showCheque ? (
                                        <>
                                          <td>
                                            <Field
                                              name={lineField(index, 'chequeNumber')}
                                              maxLength={20}
                                              className={`form-control form-control-sm${lineInvalid(index, 'chequeNumber')}`}
                                              title={lineError(index, 'chequeNumber')}
                                            />
                                          </td>
                                          <td>
                                            <Field
                                              type="date"
                                              name={lineField(index, 'chequeDate')}
                                              className={`form-control form-control-sm${lineInvalid(index, 'chequeDate')}`}
                                              title={lineError(index, 'chequeDate')}
                                            />
                                          </td>
                                          <td>
                                            <Field
                                              name={lineField(index, 'chequeBank')}
                                              maxLength={100}
                                              className="form-control form-control-sm"
                                            />
                                          </td>
                                          <td>
                                            <Field
                                              name={lineField(index, 'chequePlace')}
                                              maxLength={60}
                                              className="form-control form-control-sm"
                                            />
                                          </td>
                                        </>
                                      ) : null}
                                      <td className="is-center">
                                        <button
                                          type="button"
                                          className="cg-action-btn is-close"
                                          title="Remove line"
                                          disabled={values.lines.length <= 1}
                                          onClick={() => remove(index)}
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot>
                                  <tr>
                                    <th colSpan={3} className="text-end">Total</th>
                                    {isJournal ? (
                                      <>
                                        <th className="is-num">₹{money(debitTotal)}</th>
                                        <th className={`is-num${Math.abs(difference) >= 0.01 ? ' text-danger' : ''}`}>
                                          ₹{money(creditTotal)}
                                        </th>
                                      </>
                                    ) : (
                                      <th className="is-num">₹{money(grandTotal)}</th>
                                    )}
                                    {showCheque ? <th colSpan={4} /> : null}
                                    <th />
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                            {values.lines.some((_, index) => rowHasError(index)) ? (
                              <div className="gr-field-error mt-2">
                                {(() => {
                                  const index = values.lines.findIndex((_, i) => rowHasError(i));
                                  const first = Object.values(rowErrors[index] ?? {}).find(Boolean);
                                  return first ? `Line ${index + 1}: ${first}` : null;
                                })()}
                              </div>
                            ) : null}
                            {linesError && submitCount > 0 ? (
                              <div className="gr-field-error mt-2">{linesError}</div>
                            ) : null}
                            <button
                              type="button"
                              className="sc-btn sc-btn--ghost mt-2"
                              onClick={() => push(emptyVoucherLine())}
                            >
                              <Plus size={15} />
                              Add Line
                            </button>
                          </>
                        )}
                      </FieldArray>
                    </MasterSection>

                    <MasterSection icon={<FileText size={15} />} title="Narration">
                      <Field
                        as="textarea"
                        id="headerNarration"
                        name="headerNarration"
                        rows={2}
                        maxLength={HEADER_NARRATION_MAX}
                        placeholder="Overall narration for this voucher"
                        className={`form-control${invalid('headerNarration')}`}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name="headerNarration" />
                        <small className="text-muted ms-auto">
                          {values.headerNarration.length}/{HEADER_NARRATION_MAX}
                        </small>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          {voucherIcon(voucherType, 16)}
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {isJournal ? singular : values.headerAccountName || 'No account selected'}
                          </div>
                          <div className="rc-side-sub">
                            {`${values.voucherSeries} ${values.voucherNo || ''}`.trim()} · {transactionLabel}
                          </div>
                        </div>
                      </div>

                      {isJournal ? (
                        <>
                          <div className="rc-side-stats">
                            <div className="rc-side-stat is-blue">
                              <span>Total Debit</span>
                              <strong>₹{money(debitTotal)}</strong>
                            </div>
                            <div className="rc-side-stat is-amber">
                              <span>Total Credit</span>
                              <strong>₹{money(creditTotal)}</strong>
                            </div>
                          </div>
                          <div
                            className={`rc-side-stat rc-side-stat--wide ${
                              Math.abs(difference) < 0.01 && debitTotal > 0 ? 'is-green' : 'is-red'
                            }`}
                          >
                            <span>{Math.abs(difference) < 0.01 && debitTotal > 0 ? 'Balanced' : 'Difference'}</span>
                            <strong>₹{money(Math.abs(difference))}</strong>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="rc-side-stats">
                            <div className="rc-side-stat is-blue">
                              <span>Current Balance</span>
                              <strong>
                                {headerAccount
                                  ? `₹${money(headerAccount.currentBalance)}`
                                  : values.currentBalanceLabel
                                    ? `₹${values.currentBalanceLabel}`
                                    : '—'}
                              </strong>
                            </div>
                            <div className="rc-side-stat is-amber">
                              <span>Lines</span>
                              <strong>{filledLines}</strong>
                            </div>
                          </div>
                          <div className="rc-side-stat is-green rc-side-stat--wide">
                            <span>Voucher Total</span>
                            <strong>₹{money(grandTotal)}</strong>
                          </div>
                        </>
                      )}

                      <dl className="rc-side-meta">
                        <dt>Branch</dt>
                        <dd>{branchName}</dd>
                        <dt>Date</dt>
                        <dd>{values.voucherDate ? values.voucherDate.split('-').reverse().join('/') : '—'}</dd>
                        {isJournal ? (
                          <>
                            <dt>Lines</dt>
                            <dd>{filledLines}</dd>
                          </>
                        ) : null}
                        <dt>Narration</dt>
                        <dd>{values.headerNarration.trim() || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Voucher' : 'Post Voucher'}
                  onCancel={() => navigate(listPath)}
                  extra={
                    !isEdit ? (
                      <button
                        type="button"
                        className="sc-btn sc-btn--ghost"
                        disabled={isSubmitting}
                        onClick={() => {
                          saveAndNew.current = true;
                          void submitForm().then(() => {
                            saveAndNew.current = false;
                          });
                        }}
                      >
                        <Save size={15} />
                        Post &amp; New
                      </button>
                    ) : null
                  }
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
