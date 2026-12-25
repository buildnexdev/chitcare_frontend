/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission payment form page for the agent commission payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, UserRound, Wallet } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { LoadingSpinner } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  agentCommissionBillApi,
  type AgentCommissionBillRecord,
} from '../../services/agentCommissionBillService';
import {
  agentCommissionPaymentApi,
  buildAgentCommissionPaymentPayload,
  emptyAgentCommissionPaymentForm,
  recordToAgentCommissionPaymentForm,
  type AgentCommissionPaymentFormValues,
} from '../../services/agentCommissionPaymentService';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';
import { loadAgentPosition, type AgentPosition } from './agentPosition';

const LIST_PATH = '/transactions/agents/agent-commission-payment-entry-list';
const DEFAULT_BILL_SERIES = 'AGCOM';
const CODE_RE = /^[A-Za-z0-9/-]*$/;

/*
 * This function is used to define the Values type.
*/
type Values = AgentCommissionPaymentFormValues;

/*
 * This function is used to define the SetValues type.
*/
type SetValues = (update: (current: Values) => Values) => void;

/*
 * This function is used to define the BillInfo type.
*/
type BillInfo = { net: number; gross: number; tds: number };

const clearedBill: Partial<Values> = {
  billId: '',
  agentId: '',
  agentName: '',
  billDate: '',
  billGrossAmount: '0',
  tdsDeduction: '0',
};

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the toAmount type.
*/
const toAmount = (value: number) => (value > 0 ? value.toFixed(2) : '');

/*
 * This function is used to define the paidOnBill type.
*/
const paidOnBill = (position: AgentPosition | null, billId: number, excludePaymentId: number | null) =>
  (position?.payments ?? [])
    .filter(
      (row) =>
        row.billId === billId && row.paymentId !== excludePaymentId && row.status !== 'Cancelled'
    )
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isEdit: boolean, billBalance: number | null) =>
  Yup.object({
    branchId: Yup.string().required('Branch is required'),
    paymentSeries: Yup.string()
      .trim()
      .required('Series is required')
      .max(40, 'Max 40 characters')
      .matches(CODE_RE, 'Only letters, digits, / and -'),
    paymentNo: Yup.string()
      .trim()
      .max(9, 'Max 9 digits')
      .matches(/^\d*$/, 'Payment number must be digits only'),
    billSeries: Yup.string()
      .trim()
      .required('Bill series is required')
      .max(40, 'Max 40 characters')
      .matches(CODE_RE, 'Only letters, digits, / and -'),
    billNo: Yup.string()
      .trim()
      .required('Bill number is required')
      .max(9, 'Max 9 digits')
      .matches(/^\d+$/, 'Bill number must be digits only'),
    billId: isEdit
      ? Yup.string()
      : Yup.string().required('Load a valid commission bill for this series and number'),
    paymentDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      )
      .test('after-bill', 'Transaction date cannot be before the bill date', function (value) {
        const billDate = String(this.parent.billDate ?? '');
        return !value || !billDate || value >= billDate;
      }),
    accountId: Yup.string().required('Bank / other account is required'),
    narration: Yup.string().max(500, 'Max 500 characters'),
    tdsDeduction: moneyField('TDS deduction').test(
      'lte-gross',
      'TDS deduction cannot exceed the bill gross amount',
      function (value) {
        const gross = num(this.parent.billGrossAmount);
        return gross <= 0 || num(value) <= gross;
      }
    ),
    receiptAdj: moneyField('Receipt adjustment'),
    amount: moneyField('Amount')
      .required('Amount is required')
      .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0)
      .test(
        'lte-balance',
        `Amount cannot exceed the bill balance of ₹${money(Math.max(billBalance ?? 0, 0))}`,
        (value) => billBalance === null || num(value) <= billBalance + 0.001
      ),
    chequeNumber: Yup.string()
      .trim()
      .max(60, 'Max 60 characters')
      .matches(CODE_RE, 'Only letters, digits, / and -'),
    chequeDate: Yup.string().when('chequeNumber', ([chequeNumber], field) =>
      String(chequeNumber ?? '').trim() ? field.required('Cheque date is required') : field
    ),
  });

