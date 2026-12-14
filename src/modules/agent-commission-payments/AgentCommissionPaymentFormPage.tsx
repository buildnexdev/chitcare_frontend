/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission payment form page for the agent commission payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, FileText, UserRound, Wallet } from 'lucide-react';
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
import '../../styles/member-receipt.css';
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

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    try {
      const payload = buildAgentCommissionPaymentPayload(values);
      if (isEdit && paymentId) {
        await agentCommissionPaymentApi.update(paymentId, payload);
        navigate(LIST_PATH, { state: { flash: 'Agent commission payment updated successfully.' } });
        return;
      }
      await agentCommissionPaymentApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Commission payment of ₹${money(num(values.amount))} saved for ${values.agentName || 'the agent'}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save commission payment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Wallet size={18} />}
      title={isEdit ? 'Edit Agent Commission Payment' : 'New Agent Commission Payment'}
      subtitle="Transactions → Agents → Agent Commission Payment Entry"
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
            const invalid = (name: keyof Values) => (touched[name] && errors[name] ? ' is-invalid' : '');
            const patch = (next: Partial<Values>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const applyValues: SetValues = (update) => void setValues(update, true);
            const seriesBills = bills.filter(
              (bill) =>
                (bill.voucherSeries || '').toUpperCase() ===
                (values.billSeries.trim() || DEFAULT_BILL_SERIES).toUpperCase()
            );
            const balanceTone = billBalance !== null && billBalance <= 0 ? 'is-red' : 'is-green';

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection
                      icon={<FileText size={15} />}
                      title="Commission Bill"
                      hint={isEdit ? undefined : 'Enter the bill number and tab out to load the agent and amounts.'}
                    >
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel required htmlFor="billSeries">Bill Series</ReqLabel>
                          <Field
                            id="billSeries"
                            name="billSeries"
                            readOnly={isEdit}
                            maxLength={40}
                            className={`form-control${invalid('billSeries')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              resetBill();
                              patch({ billSeries: event.target.value.toUpperCase(), ...clearedBill });
                            }}
                            onBlur={() => void loadBill(values, applyValues)}
                          />
                          <MasterFieldError name="billSeries" />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel required htmlFor="billNo">Bill No</ReqLabel>
                          <Field
                            id="billNo"
                            name="billNo"
                            readOnly={isEdit}
                            inputMode="numeric"
                            maxLength={9}
                            list={!isEdit && seriesBills.length ? 'agcom-bill-options' : undefined}
                            placeholder={values.branchId ? 'Bill number' : 'Select branch first'}
                            disabled={!values.branchId}
                            className={`form-control${invalid('billNo') || invalid('billId')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              resetBill();
                              patch({ billNo: event.target.value.replace(/\D/g, ''), ...clearedBill });
                            }}
                            onBlur={() => void loadBill(values, applyValues)}
                            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                              if (event.key === 'Enter') {
                                event.preventDefault();
                                void loadBill(values, applyValues);
                              }
                            }}
                          />
                          <datalist id="agcom-bill-options">
                            {seriesBills.map((bill) => (
                              <option key={bill.billId} value={String(bill.voucherNo)}>
                                {`${bill.agentName} · ${formatDate(bill.billingDate)} · ₹${money(bill.finalBillAmount)}`}
                              </option>
                            ))}
                          </datalist>
                          <MasterFieldError name="billNo" />
                          {values.billNo && !billError && !loadingBill ? (
                            <MasterFieldError name="billId" />
                          ) : null}
                          {loadingBill ? <small className="text-muted">Loading bill…</small> : null}
                        </div>
                        {billError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{billError}</div>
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
                              readOnly
                              maxLength={40}
                              className={`form-control${invalid('paymentSeries')}`}
                              style={{ maxWidth: 90 }}
                            />
                            <Field
                              id="paymentNo"
                              name="paymentNo"
                              readOnly
                              placeholder="Auto"
                              className={`form-control${invalid('paymentNo')}`}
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
                            min={values.billDate || undefined}
                            max={todayIso()}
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
                        <div className="col-12 col-md-8">
                          <ReqLabel required htmlFor="accountId">Bank / Other A/C</ReqLabel>
                          <Field
                            as="select"
                            id="accountId"
                            name="accountId"
                            className={`form-select${invalid('accountId')}`}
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
                          <MasterFieldError name="accountId" />
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="tdsDeduction">TDS</ReqLabel>
                          <Field
                            id="tdsDeduction"
                            name="tdsDeduction"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('tdsDeduction')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('tdsDeduction', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="tdsDeduction" />
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="receiptAdj">Receipt Adj</ReqLabel>
                          <Field
                            id="receiptAdj"
                            name="receiptAdj"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('receiptAdj')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptAdj', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="receiptAdj" />
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="narration">Narration</ReqLabel>
                          <Field
                            id="narration"
                            name="narration"
                            as="textarea"
                            rows={2}
                            maxLength={500}
                            placeholder="Optional note for this payment"
                            className={`form-control${invalid('narration')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="narration" />
                            <small className="text-muted ms-auto">{values.narration.length}/500</small>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<CreditCard size={15} />}
                      title="Cheque Details"
                      hint="Leave blank for cash / transfer payments."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="chequeNumber">Cheque Number</ReqLabel>
                          <Field
                            id="chequeNumber"
                            name="chequeNumber"
                            maxLength={60}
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
                            {loadingBill ? 'Loading bill…' : values.agentName || 'No bill selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.agentName
                              ? `Bill ${values.billSeries} ${values.billNo} · ${formatDate(values.billDate)}`
                              : 'Enter a commission bill to see the payable position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Bill Gross</span>
                          <strong>₹{money(billInfo?.gross ?? num(values.billGrossAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Bill TDS</span>
                          <strong>₹{money(billInfo?.tds ?? 0)}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Net Payable</span>
                          <strong>₹{money(billInfo?.net ?? 0)}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Paid on Bill</span>
                          <strong>₹{money(billPaid)}</strong>
                        </div>
                      </div>
                      <div className={`rc-side-stat ${balanceTone} rc-side-stat--wide`}>
                        <span>Bill Balance</span>
                        <strong>₹{money(billBalance ?? 0)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>This payment</dt>
                        <dd>₹{money(num(values.amount))}</dd>
                        <dt>Balance after</dt>
                        <dd>{billBalance === null ? '—' : `₹${money(billBalance - num(values.amount))}`}</dd>
                      </dl>

                      {position ? (
                        <>
                          <div className="rc-side-title">Agent position (this branch)</div>
                          <dl className="rc-side-meta">
                            <dt>Commission billed</dt>
                            <dd>₹{money(position.billed)} ({position.billCount})</dd>
                            <dt>Commission paid</dt>
                            <dd>₹{money(position.paid)} ({position.paymentCount})</dd>
                            <dt>Advances paid</dt>
                            <dd>₹{money(position.advances)} ({position.advanceCount})</dd>
                            <dt>Outstanding</dt>
                            <dd>₹{money(position.outstanding)}</dd>
                          </dl>
                        </>
                      ) : null}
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
