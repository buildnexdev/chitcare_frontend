/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member receipt form page for the member receipts.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  CalendarRange,
  IndianRupee,
  Landmark,
  NotebookPen,
  Printer,
  ReceiptText,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  ADJUSTED_FROM_MODES,
  ADJUSTED_TO_MODES,
  DAILY_ADJ_MODES,
  DAILY_MODES,
  MEMBER_MODES,
  WEEKLY_MODES,
  buildReceiptPayload,
  emptyMemberReceiptForm,
  memberReceiptApi,
  normalizeAdvRctAdjMode,
  recordToForm,
  type GroupMemberOption,
  type InstallmentPreviewRow,
  type MemberReceiptFormValues,
  type ReceiptType,
} from '../../services/memberReceiptService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/member-receipt.css';
import {
  isChequeMode,
  money,
  moneyField,
  num,
  receiptBaseRules,
  sanitizeMoney,
  todayIso,
} from './receiptFormUtils';

/*
 * This function is used to define the Props type.
*/
type Props = {
  receiptType?: ReceiptType;
};

/*
 * This function is used to define the MoneyKey type.
*/
type MoneyKey =
  | 'receiptAmount'
  | 'incentive'
  | 'futureAmount'
  | 'subscriptionAmount'
  | 'discount'
  | 'bankCharges'
  | 'penalty'
  | 'incCharge'
  | 'verifCharge'
  | 'enrollmentFee'
  | 'otherCharges'
  | 'chequeAmount';

const CHARGE_FIELDS = [
  ['bankCharges', 'Bank Charges'],
  ['penalty', 'Penalty'],
  ['incCharge', 'Inc Charge'],
  ['verifCharge', 'Verif. Charge'],
  ['enrollmentFee', 'Enrollment Fee'],
  ['otherCharges', 'Other Charges'],
] as const;

const ADV_RCT_ADJ = 'Adv. Rct. Adj';
const ADV_DEBIT_LABEL = 'ADVANCED SUBSCRIPTION COLLECTION';

/*
 * This function is used to define the isAdvRctAdjMode type.
*/
const isAdvRctAdjMode = (mode: string) => mode === ADV_RCT_ADJ || mode === 'Adv.Rct.Adj';

/*
 * This function is used to define the sumCharges type.
*/
const sumCharges = (values: MemberReceiptFormValues) =>
  CHARGE_FIELDS.reduce((sum, [key]) => sum + num(values[key]), 0);

const CONFIG: Record<
  'Member' | 'Daily' | 'Weekly' | 'DailyAdj',
  { listPath: string; noun: string; modes: readonly string[] }
> = {
  Member: {
    listPath: '/transactions/members/member-receipt-entry-list',
    noun: 'Member Receipt',
    modes: MEMBER_MODES,
  },
  Daily: {
    listPath: '/transactions/members/daily-receipt-entry-list',
    noun: 'Daily Receipt',
    modes: DAILY_MODES,
  },
  Weekly: {
    listPath: '/transactions/members/weekly-receipt-entry-list',
    noun: 'Weekly Receipt',
    modes: WEEKLY_MODES,
  },
  DailyAdj: {
    listPath: '/transactions/members/daily-adj-receipt-entry-list',
    noun: 'Daily Adjustment Receipt',
    modes: DAILY_ADJ_MODES,
  },
};