/*
 * This function is used to define the AgentCommissionPaymentFormPage type.
*/
export default function AgentCommissionPaymentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = id ? Number(id) : null;
  const isEdit = paymentId !== null && !Number.isNaN(paymentId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<Values>(emptyAgentCommissionPaymentForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [bills, setBills] = useState<AgentCommissionBillRecord[]>([]);
  const [billInfo, setBillInfo] = useState<BillInfo | null>(null);
  const [position, setPosition] = useState<AgentPosition | null>(null);
  const [billPaid, setBillPaid] = useState(0);
  const [loadingBill, setLoadingBill] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const loadedBillKey = useRef('');

  const loadBills = useCallback(async (branchId: string) => {
    if (!branchId) {
      setBills([]);
      return;
    }
    try {
      const result = await agentCommissionBillApi.list({
        page: 1,
        pageSize: 100,
        branchId: Number(branchId),
      });
      setBills(result.data ?? []);
    } catch {
      setBills([]);
    }
  }, []);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
    ]).then(async ([branchResult, accountResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAccounts(accountResult.status === 'fulfilled' ? accountResult.value.data : []);
      if (isEdit || branchRows.length !== 1) return;
      const only = String(branchRows[0].branchID);
      void loadBills(only);
      const next = await agentCommissionPaymentApi.nextNumber(Number(only)).catch(() => null);
      setInitialValues((current) =>
        current.branchId
          ? current
          : {
              ...current,
              branchId: only,
              ...(next
                ? { paymentSeries: next.paymentSeries, paymentNo: String(next.paymentNo) }
                : {}),
            }
      );
    });
  }, [isEdit, loadBills]);

  const fetchBillContext = useCallback(
    async (branchId: string, billSeries: string, billNo: string) => {
      const preview = await agentCommissionPaymentApi.previewBill(
        Number(branchId),
        billSeries.trim() || DEFAULT_BILL_SERIES,
        Number(billNo)
      );
      const agentPosition = preview.agentId
        ? await loadAgentPosition(Number(branchId), preview.agentId).catch(() => null)
        : null;
      return { preview, agentPosition };
    },
    []
  );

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
        const record = await agentCommissionPaymentApi.get(paymentId);
        if (cancelled) return;
        const values = recordToAgentCommissionPaymentForm(record);
        setInitialValues(values);
        void loadBills(values.branchId);
        if (values.branchId && values.billNo) {
          loadedBillKey.current = `${values.branchId}|${values.billSeries}|${values.billNo}`;
          void fetchBillContext(values.branchId, values.billSeries, values.billNo)
            .then(({ preview, agentPosition }) => {
              if (cancelled) return;
              setBillInfo({
                net: Number(preview.finalBillAmount ?? 0),
                gross: Number(preview.billGrossAmount ?? 0),
                tds: Number(preview.tdsAmount ?? 0),
              });
              setPosition(agentPosition);
              setBillPaid(paidOnBill(agentPosition, preview.billId, paymentId));
            })
            .catch((err: unknown) => {
              if (!cancelled) setBillError(getApiMessage(err, 'Unable to load commission bill.'));
            });
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load commission payment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, paymentId, loadBills, fetchBillContext]);

  const billBalance = billInfo ? billInfo.net - billPaid : null;
  const schema = useMemo(() => buildSchema(isEdit, billBalance), [isEdit, billBalance]);

  const resetBill = () => {
    loadedBillKey.current = '';
    setBillInfo(null);
    setPosition(null);
    setBillPaid(0);
    setBillError(null);
  };

  const loadBill = async (values: Values, setValues: SetValues) => {
    const key = `${values.branchId}|${values.billSeries.trim()}|${values.billNo.trim()}`;
    if (isEdit || !values.branchId || !/^\d+$/.test(values.billNo.trim())) return;
    if (key === loadedBillKey.current) return;
    resetBill();
    loadedBillKey.current = key;
    setLoadingBill(true);
    try {
      const { preview, agentPosition } = await fetchBillContext(
        values.branchId,
        values.billSeries,
        values.billNo.trim()
      );
      const net = Number(preview.finalBillAmount ?? 0);
      const paid = paidOnBill(agentPosition, preview.billId, null);
      setBillInfo({
        net,
        gross: Number(preview.billGrossAmount ?? 0),
        tds: Number(preview.tdsAmount ?? 0),
      });
      setPosition(agentPosition);
      setBillPaid(paid);
      setValues((current) => ({
        ...current,
        billId: String(preview.billId),
        billSeries: preview.billSeries,
        billNo: String(preview.billNo),
        agentId: preview.agentId ? String(preview.agentId) : '',
        agentName: preview.agentName,
        billDate: preview.billDate ? String(preview.billDate).slice(0, 10) : '',
        billGrossAmount: String(preview.billGrossAmount ?? 0),
        tdsDeduction: String(preview.tdsAmount ?? 0),
        amount: toAmount(net - paid),
      }));
      if (net - paid <= 0) setBillError('This commission bill is already fully paid.');
    } catch (err: unknown) {
      setBillError(getApiMessage(err, 'Unable to load commission bill.'));
      setValues((current) => ({ ...current, ...clearedBill }));
    } finally {
      setLoadingBill(false);
    }
  };


  const resetForNew = async (values: Values, helpers: FormikHelpers<Values>) => {
    const blank = emptyAgentCommissionPaymentForm();
    const next: Values = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      paymentDate: values.paymentDate || blank.paymentDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      const numbered = await agentCommissionPaymentApi.nextNumber(Number(next.branchId), next.paymentSeries || undefined).catch(() => null);
      if (numbered) {
        next.paymentSeries = numbered.paymentSeries;
        next.paymentNo = String(numbered.paymentNo);
      }
      void loadBills(next.branchId);
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setBillInfo(null);
    setPosition(null);
    setBillPaid(0);
  };

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildAgentCommissionPaymentPayload(values);
      if (isEdit && paymentId) {
        await agentCommissionPaymentApi.update(paymentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Agent commission payment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await agentCommissionPaymentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Commission payment of ₹${money(num(values.amount))} saved for ${values.agentName || 'the agent'}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save commission payment.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Payments Entry' : 'Payments Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading commission payment…" size="sm" />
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
          const patch = (next: Partial<Values>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const applyValues: SetValues = (update) => void setValues(update, true);
          const seriesBills = bills.filter(
            (bill) =>
              (bill.voucherSeries || '').toUpperCase() ===
              (values.billSeries.trim() || DEFAULT_BILL_SERIES).toUpperCase()
          );
          const loaded = Boolean(billInfo);
          const amountText = (value: number | null | undefined) =>
            loaded && value != null ? money(value) : '—';

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Wallet size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="commissionPayment" label="Payment Code" recordId={paymentId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {billError ? <div className="cg-entry-alert">{billError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Agent Commission Payment
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branchId = event.target.value;
                            resetBill();
                            patch({ branchId, paymentNo: '', billNo: '', ...clearedBill, amount: '' });
                            void loadBills(branchId);
                            if (branchId) {
                              void agentCommissionPaymentApi
                                .nextNumber(Number(branchId), values.paymentSeries.trim() || undefined)
                                .then((next) =>
                                  patch({
                                    paymentSeries: next.paymentSeries,
                                    paymentNo: String(next.paymentNo),
                                  })
                                )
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Series & No" required>
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly maxLength={40} />
                          <Field name="paymentNo" readOnly placeholder="Auto" />
                        </span>
                        <EntryError name="paymentSeries" />
                        <EntryError name="paymentNo" />
                      </EntryRow>
                      <EntryRow label="Bill Series & No" required>
                        <span className="rc-series-pair">
                          <Field name="billSeries">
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
                                maxLength={40}
                                onChange={(event) => {
                                  resetBill();
                                  patch({
                                    billSeries: event.target.value.toUpperCase(),
                                    ...clearedBill,
                                  });
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadBill(values, applyValues);
                                }}
                              />
                            )}
                          </Field>
                          <Field name="billNo">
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
                                list={!isEdit && seriesBills.length ? 'agcom-bill-options' : undefined}
                                placeholder={values.branchId ? 'Bill number' : 'Select branch first'}
                                disabled={!values.branchId}
                                onChange={(event) => {
                                  resetBill();
                                  patch({
                                    billNo: event.target.value.replace(/\D/g, ''),
                                    ...clearedBill,
                                  });
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadBill(values, applyValues);
                                }}
                                onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                                  if (event.key === 'Enter') {
                                    event.preventDefault();
                                    void loadBill(values, applyValues);
                                  }
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="agcom-bill-options">
                            {seriesBills.map((bill) => (
                              <option key={bill.billId} value={String(bill.voucherNo)}>
                                {`${bill.agentName} · ${formatDate(bill.billingDate)} · ₹${money(bill.finalBillAmount)}`}
                              </option>
                            ))}
                          </datalist>
                        </span>
                        <EntryError name="billSeries" />
                        <EntryError name="billNo" />
                        {values.billNo && !billError && !loadingBill ? (
                          <EntryError name="billId" />
                        ) : null}
                        {loadingBill ? <div className="gr-field-error">Loading bill…</div> : null}
                      </EntryRow>
                      <EntryRow label="Agent Name" required>
                        <input
                          readOnly
                          value={loadingBill ? 'Loading…' : values.agentName}
                          aria-label="Agent Name"
                        />
                      </EntryRow>
                      <EntryRow label="Trans.Date" required>
                        <DateField name="paymentDate" />
                        <EntryError name="paymentDate" />
                      </EntryRow>
                      <EntryRow label="Bank/Other A/C" required>
                        <Field
                          as="select"
                          name="accountId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const accountId = event.target.value;
                            const account = accounts.find((row) => String(row.accountId) === accountId);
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
                        <Field name="narration" as="textarea" rows={2} maxLength={500} />
                        <EntryError name="narration" />
                      </EntryRow>
                      <EntryRow label="TDS Deduction">
                        <Field name="tdsDeduction">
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
                                void setFieldValue('tdsDeduction', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="tdsDeduction" />
                      </EntryRow>
                      <EntryRow label="Receipt Adj">
                        <Field name="receiptAdj">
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
                                void setFieldValue('receiptAdj', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="receiptAdj" />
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
                      <EntryRow label="Number" required={Boolean(values.chequeNumber.trim())}>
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
                      Agent Information
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong className="rc-side-name is-agent">
                          {loadingBill ? 'Loading…' : values.agentName ? `: ${values.agentName}` : '—'}
                        </strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bill Date</span>
                        <strong>{loaded ? formatDate(values.billDate) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bill Gross Amount</span>
                        <strong>{amountText(billInfo?.gross)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bill TDS</span>
                        <strong>{amountText(billInfo?.tds)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Net Payable</span>
                        <strong>{amountText(billInfo?.net)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Paid on Bill</span>
                        <strong>{loaded ? money(billPaid) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bill Balance</span>
                        <strong>{billBalance === null ? '—' : money(billBalance)}</strong>
                      </div>
                      {position ? (
                        <>
                          <div className="rc-refund-line">
                            <span>Commission billed</span>
                            <strong>{money(position.billed)}</strong>
                          </div>
                          <div className="rc-refund-line">
                            <span>Commission paid</span>
                            <strong>{money(position.paid)}</strong>
                          </div>
                          <div className="rc-refund-line">
                            <span>Advances paid</span>
                            <strong>{money(position.advances)}</strong>
                          </div>
                          <div className="rc-refund-line">
                            <span>Outstanding</span>
                            <strong>{money(position.outstanding)}</strong>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('Agent Commission Payment', [
                    [
                      'Branch',
                      branches.find((row) => String(row.branchID) === values.branchId)?.branchName ||
                        '',
                    ],
                    ['Series & No', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Bill', `${values.billSeries} ${values.billNo}`.trim()],
                    ['Agent', values.agentName],
                    ['Trans. Date', formatDate(values.paymentDate)],
                    ['Bank/Other A/C', values.accountName],
                    ['Amount', values.amount ? money(num(values.amount)) : ''],
                    ['Cheque Number', values.chequeNumber],
                    ['Cheque Date', formatDate(values.chequeDate)],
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
