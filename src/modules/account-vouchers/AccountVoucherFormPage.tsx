import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import { List, Minus, Plus, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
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
  type AccountVoucherType,
} from '../../services/accountVoucherService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

export type AccountVoucherFormPageProps = {
  voucherType: AccountVoucherType;
  transactionLabel: string;
  listPath: string;
  entryPath: string;
};

const money = (value: number) =>
  Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function AccountVoucherFormPage({
  voucherType,
  transactionLabel,
  listPath,
  entryPath: _entryPath,
}: AccountVoucherFormPageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const voucherId = id ? Number(id) : null;
  const isEdit = voucherId !== null && !Number.isNaN(voucherId);
  const isJournal = voucherType === 'Journal';

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        headerAccountId: isJournal
          ? Yup.string()
          : Yup.string().required('Account is required'),
        voucherDate: Yup.string().required('Transaction date is required'),
        lines: isJournal
          ? Yup.array()
              .test(
                'journal-lines',
                'Add at least one line with debit or credit',
                (lines) =>
                  Array.isArray(lines) &&
                  lines.some(
                    (line) =>
                      Number((line as { debitAmount?: string })?.debitAmount || 0) > 0 ||
                      Number((line as { creditAmount?: string })?.creditAmount || 0) > 0
                  )
              )
              .test(
                'journal-balance',
                'Total debit and credit must match and be greater than zero',
                (lines) => {
                  if (!Array.isArray(lines)) return false;
                  const debit = lines.reduce(
                    (total, line) =>
                      total + Number((line as { debitAmount?: string })?.debitAmount || 0),
                    0
                  );
                  const credit = lines.reduce(
                    (total, line) =>
                      total + Number((line as { creditAmount?: string })?.creditAmount || 0),
                    0
                  );
                  return debit > 0 && Math.abs(debit - credit) < 0.01;
                }
              )
          : Yup.array().test(
              'lines-with-amount',
              'Add at least one line with amount greater than zero',
              (lines) =>
                Array.isArray(lines) &&
                lines.some((line) => Number((line as { amount?: string })?.amount || 0) > 0)
            ),
      }),
    [isJournal]
  );

  const [initialValues, setInitialValues] = useState<AccountVoucherFormValues>(
    emptyAccountVoucherForm(voucherType)
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allAccounts, setAllAccounts] = useState<AccountListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = isEdit ? `Edit ${transactionLabel}` : transactionLabel;

  const headerAccounts = useMemo(() => {
    if (voucherType === 'BankDeposit' || voucherType === 'BankPayment') {
      const bankLike = allAccounts.filter((row) => /bank/i.test(row.accountName || ''));
      return bankLike.length > 0 ? bankLike : allAccounts;
    }
    if (voucherType === 'PettyCashReceipt' || voucherType === 'PettyCashPayment') {
      const pettyLike = allAccounts.filter((row) => /petty/i.test(row.accountName || ''));
      return pettyLike.length > 0 ? pettyLike : allAccounts;
    }
    if (voucherType === 'CashReceipt' || voucherType === 'CashPayment') {
      const cashLike = allAccounts.filter((row) => /cash/i.test(row.accountName || ''));
      return cashLike.length > 0 ? cashLike : allAccounts;
    }
    return allAccounts;
  }, [allAccounts, voucherType]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, accountResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAllAccounts(accountResult.data);
    } catch {
      setBranches([]);
      setAllAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || voucherId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await accountVoucherApi.get(voucherId);
        if (!cancelled) setInitialValues(recordToAccountVoucherForm(record));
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
        <Link to={listPath} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader title={title} description={`Transactions → Accounts → ${transactionLabel}`} />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildAccountVoucherPayload(voucherType, values);
          try {
            if (isEdit && voucherId) {
              await accountVoucherApi.update(voucherId, payload);
              setSuccessMessage('voucher successfully posted');
              helpers.setSubmitting(false);
              return;
            }
            await accountVoucherApi.create(payload);
            setSuccessMessage('voucher successfully posted');
            helpers.resetForm({ values: emptyAccountVoucherForm(voucherType) });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save voucher.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => {
          const grandTotal = sumVoucherLineAmounts(values.lines);
          const debitTotal = sumVoucherLineDebits(values.lines);
          const creditTotal = sumVoucherLineCredits(values.lines);
          const journalBalanced =
            !isJournal || (debitTotal > 0 && Math.abs(debitTotal - creditTotal) < 0.01);

          return (
            <Form className="member-receipt-form">
              {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
              {successMessage ? (
                <div className="alert alert-success py-2 mb-0">{successMessage}</div>
              ) : null}

              <div className="member-receipt-panel mb-3">
                <h6 className="member-receipt-panel-title">Voucher Details</h6>
                <div className="row g-2">
                  <div className="col-12 col-md-4">
                    <label className="form-label small mb-1">Transaction</label>
                    <input
                      className="form-control form-control-sm"
                      value={transactionLabel}
                      readOnly
                    />
                  </div>
                  <div className="col-12 col-md-4">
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
                          const series =
                            values.voucherSeries || defaultVoucherSeries(voucherType);
                          void accountVoucherApi
                            .nextNumber(Number(event.target.value), voucherType, series)
                            .then((next) => {
                              void setFieldValue('voucherSeries', next.voucherSeries);
                              void setFieldValue('voucherNo', String(next.voucherNo));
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
                  {!isJournal ? (
                    <div className="col-12 col-md-4">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Account
                      </label>
                      <Field
                        as="select"
                        name="headerAccountId"
                        className="form-select form-select-sm"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('headerAccountId', event.target.value);
                          const account = allAccounts.find(
                            (row) => String(row.accountId) === event.target.value
                          );
                          void setFieldValue('headerAccountName', account?.accountName ?? '');
                          if (account) {
                            void setFieldValue('currentBalanceLabel', money(account.currentBalance));
                          }
                        }}
                      >
                        <option value="">Select account</option>
                        {headerAccounts.map((account) => (
                          <option key={account.accountId} value={String(account.accountId)}>
                            {account.accountName}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage
                        name="headerAccountId"
                        component="div"
                        className="text-danger small"
                      />
                    </div>
                  ) : null}
                  <div className="col-6 col-md-3">
                    <label className="form-label small mb-1">
                      <span className="text-danger">*</span> Trans Date
                    </label>
                    <Field type="date" name="voucherDate" className="form-control form-control-sm" />
                    <ErrorMessage name="voucherDate" component="div" className="text-danger small" />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small mb-1">Voucher Series</label>
                    <Field name="voucherSeries" className="form-control form-control-sm" readOnly />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small mb-1">Voucher No</label>
                    <Field name="voucherNo" className="form-control form-control-sm" readOnly />
                  </div>
                  {!isJournal ? (
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">Cur Bal</label>
                      <Field
                        name="currentBalanceLabel"
                        className="form-control form-control-sm"
                        readOnly
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="member-receipt-panel mb-3">
                <h6 className="member-receipt-panel-title">Particulars</h6>
                <FieldArray name="lines">
                  {({ push, remove }) => (
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-2">
                        <thead className="table-light">
                          <tr>
                            <th>Account</th>
                            <th>Narration</th>
                            {isJournal ? (
                              <>
                                <th style={{ width: 100 }} className="text-end">
                                  Debit
                                </th>
                                <th style={{ width: 100 }} className="text-end">
                                  Credit
                                </th>
                              </>
                            ) : (
                              <th style={{ width: 120 }} className="text-end">
                                Amount
                              </th>
                            )}
                            <th>Chq No</th>
                            <th>Chq Date</th>
                            <th>Bank</th>
                            <th>Place</th>
                            <th style={{ width: 72 }} />
                          </tr>
                        </thead>
                        <tbody>
                          {values.lines.map((_line, index) => (
                            <tr key={`line-${index}`}>
                              <td>
                                <Field
                                  as="select"
                                  name={`lines.${index}.accountId`}
                                  className="form-select form-select-sm"
                                  onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                                    void setFieldValue(`lines.${index}.accountId`, event.target.value);
                                    const account = allAccounts.find(
                                      (row) => String(row.accountId) === event.target.value
                                    );
                                    void setFieldValue(
                                      `lines.${index}.accountName`,
                                      account?.accountName ?? ''
                                    );
                                  }}
                                >
                                  <option value="">—</option>
                                  {allAccounts.map((account) => (
                                    <option key={account.accountId} value={String(account.accountId)}>
                                      {account.accountName}
                                    </option>
                                  ))}
                                </Field>
                              </td>
                              <td>
                                <Field
                                  name={`lines.${index}.narration`}
                                  className="form-control form-control-sm"
                                />
                              </td>
                              {isJournal ? (
                                <>
                                  <td>
                                    <Field
                                      name={`lines.${index}.debitAmount`}
                                      className="form-control form-control-sm text-end"
                                    />
                                  </td>
                                  <td>
                                    <Field
                                      name={`lines.${index}.creditAmount`}
                                      className="form-control form-control-sm text-end"
                                    />
                                  </td>
                                </>
                              ) : (
                                <td>
                                  <Field
                                    name={`lines.${index}.amount`}
                                    className="form-control form-control-sm text-end"
                                  />
                                </td>
                              )}
                              <td>
                                <Field
                                  name={`lines.${index}.chequeNumber`}
                                  className="form-control form-control-sm"
                                />
                              </td>
                              <td>
                                <Field
                                  type="date"
                                  name={`lines.${index}.chequeDate`}
                                  className="form-control form-control-sm"
                                />
                              </td>
                              <td>
                                <Field
                                  name={`lines.${index}.chequeBank`}
                                  className="form-control form-control-sm"
                                />
                              </td>
                              <td>
                                <Field
                                  name={`lines.${index}.chequePlace`}
                                  className="form-control form-control-sm"
                                />
                              </td>
                              <td className="text-nowrap">
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary btn-sm p-1"
                                  onClick={() => push(emptyVoucherLine())}
                                  title="Add row"
                                >
                                  <Plus size={14} />
                                </button>
                                {values.lines.length > 1 ? (
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm p-1 ms-1"
                                    onClick={() => remove(index)}
                                    title="Remove row"
                                  >
                                    <Minus size={14} />
                                  </button>
                                ) : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </FieldArray>
                <ErrorMessage name="lines" component="div" className="text-danger small mb-2" />
                <div className="d-flex justify-content-end mb-2">
                  {isJournal ? (
                    <div className="small text-end">
                      <span className="text-muted me-2">Debit Total</span>
                      <strong className="me-3">{money(debitTotal)}</strong>
                      <span className="text-muted me-2">Credit Total</span>
                      <strong className={journalBalanced ? '' : 'text-danger'}>
                        {money(creditTotal)}
                      </strong>
                      {!journalBalanced ? (
                        <span className="text-danger d-block">
                          Debit and credit totals must match.
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <div className="small">
                      <span className="text-muted me-2">Grand Total</span>
                      <strong>{money(grandTotal)}</strong>
                    </div>
                  )}
                </div>
                <div className="col-12">
                  <label className="form-label small mb-1">Narration</label>
                  <Field
                    as="textarea"
                    name="headerNarration"
                    className="form-control form-control-sm"
                    rows={2}
                  />
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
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
                  disabled={isSubmitting}
                  onClick={() => {
                    setSuccessMessage(null);
                    resetForm({ values: emptyAccountVoucherForm(voucherType) });
                  }}
                >
                  <X size={15} />
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                  onClick={() => navigate(listPath)}
                >
                  <List size={15} />
                  Go To List
                </button>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}