/*
 * This function is used to define the MemberReceiptFormPage type.
*/
export default function MemberReceiptFormPage({ receiptType = 'Member' }: Props) {
  const configKey =
    receiptType === 'Daily' || receiptType === 'Weekly' || receiptType === 'DailyAdj'
      ? receiptType
      : 'Member';
  const config = CONFIG[configKey];
  const isDailyAdj = receiptType === 'DailyAdj';
  const isSimpleReceipt = receiptType === 'Daily' || receiptType === 'Weekly';
  const LIST_PATH = config.listPath;
  const modes = config.modes;
  const showPrintAction = !isSimpleReceipt;
  const showSelfChits = !isSimpleReceipt && !isDailyAdj;
  const allowAdjustedFrom = !isSimpleReceipt && !isDailyAdj;
  const allowAdjustedTo = !isSimpleReceipt;

  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const queryMode = normalizeAdvRctAdjMode(searchParams.get('mode'));
  const printAfterSave = useRef(false);

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(() => {
    const base = emptyMemberReceiptForm(receiptType);
    if (!isEdit && receiptType === 'Member' && queryMode && modes.includes(queryMode)) {
      base.mode = queryMode;
      if (ADJUSTED_FROM_MODES.has(queryMode)) base.debitToLabel = ADV_DEBIT_LABEL;
    }
    return base;
  });
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [installments, setInstallments] = useState<InstallmentPreviewRow[]>([]);
  const [address, setAddress] = useState('');
  const [payable, setPayable] = useState(0);
  const [paid, setPaid] = useState(0);
  const [paidUpTo, setPaidUpTo] = useState<string | null>(null);
  const [selfChitsHint, setSelfChitsHint] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const installmentCount = installments.length;

  const schema = useMemo(
    () =>
      Yup.object({
        ...receiptBaseRules(modes),
        receiptAmount: receiptBaseRules(modes).receiptAmount.test(
          'charges',
          'Total charges cannot exceed the receipt amount',
          function (value) {
            return sumCharges(this.parent as MemberReceiptFormValues) <= num(value);
          }
        ),
        incentive: moneyField('Incentive'),
        futureAmount: moneyField('Future amount'),
        bankCharges: moneyField('Bank charges'),
        penalty: moneyField('Penalty'),
        incCharge: moneyField('Inc charge'),
        verifCharge: moneyField('Verification charge'),
        enrollmentFee: moneyField('Enrollment fee'),
        otherCharges: moneyField('Other charges'),
        chequeAmount: moneyField('Cheque amount').test(
          'covers',
          'Instrument amount cannot be less than the receipt amount',
          function (value) {
            return !value || !isChequeMode(this.parent.mode) || num(value) >= num(this.parent.receiptAmount);
          }
        ),
        installmentFrom: Yup.string()
          .trim()
          .matches(/^\d*$/, 'Digits only')
          .test('min', 'Must be at least 1', (value) => !value || Number(value) >= 1)
          .test(
            'max',
            `Only ${installmentCount} installment(s) available`,
            (value) => !value || !installmentCount || Number(value) <= installmentCount
          ),
        installmentTo: Yup.string()
          .trim()
          .matches(/^\d*$/, 'Digits only')
          .test('from-required', 'Enter Inst From as well', function (value) {
            return !value || Boolean(this.parent.installmentFrom);
          })
          .test('order', 'Inst To cannot be before Inst From', function (value) {
            return !value || !this.parent.installmentFrom || Number(value) >= Number(this.parent.installmentFrom);
          })
          .test(
            'max',
            `Only ${installmentCount} installment(s) available`,
            (value) => !value || !installmentCount || Number(value) <= installmentCount
          ),
        adjustedFrom: Yup.string()
          .trim()
          .max(60, 'Max 60 characters')
          .when('mode', ([mode], field) => {
            if (!allowAdjustedFrom || !ADJUSTED_FROM_MODES.has(mode)) return field;
            if (isAdvRctAdjMode(mode)) {
              return field
                .required('Adjusted From is required')
                .min(5, 'Minimum 5 characters')
                .matches(/^[A-Za-z0-9]+-[A-Za-z][A-Za-z .]*$/, 'Use BranchCode-PersonName (e.g. hyd-pavan)');
            }
            return field.required('Adjusted From is required for this mode').min(3, 'Minimum 3 characters');
          }),
        adjustedTo: Yup.string()
          .trim()
          .max(60, 'Max 60 characters')
          .when('mode', ([mode], field) =>
            allowAdjustedTo && ADJUSTED_TO_MODES.has(mode)
              ? field.required('Adjusted To is required for this mode').min(3, 'Minimum 3 characters')
              : field
          ),
        reason: Yup.string().trim().max(250, 'Max 250 characters'),
      }),
    [modes, installmentCount, allowAdjustedFrom, allowAdjustedTo]
  );

  const title = `${isEdit ? 'Edit' : 'New'} ${config.noun}`;

  useEffect(() => {
    if (isEdit || receiptType !== 'Member' || !queryMode) return;
    setInitialValues((prev) =>
      prev.mode === queryMode
        ? prev
        : {
            ...prev,
            mode: queryMode,
            debitToLabel: ADJUSTED_FROM_MODES.has(queryMode) ? ADV_DEBIT_LABEL : prev.debitToLabel,
          }
    );
  }, [isEdit, queryMode, receiptType]);

  const loadLookups = useCallback(async () => {
    const [branchResult, groupResult, agentResult] = await Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
      agentApi.list({ page: 1, pageSize: 200 }),
    ]);
    const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
    setBranches(branchRows);
    setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
    setAgents(agentResult.status === 'fulfilled' ? agentResult.value.data ?? [] : []);
    if (!isEdit && branchRows.length === 1) {
      const only = String(branchRows[0].branchID);
      setInitialValues((current) => ({
        ...current,
        branchId: current.branchId || only,
        collectionAtBranchId: current.collectionAtBranchId || only,
      }));
    }
  }, [isEdit]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  const resetPreview = () => {
    setInstallments([]);
    setAddress('');
    setPayable(0);
    setPaid(0);
    setPaidUpTo(null);
  };

  useEffect(() => {
    if (!isEdit || receiptId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await memberReceiptApi.get(receiptId);
        if (cancelled) return;
        const form = recordToForm(record);
        form.receiptType = receiptType;
        setInitialValues(form);
        if (form.groupId) {
          const members = await memberReceiptApi.groupMembers(Number(form.groupId));
          if (!cancelled) setGroupMembers(members.data ?? []);
        }
        if (form.groupMemberId) {
          const preview = await memberReceiptApi.preview(Number(form.groupMemberId));
          if (!cancelled) {
            setInstallments(preview.installmentHistory ?? []);
            setAddress(preview.memberAddress ?? '');
            setPayable(preview.payable ?? 0);
            setPaid(preview.paid ?? 0);
            setPaidUpTo(preview.paidUpTo);
          }
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load receipt.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, receiptId, receiptType]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const applyPreview = async (
    groupMemberId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    if (!groupMemberId) {
      resetPreview();
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await memberReceiptApi.preview(Number(groupMemberId));
      setInstallments(preview.installmentHistory ?? []);
      setAddress(preview.memberAddress ?? '');
      setPayable(preview.payable ?? 0);
      setPaid(preview.paid ?? 0);
      setPaidUpTo(preview.paidUpTo);
      void setFieldValue('subscriberName', preview.subscriberName || '');
      void setFieldValue('subscriberCode', preview.subscriberCode || '');
      void setFieldValue('ticketNumber', preview.ticketNumber || preview.chitNumber || '');
      void setFieldValue('chitGroupName', preview.chitGroupName || '');
      void setFieldValue('lessAtCr', String(preview.lessAtCr ?? 0));
      void setFieldValue('netDue', String(preview.netDue ?? 0));
      if (preview.monthlySubscription > 0) {
        void setFieldValue('subscriptionAmount', String(preview.monthlySubscription));
      }
      if ((preview.installmentHistory?.length ?? 0) > 0) {
        void setFieldValue('installmentFrom', '1');
        void setFieldValue('installmentTo', String(Math.min(3, preview.installmentHistory.length)));
      }
    } catch {
      resetPreview();
    } finally {
      setLoadingPreview(false);
    }
  };

  const printStub = (values: MemberReceiptFormValues, receiptNumber?: string) => {
    const html = `<!doctype html><html><head><title>Receipt</title>
      <style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-bottom:1px solid #ddd}</style>
      </head><body>
      <h1>${config.noun}</h1>
      <table>
        <tr><td>Receipt No</td><td>${receiptNumber || `${values.receiptSeries}/${values.receiptNo}`}</td></tr>
        <tr><td>Date</td><td>${values.receiptDate}</td></tr>
        <tr><td>Subscriber</td><td>${values.subscriberName}</td></tr>
        <tr><td>Group / Ticket</td><td>${values.chitGroupName || '—'} / ${values.ticketNumber || '—'}</td></tr>
        <tr><td>Mode</td><td>${values.mode}</td></tr>
        <tr><td>Amount</td><td>${money(num(values.receiptAmount))}</td></tr>
      </table>
      <script>window.onload=()=>window.print()</script>
      </body></html>`;
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) return;
    win.document.write(html);
    win.document.close();
  };

  const handleSubmit = async (
    values: MemberReceiptFormValues,
    helpers: FormikHelpers<MemberReceiptFormValues>
  ) => {
    helpers.setStatus(null);
    setSelfChitsHint(null);
    const shouldPrint = printAfterSave.current;
    printAfterSave.current = false;
    const totals = sumCharges(values);
    const payload = buildReceiptPayload({
      ...values,
      receiptType,
      totalCharges: String(totals),
      collectionAtBranchId: values.collectionAtBranchId || values.branchId,
      subscriptionAmount:
        values.subscriptionAmount ||
        String(Math.max(0, num(values.receiptAmount) - totals + num(values.discount))),
    });
    try {
      if (isEdit && receiptId) {
        await memberReceiptApi.update(receiptId, payload);
        if (shouldPrint) printStub(values);
        navigate(LIST_PATH, { state: { flash: `${config.noun} updated successfully.` } });
        return;
      }
      const created = await memberReceiptApi.create(payload);
      if (shouldPrint) printStub(values, created.receiptNumber);
      notifySuccess(
        isAdvRctAdjMode(values.mode)
          ? 'Advance receipt adjustment saved successfully.'
          : `${config.noun} ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ')
      );
      const next = emptyMemberReceiptForm(receiptType);
      helpers.resetForm({
        values: {
          ...next,
          branchId: values.branchId,
          collectionAtBranchId: values.collectionAtBranchId,
          receiptDate: values.receiptDate,
          collectionAgentId: values.collectionAgentId,
        },
      });
      resetPreview();
      setGroupMembers([]);
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ReceiptText size={18} />}
      title={title}
      subtitle={`Transactions → Members → ${config.noun}s`}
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
          {({ values, errors, touched, setFieldValue, isSubmitting, status, submitForm }) => {
            const showCheque = isChequeMode(values.mode);
            const showAdjustedFrom = allowAdjustedFrom && ADJUSTED_FROM_MODES.has(values.mode);
            const showAdjustedTo = allowAdjustedTo && ADJUSTED_TO_MODES.has(values.mode);
            const isAdvRctAdj = isAdvRctAdjMode(values.mode);
            const chargeTotal = sumCharges(values);
            const netDue = num(values.netDue) || payable;
            const monthSpan =
              values.installmentFrom && values.installmentTo
                ? `${values.installmentFrom} – ${values.installmentTo}`
                : '—';
            const invalid = (name: keyof MemberReceiptFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';

            const recomputeSubscription = (next: MemberReceiptFormValues) =>
              void setFieldValue(
                'subscriptionAmount',
                String(Math.max(0, num(next.receiptAmount) - sumCharges(next) + num(next.discount)))
              );

            const moneyChange = (name: MoneyKey) => (event: ChangeEvent<HTMLInputElement>) => {
              const value = sanitizeMoney(event.target.value);
              void setFieldValue(name, value);
              if (
                name === 'receiptAmount' ||
                name === 'discount' ||
                CHARGE_FIELDS.some(([key]) => key === name)
              ) {
                const next = { ...values, [name]: value };
                void setFieldValue('totalCharges', String(sumCharges(next)));
                recomputeSubscription(next);
              }
            };

            const moneyInput = (name: MoneyKey, label: string, required = false, col = 'col-6 col-md-4 col-lg-3') => (
              <div className={col}>
                <ReqLabel required={required} htmlFor={name}>{label}</ReqLabel>
                <Field
                  id={name}
                  name={name}
                  inputMode="decimal"
                  placeholder="0.00"
                  className={`form-control text-end${invalid(name)}`}
                  onChange={moneyChange(name)}
                />
                <MasterFieldError name={name} />
              </div>
            );

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Receipt Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="collectionAtBranchId">Collection At</ReqLabel>
                          <Field
                            as="select"
                            id="collectionAtBranchId"
                            name="collectionAtBranchId"
                            className={`form-select${invalid('collectionAtBranchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              void setFieldValue('collectionAtBranchId', event.target.value);
                              if (!values.branchId) void setFieldValue('branchId', event.target.value);
                            }}
                          >
                            <option value="">Select branch</option>
                            {branches.map((branch) => (
                              <option key={branch.branchID} value={String(branch.branchID)}>
                                {branch.branchName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="collectionAtBranchId" />
                        </div>
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const branchId = event.target.value;
                              void setFieldValue('branchId', branchId);
                              if (!values.collectionAtBranchId) {
                                void setFieldValue('collectionAtBranchId', branchId);
                              }
                              void setFieldValue('groupId', '');
                              void setFieldValue('groupMemberId', '');
                              void setFieldValue('ticketNumber', '');
                              void setFieldValue('subscriberName', '');
                              setGroupMembers([]);
                              resetPreview();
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
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="mode">Mode</ReqLabel>
                          <Field
                            as="select"
                            id="mode"
                            name="mode"
                            className={`form-select${invalid('mode')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const nextMode = event.target.value;
                              void setFieldValue('mode', nextMode);
                              if (isAdvRctAdjMode(nextMode)) {
                                void setFieldValue('debitToLabel', ADV_DEBIT_LABEL);
                              } else if (nextMode === 'Cash') {
                                void setFieldValue('debitToLabel', 'CASH ON HAND');
                              } else if (values.debitToLabel === ADV_DEBIT_LABEL) {
                                void setFieldValue('debitToLabel', 'CASH ON HAND');
                              }
                              if (!isChequeMode(nextMode)) {
                                void setFieldValue('chequeNumber', '');
                                void setFieldValue('chequeDate', '');
                                void setFieldValue('chequeBank', '');
                                void setFieldValue('chequePlace', '');
                                void setFieldValue('chequeAmount', '');
                              }
                              if (!ADJUSTED_FROM_MODES.has(nextMode)) void setFieldValue('adjustedFrom', '');
                              if (!ADJUSTED_TO_MODES.has(nextMode)) void setFieldValue('adjustedTo', '');
                            }}
                          >
                            {modes.map((mode) => (
                              <option key={mode} value={mode}>
                                {mode}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="mode" />
                        </div>
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="receiptDate">Date Of Receipt</ReqLabel>
                          <Field
                            id="receiptDate"
                            name="receiptDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('receiptDate')}`}
                          />
                          <MasterFieldError name="receiptDate" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="receiptSeries">Receipt Series</ReqLabel>
                          <Field
                            id="receiptSeries"
                            name="receiptSeries"
                            maxLength={10}
                            placeholder="e.g. A"
                            className={`form-control${invalid('receiptSeries')}`}
                          />
                          <MasterFieldError name="receiptSeries" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="receiptNo">Receipt No</ReqLabel>
                          <Field
                            id="receiptNo"
                            name="receiptNo"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="Auto if blank"
                            className={`form-control${invalid('receiptNo')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptNo', event.target.value.replace(/\D/g, ''))
                            }
                          />
                          <MasterFieldError name="receiptNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="trNo">TR No</ReqLabel>
                          <Field
                            id="trNo"
                            name="trNo"
                            maxLength={20}
                            className={`form-control${invalid('trNo')}`}
                          />
                          <MasterFieldError name="trNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel required={Boolean(values.trNo.trim())} htmlFor="trDate">
                            TR Date
                          </ReqLabel>
                          <Field
                            id="trDate"
                            name="trDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('trDate')}`}
                          />
                          <MasterFieldError name="trDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<UserRound size={15} />} title="Subscriber">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="groupId">Group</ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={!values.branchId}
                            className={`form-select${invalid('groupId')}`}
                            onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              void setFieldValue('groupId', groupId);
                              void setFieldValue('groupMemberId', '');
                              void setFieldValue('ticketNumber', '');
                              void setFieldValue('subscriberName', '');
                              resetPreview();
                              if (groupId) {
                                const group = allGroups.find((g) => String(g.groupId) === groupId);
                                void setFieldValue('chitGroupName', group?.groupName || '');
                                try {
                                  const result = await memberReceiptApi.groupMembers(Number(groupId));
                                  setGroupMembers(result.data ?? []);
                                } catch {
                                  setGroupMembers([]);
                                }
                              } else {
                                setGroupMembers([]);
                              }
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
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="groupMemberId">Subscriber</ReqLabel>
                          <Field
                            as="select"
                            id="groupMemberId"
                            name="groupMemberId"
                            disabled={!values.groupId}
                            className={`form-select${invalid('groupMemberId')}`}
                            onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                              const memberId = event.target.value;
                              void setFieldValue('groupMemberId', memberId);
                              const member = groupMembers.find(
                                (item) => String(item.groupMemberId) === memberId
                              );
                              void setFieldValue(
                                'ticketNumber',
                                member ? member.ticketNumber || member.chitNumber || '' : ''
                              );
                              void setFieldValue('subscriberName', member?.subscriberName ?? '');
                              void setFieldValue('subscriberCode', member?.memberCode || '');
                              await applyPreview(memberId, setFieldValue);
                            }}
                          >
                            <option value="">
                              {!values.groupId
                                ? 'Select group first'
                                : groupMembers.length
                                  ? 'Select subscriber'
                                  : 'No subscribers in this group'}
                            </option>
                            {groupMembers.map((member) => (
                              <option key={member.groupMemberId} value={String(member.groupMemberId)}>
                                {member.ticketNumber || member.chitNumber || member.memberCode} —{' '}
                                {member.subscriberName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="groupMemberId" />
                        </div>
                        <div className="col-4 col-md-2">
                          <ReqLabel htmlFor="ticketNumber">Tkt No</ReqLabel>
                          <Field id="ticketNumber" name="ticketNumber" className="form-control" readOnly />
                        </div>
                        <div className="col-8 col-md-5">
                          <ReqLabel htmlFor="collectionAgentId">Collection Agent</ReqLabel>
                          <Field
                            as="select"
                            id="collectionAgentId"
                            name="collectionAgentId"
                            className="form-select"
                          >
                            <option value="">Select agent</option>
                            {agents.map((agent) => (
                              <option key={agent.agentId} value={String(agent.agentId)}>
                                {agent.agentName}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-12 col-md-5">
                          <ReqLabel htmlFor="debitToLabel">Debit To</ReqLabel>
                          <Field
                            id="debitToLabel"
                            name="debitToLabel"
                            maxLength={100}
                            readOnly={isAdvRctAdj}
                            className={`form-control${invalid('debitToLabel')}`}
                          />
                          <MasterFieldError name="debitToLabel" />
                        </div>
                        {showAdjustedFrom ? (
                          <div className="col-12 col-md-6">
                            <ReqLabel required htmlFor="adjustedFrom">Adjusted From</ReqLabel>
                            <Field
                              id="adjustedFrom"
                              name="adjustedFrom"
                              maxLength={60}
                              placeholder={isAdvRctAdj ? 'BranchCode-PersonName (e.g. hyd-pavan)' : 'Branch-Group-Ticket'}
                              className={`form-control${invalid('adjustedFrom')}`}
                            />
                            <MasterFieldError name="adjustedFrom" />
                          </div>
                        ) : null}
                        {showAdjustedTo ? (
                          <div className="col-12 col-md-6">
                            <ReqLabel required htmlFor="adjustedTo">Adjusted To</ReqLabel>
                            <Field
                              id="adjustedTo"
                              name="adjustedTo"
                              maxLength={60}
                              placeholder="Branch-Group-Ticket"
                              className={`form-control${invalid('adjustedTo')}`}
                            />
                            <MasterFieldError name="adjustedTo" />
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<IndianRupee size={15} />}
                      title="Amount & Installments"
                      hint="Subscription is recalculated as Receipt Amount − Charges + Discount."
                    >
                      <div className="row g-2 g-md-3">
                        {moneyInput('receiptAmount', 'Receipt Amount (₹)', true, 'col-12 col-md-4')}
                        {moneyInput('subscriptionAmount', 'Subscription (₹)', false, 'col-6 col-md-4')}
                        {moneyInput('discount', 'Discount (₹)', false, 'col-6 col-md-4')}
                        {moneyInput('incentive', 'Incentive (₹)')}
                        {moneyInput('futureAmount', 'Future (₹)')}
                        <div className="col-6 col-md-4 col-lg-2">
                          <ReqLabel htmlFor="installmentFrom">Inst From</ReqLabel>
                          <Field
                            id="installmentFrom"
                            name="installmentFrom"
                            inputMode="numeric"
                            maxLength={3}
                            className={`form-control${invalid('installmentFrom')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('installmentFrom', event.target.value.replace(/\D/g, ''))
                            }
                          />
                          <MasterFieldError name="installmentFrom" />
                        </div>
                        <div className="col-6 col-md-4 col-lg-2">
                          <ReqLabel htmlFor="installmentTo">Inst To</ReqLabel>
                          <Field
                            id="installmentTo"
                            name="installmentTo"
                            inputMode="numeric"
                            maxLength={3}
                            className={`form-control${invalid('installmentTo')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('installmentTo', event.target.value.replace(/\D/g, ''))
                            }
                          />
                          <MasterFieldError name="installmentTo" />
                        </div>
                        <div className="col-12 col-md-4 col-lg-2">
                          <ReqLabel>Months</ReqLabel>
                          <input className="form-control" value={monthSpan} readOnly aria-label="Months" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Wallet size={15} />}
                      title="Charges"
                      hint={<>Total charges: <strong>₹{money(chargeTotal)}</strong></>}
                    >
                      <div className="row g-2 g-md-3">
                        {CHARGE_FIELDS.map(([name, label]) => (
                          <Fragment key={name}>
                            {moneyInput(name, label, false, 'col-6 col-md-4 col-lg-2')}
                          </Fragment>
                        ))}
                      </div>
                    </MasterSection>

                    {showCheque ? (
                      <MasterSection
                        icon={<Landmark size={15} />}
                        title={values.mode === 'RTGS/NEFT' ? 'RTGS / NEFT Details' : 'Cheque / DD Details'}
                      >
                        <div className="row g-2 g-md-3">
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel required htmlFor="chequeNumber">
                              {values.mode === 'RTGS/NEFT' ? 'UTR / Reference No' : 'Cheque / DD No'}
                            </ReqLabel>
                            <Field
                              id="chequeNumber"
                              name="chequeNumber"
                              maxLength={values.mode === 'RTGS/NEFT' ? 22 : 6}
                              inputMode={values.mode === 'RTGS/NEFT' ? 'text' : 'numeric'}
                              className={`form-control${invalid('chequeNumber')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue(
                                  'chequeNumber',
                                  values.mode === 'RTGS/NEFT'
                                    ? event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                                    : event.target.value.replace(/\D/g, '')
                                )
                              }
                            />
                            <MasterFieldError name="chequeNumber" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel required htmlFor="chequeDate">
                              {values.mode === 'RTGS/NEFT' ? 'Transfer Date' : 'Cheque / DD Date'}
                            </ReqLabel>
                            <Field
                              id="chequeDate"
                              name="chequeDate"
                              type="date"
                              className={`form-control${invalid('chequeDate')}`}
                            />
                            <MasterFieldError name="chequeDate" />
                          </div>
                          {moneyInput('chequeAmount', 'Instrument Amount (₹)', false, 'col-12 col-md-6 col-lg-4')}
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel required htmlFor="chequeBank">Bank</ReqLabel>
                            <Field
                              id="chequeBank"
                              name="chequeBank"
                              maxLength={100}
                              className={`form-control${invalid('chequeBank')}`}
                            />
                            <MasterFieldError name="chequeBank" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel htmlFor="chequePlace">Place</ReqLabel>
                            <Field
                              id="chequePlace"
                              name="chequePlace"
                              maxLength={60}
                              className={`form-control${invalid('chequePlace')}`}
                            />
                            <MasterFieldError name="chequePlace" />
                          </div>
                          {values.mode === 'DD/Cheque' ? (
                            <div className="col-12 col-lg-4 d-flex align-items-end">
                              <div className="mc-choice-group">
                                <label className="mc-choice">
                                  <Field type="checkbox" name="chequeNonLocal" />
                                  <span>Non Local</span>
                                </label>
                                <label className="mc-choice">
                                  <Field type="checkbox" name="sameCheque" />
                                  <span>Same Cheque</span>
                                </label>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </MasterSection>
                    ) : null}

                    <MasterSection icon={<NotebookPen size={15} />} title="Remarks">
                      <Field
                        id="reason"
                        name="reason"
                        as="textarea"
                        rows={2}
                        maxLength={250}
                        placeholder="Reason / remarks (optional)"
                        className={`form-control${invalid('reason')}`}
                      />
                      <MasterFieldError name="reason" />
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <UserRound size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">{values.subscriberName || 'No subscriber selected'}</div>
                          <div className="rc-side-sub">
                            {values.groupMemberId
                              ? `${values.chitGroupName || 'Group'} · Ticket ${values.ticketNumber || '—'}`
                              : 'Pick a group and subscriber to see dues'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-red">
                          <span>Payable</span>
                          <strong>₹{money(payable)}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Paid</span>
                          <strong>₹{money(paid)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Net Due</span>
                          <strong>₹{money(netDue)}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Less At Cr</span>
                          <strong>₹{money(num(values.lessAtCr))}</strong>
                        </div>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Paid up to</dt>
                        <dd>{paidUpTo || '—'}</dd>
                        <dt>Penalty</dt>
                        <dd>₹{money(num(values.penalty))}</dd>
                        <dt>Address</dt>
                        <dd>{address || '—'}</dd>
                      </dl>

                      <div className="rc-side-title">
                        <CalendarRange size={14} /> Installments
                      </div>
                      <div className="cg-table-wrap rc-side-table">
                        <table className="cg-table enr-table">
                          <thead>
                            <tr>
                              <th>No</th>
                              <th>Month</th>
                              <th className="is-num">Amount</th>
                              <th className="is-num">Paid</th>
                              <th className="is-num">Due</th>
                            </tr>
                          </thead>
                          <tbody>
                            {loadingPreview ? (
                              <tr>
                                <td colSpan={5} className="cg-table-state">Loading…</td>
                              </tr>
                            ) : installments.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="cg-table-state">No installments loaded</td>
                              </tr>
                            ) : (
                              installments.map((row) => {
                                const inRange =
                                  values.installmentFrom &&
                                  values.installmentTo &&
                                  row.instNo >= Number(values.installmentFrom) &&
                                  row.instNo <= Number(values.installmentTo);
                                return (
                                  <tr
                                    key={row.instNo}
                                    className={inRange ? 'rc-inst-selected' : undefined}
                                    title={`Auction: ${row.auctionDate || '—'} · Dividend ₹${money(row.dividend)}`}
                                  >
                                    <td>{row.instNo}</td>
                                    <td>{row.monthLabel}</td>
                                    <td className="is-num">{money(row.amount)}</td>
                                    <td className="is-num">{money(row.paid)}</td>
                                    <td className={`is-num${row.due > 0 ? ' text-danger' : ''}`}>
                                      {money(row.due)}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                      {selfChitsHint ? (
                        <div className="alert alert-info py-2 px-3 mt-3 mb-0 small">{selfChitsHint}</div>
                      ) : null}
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Receipt' : 'Save & New'}
                  onCancel={() => navigate(LIST_PATH)}
                  extra={
                    <>
                      {showSelfChits ? (
                        <button
                          type="button"
                          className="sc-btn sc-btn--ghost me-auto"
                          disabled={isSubmitting}
                          onClick={() => {
                            if (!values.groupMemberId) {
                              setSelfChitsHint('Select a subscriber first.');
                              return;
                            }
                            const others = groupMembers
                              .filter((m) => String(m.groupMemberId) !== values.groupMemberId)
                              .slice(0, 8)
                              .map((m) => `${m.ticketNumber || m.chitNumber || '?'} — ${m.subscriberName}`);
                            setSelfChitsHint(
                              others.length
                                ? `Self chits (same group): ${others.join('; ')}`
                                : 'No other tickets found in this group.'
                            );
                          }}
                        >
                          <Users size={15} />
                          Get Self Chits
                        </button>
                      ) : null}
                      {showPrintAction ? (
                        <button
                          type="button"
                          className="sc-btn sc-btn--ghost"
                          disabled={isSubmitting}
                          onClick={() => {
                            printAfterSave.current = true;
                            void submitForm().finally(() => {
                              printAfterSave.current = false;
                            });
                          }}
                        >
                          <Printer size={15} />
                          {isEdit ? 'Update & Print' : 'Save & Print'}
                        </button>
                      ) : null}
                    </>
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
