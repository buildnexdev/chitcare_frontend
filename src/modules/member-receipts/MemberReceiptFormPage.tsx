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
  ReceiptText,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { useChitReceiptModal } from '../../components/receipts/ChitReceiptModal';
import { loadReceiptCompany, slipFromForm } from '../../components/receipts/chitReceiptModel';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import { LoadingSpinner, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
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
  type ReceiptPreview,
  type ReceiptType,
} from '../../services/memberReceiptService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  isChequeMode,
  money,
  moneyField,
  num,
  receiptBaseRules,
  sanitizeMoney,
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

const displayDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const ADV_RCT_ADJ = 'Adv. Rct. Adj';
const ADV_DEBIT_LABEL = 'ADVANCED SUBSCRIPTION COLLECTION';
const CASH_DEBIT_LABEL = 'CASH ON HAND';
const BANK_DEBIT_MODES = new Set(['DD/Cheque', 'RTGS/NEFT', 'Transfer']);

/*
 * This function is used to define the isAdvRctAdjMode type.
*/
const isAdvRctAdjMode = (mode: string) => mode === ADV_RCT_ADJ || mode === 'Adv.Rct.Adj';

const accountText = (account: AccountListRecord) =>
  `${account.accountType ?? ''} ${account.accountGroupName ?? ''} ${account.accountName ?? ''}`;

/*
 * This function is used to define the isCashAccount type.
*/
const isCashAccount = (account: AccountListRecord) => /cash/i.test(accountText(account));

/*
 * This function is used to define the isBankDebitAccount type.
*/
const isBankDebitAccount = (account: AccountListRecord) =>
  account.isBankAccount || /bank/i.test(`${account.accountType ?? ''} ${account.accountGroupName ?? ''}`);

/*
 * This function is used to define the debitAccountsForMode type.
*/
const debitAccountsForMode = (mode: string, accounts: AccountListRecord[]) => {
  if (isAdvRctAdjMode(mode)) return [];
  if (mode === 'Cash') return accounts.filter(isCashAccount);
  if (BANK_DEBIT_MODES.has(mode)) return accounts.filter(isBankDebitAccount);
  return accounts.filter((account) => !isCashAccount(account));
};

/*
 * This function is used to define the defaultDebitForMode type.
*/
const defaultDebitForMode = (mode: string, accounts: AccountListRecord[]) => {
  if (isAdvRctAdjMode(mode)) return { debitToLabel: ADV_DEBIT_LABEL, debitAccountId: '' };
  if (mode === 'Cash') return { debitToLabel: CASH_DEBIT_LABEL, debitAccountId: '' };
  if (BANK_DEBIT_MODES.has(mode)) {
    const bank = debitAccountsForMode(mode, accounts)[0];
    if (bank) return { debitToLabel: bank.accountName, debitAccountId: String(bank.accountId) };
  }
  return { debitToLabel: '', debitAccountId: '' };
};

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
  const showSelfChits = !isSimpleReceipt && !isDailyAdj;
  const allowAdjustedFrom = !isSimpleReceipt && !isDailyAdj;
  const allowAdjustedTo = !isSimpleReceipt;
  const classicMember = receiptType === 'Member';
  const classicDaily = receiptType === 'Daily';
  const classicWeekly = receiptType === 'Weekly';
  const classicDailyAdj = receiptType === 'DailyAdj';
  const classicDailyLike = classicDaily || classicWeekly;
  const classicReceipt = classicMember || classicDailyLike || classicDailyAdj;

  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const queryMode = normalizeAdvRctAdjMode(searchParams.get('mode'));
  const saveMode = useTxnSaveMode();
  const [printFlash, setPrintFlash] = useState<string | null>(null);
  const receiptModal = useChitReceiptModal(() => {
    if (!printFlash) return;
    const flash = printFlash;
    setPrintFlash(null);
    navigate(LIST_PATH, { state: { flash } });
  });

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(() => {
    const base = emptyMemberReceiptForm(receiptType);
    if (!isEdit && receiptType === 'Member' && queryMode && modes.includes(queryMode)) {
      base.mode = queryMode;
      const debit = defaultDebitForMode(queryMode, []);
      base.debitToLabel = debit.debitToLabel;
      base.debitAccountId = debit.debitAccountId;
    }
    return base;
  });
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [installments, setInstallments] = useState<InstallmentPreviewRow[]>([]);
  const [address, setAddress] = useState('');
  const [payable, setPayable] = useState(0);
  const [paid, setPaid] = useState(0);
  const [paidUpTo, setPaidUpTo] = useState<string | null>(null);
  const [previewPenalty, setPreviewPenalty] = useState(0);
  const [balance, setBalance] = useState(0);
  const [previewGroupCode, setPreviewGroupCode] = useState('');
  const [previewTicket, setPreviewTicket] = useState('');
  const [selfChitsHint, setSelfChitsHint] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const installmentCount = installments.length;

  const schema = useMemo(
    () =>
      Yup.object({
        ...receiptBaseRules(modes),
        debitToLabel: classicDailyAdj
          ? receiptBaseRules(modes).debitToLabel
          : receiptBaseRules(modes).debitToLabel.required('Debit To is required'),
        receiptAmount: classicDailyAdj
          ? moneyField('Receipt amount')
          : receiptBaseRules(modes).receiptAmount.test(
              'charges',
              'Total charges cannot exceed the receipt amount',
              function (value) {
                return sumCharges(this.parent as MemberReceiptFormValues) <= num(value);
              }
            ),
        subscriptionAmount: classicDailyAdj
          ? moneyField('Subscription')
              .required('Subscription is required')
              .test('gt0', 'Subscription must be greater than 0', (value) => num(value) > 0)
          : receiptBaseRules(modes).subscriptionAmount,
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
            allowAdjustedTo && ADJUSTED_TO_MODES.has(mode) && !classicDailyAdj
              ? field.required('Adjusted To is required for this mode').min(3, 'Minimum 3 characters')
              : field
          ),
        reason: Yup.string().trim().max(250, 'Max 250 characters'),
      }),
    [modes, installmentCount, allowAdjustedFrom, allowAdjustedTo, classicDailyAdj]
  );

  const dailyAdjTarget = (branchId: string, groupId: string, ticket: string) => {
    const branch = branches.find((item) => String(item.branchID) === String(branchId));
    const group = allGroups.find((item) => String(item.groupId) === String(groupId));
    return [branch?.branchCode || branch?.branchName, group?.groupCode, ticket]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
      .join('-');
  };

  const title = `${isEdit ? 'Edit' : 'New'} ${config.noun}`;

  useEffect(() => {
    if (isEdit || receiptType !== 'Member' || !queryMode) return;
    setInitialValues((prev) =>
      prev.mode === queryMode
        ? prev
        : {
            ...prev,
            mode: queryMode,
            ...defaultDebitForMode(queryMode, accounts),
          }
    );
  }, [accounts, isEdit, queryMode, receiptType]);

  const loadLookups = useCallback(async () => {
    const [branchResult, groupResult, agentResult, accountResult] = await Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
      agentApi.list({ page: 1, pageSize: 200 }),
      accountApi.list({ page: 1, pageSize: 100, status: 'Active' }),
    ]);
    const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
    const accountRows = accountResult.status === 'fulfilled' ? accountResult.value.data ?? [] : [];
    setBranches(branchRows);
    setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
    setAgents(agentResult.status === 'fulfilled' ? agentResult.value.data ?? [] : []);
    setAccounts(accountRows);
    if (!isEdit) {
      setInitialValues((current) => {
        const staleCash = current.mode !== 'Cash' && current.debitToLabel === CASH_DEBIT_LABEL;
        const staleAdvance =
          !isAdvRctAdjMode(current.mode) && current.debitToLabel === ADV_DEBIT_LABEL;
        const missingAdvance = isAdvRctAdjMode(current.mode) && current.debitToLabel !== ADV_DEBIT_LABEL;
        const missingBank =
          BANK_DEBIT_MODES.has(current.mode) &&
          !debitAccountsForMode(current.mode, accountRows).some(
            (account) => account.accountName === current.debitToLabel
          );
        if (!staleCash && !staleAdvance && !missingAdvance && !missingBank) return current;
        return { ...current, ...defaultDebitForMode(current.mode, accountRows) };
      });
    }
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
    setPreviewPenalty(0);
    setBalance(0);
    setPreviewGroupCode('');
    setPreviewTicket('');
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
            setPreviewPenalty(preview.penalty ?? 0);
            setBalance(preview.balance ?? 0);
            setPreviewGroupCode(preview.chitGroupCode || '');
            setPreviewTicket(preview.ticketNumber || preview.chitNumber || '');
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
      setPreviewPenalty(preview.penalty ?? 0);
      setBalance(preview.balance ?? 0);
      setPreviewGroupCode(preview.chitGroupCode || '');
      setPreviewTicket(preview.ticketNumber || preview.chitNumber || '');
      void setFieldValue('subscriberName', preview.subscriberName || '');
      void setFieldValue('subscriberCode', preview.subscriberCode || '');
      void setFieldValue('ticketNumber', preview.ticketNumber || preview.chitNumber || '');
      void setFieldValue('chitGroupName', preview.chitGroupName || '');
      void setFieldValue('lessAtCr', String(preview.lessAtCr ?? 0));
      void setFieldValue('netDue', String(preview.netDue ?? 0));
      if (preview.monthlySubscription > 0) {
        void setFieldValue('subscriptionAmount', String(preview.monthlySubscription));
        if (receiptType === 'DailyAdj') {
          void setFieldValue('receiptAmount', String(preview.monthlySubscription));
        }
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

  const previewForSlip = (): ReceiptPreview =>
    ({
      memberAddress: address,
      chitGroupCode: previewGroupCode,
      ticketNumber: previewTicket,
      monthlySubscription: 0,
      netDue: payable,
      paid,
      balance,
      installmentHistory: installments,
    }) as ReceiptPreview;

  const openReceiptSlip = (values: MemberReceiptFormValues, receiptNumber?: string) => {
    void receiptModal.showAsync(async () => {
      const company = await loadReceiptCompany();
      return slipFromForm(values, company, {
        receiptNumber,
        address,
        groupCode: previewGroupCode,
        ticket: previewTicket || values.ticketNumber,
        preview: previewForSlip(),
        collectionAgent: agents.find((agent) => String(agent.agentId) === values.collectionAgentId)?.agentName,
      });
    });
  };

  const handleSubmit = async (
    values: MemberReceiptFormValues,
    helpers: FormikHelpers<MemberReceiptFormValues>
  ) => {
    helpers.setStatus(null);
    setSelfChitsHint(null);
    const mode = saveMode.take();
    const shouldPrint = mode === 'print';
    const totals = sumCharges(values);
    const subscriptionAmount =
      values.subscriptionAmount ||
      String(Math.max(0, num(values.receiptAmount) - totals + num(values.discount)));
    const payload = buildReceiptPayload({
      ...values,
      receiptType,
      totalCharges: String(totals),
      collectionAtBranchId: values.collectionAtBranchId || values.branchId,
      subscriptionAmount,
      receiptAmount: classicDailyAdj ? subscriptionAmount : values.receiptAmount,
      adjustedTo: classicDailyAdj
        ? values.adjustedTo || dailyAdjTarget(values.branchId, values.groupId, values.ticketNumber)
        : values.adjustedTo,
    });
    try {
      if (isEdit && receiptId) {
        await memberReceiptApi.update(receiptId, payload);
        if (shouldPrint) {
          setPrintFlash(`${config.noun} updated successfully.`);
          openReceiptSlip(values);
          return;
        }
        navigate(LIST_PATH, { state: { flash: `${config.noun} updated successfully.` } });
        return;
      }
      const created = await memberReceiptApi.create(payload);
      if (shouldPrint) {
        const flash = isAdvRctAdjMode(values.mode)
          ? 'Advance receipt adjustment saved successfully.'
          : `${config.noun} ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ');
        setPrintFlash(flash);
        openReceiptSlip(values, created.receiptNumber);
        return;
      }
      const flash = isAdvRctAdjMode(values.mode)
        ? 'Advance receipt adjustment saved successfully.'
        : `${config.noun} ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ');
      if (mode === 'new') {
        notifySuccess(flash);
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
        return;
      }
      navigate(LIST_PATH, { state: { flash } });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading receipt…" size="sm" />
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
        {({ values, setFieldValue, isSubmitting, status, submitForm }) => {
          const showCheque = isChequeMode(values.mode);
          const showAdjustedFrom = allowAdjustedFrom && ADJUSTED_FROM_MODES.has(values.mode);
          const showAdjustedTo = allowAdjustedTo && ADJUSTED_TO_MODES.has(values.mode);
          const isAdvRctAdj = isAdvRctAdjMode(values.mode);
          const debitChoices = debitAccountsForMode(values.mode, accounts);
          const debitLabels = [
            ...(values.mode === 'Cash' ? [CASH_DEBIT_LABEL] : []),
            ...(isAdvRctAdj ? [ADV_DEBIT_LABEL] : []),
            ...debitChoices.map((account) => account.accountName),
          ];
          if (values.debitToLabel && !debitLabels.includes(values.debitToLabel)) {
            debitLabels.push(values.debitToLabel);
          }
          const chargeTotal = sumCharges(values);
          const netDue = num(values.netDue) || payable;
          const monthSpan =
            values.installmentFrom && values.installmentTo
              ? `${values.installmentFrom} – ${values.installmentTo}`
              : '—';
          const installmentMonth = (inst: string) => {
            const row = installments.find((item) => item.instNo === Number(inst));
            return row ? `${inst}(${row.monthLabel})` : inst;
          };
          const classicMonthSpan =
            values.installmentFrom && values.installmentTo
              ? `${installmentMonth(values.installmentFrom)}-${installmentMonth(values.installmentTo)}`
              : '—';
          const chequeBalance = values.chequeAmount
            ? Math.max(0, num(values.chequeAmount) - num(values.receiptAmount))
            : balance;

          const recomputeSubscription = (next: MemberReceiptFormValues) =>
            void setFieldValue(
              'subscriptionAmount',
              String(Math.max(0, num(next.receiptAmount) - sumCharges(next) + num(next.discount)))
            );

          const moneyChange = (name: MoneyKey) => (event: ChangeEvent<HTMLInputElement>) => {
            const value = sanitizeMoney(event.target.value);
            void setFieldValue(name, value);
            if (classicDailyAdj && name === 'subscriptionAmount') {
              void setFieldValue('receiptAmount', value);
              return;
            }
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

          const moneyInput = (name: MoneyKey, label: string, required = false) => (
            <EntryRow label={label} required={required}>
              <Field
                name={name}
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                className="is-amount"
                onChange={moneyChange(name)}
              />
              <EntryError name={name} />
            </EntryRow>
          );

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ReceiptText size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity="memberReceipt"
                  label="Receipt Code"
                  recordId={receiptId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {selfChitsHint ? <div className="cg-entry-alert cg-entry-alert--ok rc-hint">{selfChitsHint}</div> : null}

              {classicReceipt ? (
              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      {classicDaily ? 'Daily Receipts' : classicWeekly ? 'Weekly Receipts' : 'Member Receipts'}
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        <EntryRow label="Collection At" required>
                          <Field
                            as="select"
                            name="collectionAtBranchId"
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
                          <EntryError name="collectionAtBranchId" />
                        </EntryRow>
                        <EntryRow label="Branch" required>
                          <Field
                            as="select"
                            name="branchId"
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
                          <EntryError name="branchId" />
                        </EntryRow>
                        {classicDailyAdj ? null : (
                        <EntryRow label="Mode" required>
                          <Field
                            as="select"
                            name="mode"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const nextMode = event.target.value;
                              const debit = defaultDebitForMode(nextMode, accounts);
                              void setFieldValue('mode', nextMode);
                              void setFieldValue('debitToLabel', debit.debitToLabel);
                              void setFieldValue('debitAccountId', debit.debitAccountId);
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
                          <EntryError name="mode" />
                        </EntryRow>
                        )}
                        <EntryRow label="TR No">
                          <Field name="trNo" type="text" maxLength={20} />
                          <EntryError name="trNo" />
                        </EntryRow>
                        <EntryRow label="Subscriber" required>
                          <Field
                            as="select"
                            name="groupMemberId"
                            disabled={!values.groupId}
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
                              if (classicDailyAdj) {
                                void setFieldValue(
                                  'adjustedTo',
                                  dailyAdjTarget(
                                    values.branchId,
                                    values.groupId,
                                    member ? member.ticketNumber || member.chitNumber || '' : ''
                                  )
                                );
                              }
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
                          <EntryError name="groupMemberId" />
                        </EntryRow>
                        <EntryRow label="Collection Agent">
                          <Field as="select" name="collectionAgentId">
                            <option value="">Select agent</option>
                            {agents.map((agent) => (
                              <option key={agent.agentId} value={String(agent.agentId)}>
                                {agent.agentName}
                              </option>
                            ))}
                          </Field>
                        </EntryRow>
                        {classicDailyAdj ? null : (
                        <EntryRow label="Debit To" required>
                          <Field
                            as="select"
                            name="debitToLabel"
                            disabled={isAdvRctAdj}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const label = event.target.value;
                              const account = accounts.find((item) => item.accountName === label);
                              void setFieldValue('debitToLabel', label);
                              void setFieldValue('debitAccountId', account ? String(account.accountId) : '');
                            }}
                          >
                            <option value="">{debitLabels.length ? 'Select debit account' : 'No debit account'}</option>
                            {debitLabels.map((label) => (
                              <option key={label} value={label}>
                                {label}
                              </option>
                            ))}
                          </Field>
                          <EntryError name="debitToLabel" />
                        </EntryRow>
                        )}
                        {showAdjustedFrom ? (
                          <EntryRow label="Adjusted From" required>
                            <Field
                              name="adjustedFrom"
                              type="text"
                              maxLength={60}
                              placeholder={isAdvRctAdj ? 'BranchCode-PersonName (e.g. hyd-pavan)' : 'Branch-Group-Ticket'}
                            />
                            <EntryError name="adjustedFrom" />
                          </EntryRow>
                        ) : null}
                        {showAdjustedTo && !classicDailyAdj ? (
                          <EntryRow label="Adjusted To" required>
                            <Field
                              name="adjustedTo"
                              type="text"
                              maxLength={60}
                              placeholder="Branch-Group-Ticket"
                            />
                            <EntryError name="adjustedTo" />
                          </EntryRow>
                        ) : null}
                      </div>
                      <div className="cg-entry-col">
                        <EntryRow label="Date Of Receipt" required>
                          <DateField name="receiptDate" />
                          <EntryError name="receiptDate" />
                        </EntryRow>
                        <EntryRow label="Group & Tkt No" required>
                          <span className="rc-group-ticket">
                            <Field
                              as="select"
                              name="groupId"
                              disabled={!values.branchId}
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
                                  {group.groupCode}
                                </option>
                              ))}
                            </Field>
                            <Field name="ticketNumber" type="text" readOnly aria-label="Ticket number" />
                          </span>
                          <EntryError name="groupId" />
                        </EntryRow>
                        <EntryRow label="Receipt No">
                          <span className="rc-receipt-pair">
                            <Field name="receiptSeries" type="text" maxLength={10} placeholder="Series" />
                            <Field
                              name="receiptNo"
                              type="text"
                              inputMode="numeric"
                              maxLength={10}
                              placeholder="Auto if blank"
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('receiptNo', event.target.value.replace(/\D/g, ''))
                              }
                            />
                          </span>
                          <EntryError name="receiptSeries" />
                          <EntryError name="receiptNo" />
                        </EntryRow>
                        {classicDailyLike ? null : (
                          <EntryRow label="TR Date" required={Boolean(values.trNo.trim())}>
                            <DateField name="trDate" />
                            <EntryError name="trDate" />
                          </EntryRow>
                        )}
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <IndianRupee size={15} aria-hidden="true" />
                      Receipt Amount, Installments & Charges
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        {classicDailyAdj ? (
                          <>
                            {moneyInput('subscriptionAmount', 'Subscription', true)}
                            <EntryRow label="Installments">
                              <span className="rc-inst-pair">
                                <Field
                                  name="installmentFrom"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={3}
                                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                    void setFieldValue('installmentFrom', event.target.value.replace(/\D/g, ''))
                                  }
                                />
                                <em>TO</em>
                                <Field
                                  name="installmentTo"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={3}
                                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                    void setFieldValue('installmentTo', event.target.value.replace(/\D/g, ''))
                                  }
                                />
                              </span>
                              <EntryError name="installmentFrom" />
                              <EntryError name="installmentTo" />
                            </EntryRow>
                            <EntryRow label="Months">
                              <input type="text" value={classicMonthSpan} readOnly aria-label="Months" />
                            </EntryRow>
                            <EntryRow label="Reasons">
                              <Field name="reason" type="text" maxLength={250} />
                              <EntryError name="reason" />
                            </EntryRow>
                          </>
                        ) : (
                          <>
                        {moneyInput('receiptAmount', 'Receipt Amount', true)}
                        {classicDailyLike ? null : (
                          <>
                            {moneyInput('incentive', 'Incentive')}
                            <EntryRow label="Total Charges">
                              <input type="text" className="is-amount" value={money(chargeTotal)} readOnly aria-label="Total charges" />
                            </EntryRow>
                            {moneyInput('futureAmount', 'Future')}
                            {moneyInput('subscriptionAmount', 'Subscription')}
                            <EntryRow label="Installments">
                              <span className="rc-inst-pair">
                                <Field
                                  name="installmentFrom"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={3}
                                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                    void setFieldValue('installmentFrom', event.target.value.replace(/\D/g, ''))
                                  }
                                />
                                <em>TO</em>
                                <Field
                                  name="installmentTo"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={3}
                                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                    void setFieldValue('installmentTo', event.target.value.replace(/\D/g, ''))
                                  }
                                />
                              </span>
                              <EntryError name="installmentFrom" />
                              <EntryError name="installmentTo" />
                            </EntryRow>
                            <EntryRow label="Months">
                              <input type="text" value={classicMonthSpan} readOnly aria-label="Months" />
                            </EntryRow>
                            <EntryRow label="Reasons">
                              <Field name="reason" type="text" maxLength={250} />
                              <EntryError name="reason" />
                            </EntryRow>
                          </>
                        )}
                          </>
                        )}
                      </div>
                      {classicDailyLike || classicDailyAdj ? null : (
                        <div className="cg-entry-col">
                          {moneyInput('bankCharges', 'Bank Charge')}
                          {moneyInput('penalty', 'Penalty')}
                          {moneyInput('incCharge', 'Inc Charge')}
                          {moneyInput('verifCharge', 'Verif. Charge')}
                          {moneyInput('enrollmentFee', 'Enrollment')}
                          {moneyInput('otherCharges', 'Others')}
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Subscriber Information
                    </h3>
                    <div className="rc-side-card">
                      {classicDailyLike ? (
                        <>
                          <div className="rc-daily-address">
                            <span>Address</span>
                            <strong>{address || '—'}</strong>
                          </div>
                          <div className="cg-table-wrap rc-daily-summary">
                            <table className="cg-table cg-table--legacy">
                              <thead>
                                <tr>
                                  <th>Subscriber</th>
                                  <th className="is-num">{values.subscriberName || '—'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td>Total Collected Amount</td>
                                  <td className="is-num">{money(paid)}</td>
                                </tr>
                                <tr>
                                  <td>Adjusted Amount</td>
                                  <td className="is-num">—</td>
                                </tr>
                                <tr>
                                  <td>Balance Amount</td>
                                  <td className="is-num">{money(balance)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </>
                      ) : (
                        <div className="rc-info-grid">
                          <span>Address</span>
                          <strong>{address || '—'}</strong>
                          <span>Payable</span>
                          <strong>{money(payable)}</strong>
                          <span>Paid</span>
                          <strong>{money(paid)}</strong>
                          <span>Paidupto</span>
                          <strong>{paidUpTo || '—'}</strong>
                          <span>L.P.Date</span>
                          <strong>—</strong>
                        </div>
                      )}

                      {classicDailyLike ? (
                        <h3 className="cg-entry-section-head rc-daily-inst-head">Installment Details</h3>
                      ) : null}
                      <div className="cg-table-wrap rc-side-table">
                        <table className="cg-table cg-table--legacy enr-table">
                          <thead>
                            <tr>
                              {classicDailyLike ? (
                                <>
                                  <th className="is-center">S.No</th>
                                  <th>Group</th>
                                  <th>Chit No</th>
                                  <th>A.Date</th>
                                  <th>Inst No</th>
                                  <th className="is-num">Inst Amount</th>
                                </>
                              ) : (
                                <>
                                  <th className="is-center">S.No</th>
                                  <th>No</th>
                                  <th>A.Date</th>
                                  <th>Month</th>
                                  <th className="is-num">Dividend</th>
                                  <th className="is-num">Amount</th>
                                  <th className="is-num">Paid</th>
                                  <th className="is-num">Due</th>
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {loadingPreview ? (
                              <tr>
                                <td colSpan={classicDailyLike ? 6 : 8} className="cg-table-state">Loading…</td>
                              </tr>
                            ) : installments.length === 0 ? (
                              <tr>
                                <td colSpan={classicDailyLike ? 6 : 8} className="cg-table-state">No installments loaded</td>
                              </tr>
                            ) : (
                              installments.map((row, index) => {
                                const inRange =
                                  values.installmentFrom &&
                                  values.installmentTo &&
                                  row.instNo >= Number(values.installmentFrom) &&
                                  row.instNo <= Number(values.installmentTo);
                                return (
                                  <tr key={row.instNo} className={inRange ? 'rc-inst-selected' : undefined}>
                                    <td className="is-center">{index + 1}</td>
                                    {classicDailyLike ? (
                                      <>
                                        <td>{previewGroupCode || values.chitGroupName || '—'}</td>
                                        <td>{previewTicket || values.ticketNumber || '—'}</td>
                                        <td>{displayDate(row.auctionDate)}</td>
                                        <td>{row.instNo}</td>
                                        <td className="is-num">{money(row.amount)}</td>
                                      </>
                                    ) : (
                                      <>
                                        <td>{row.instNo}</td>
                                        <td>{displayDate(row.auctionDate)}</td>
                                        <td>{row.monthLabel}</td>
                                        <td className="is-num">{money(row.dividend)}</td>
                                        <td className="is-num">{money(row.amount)}</td>
                                        <td className="is-num">{money(row.paid)}</td>
                                        <td className={`is-num${row.due > 0 ? ' text-danger' : ''}`}>
                                          {money(row.due)}
                                        </td>
                                      </>
                                    )}
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {classicDailyLike ? (
                        <div className="rc-daily-netdue">
                          <span>NetDue</span>
                          <strong>{money(netDue)}</strong>
                        </div>
                      ) : (
                        <>
                      <div className="rc-info-grid">
                        <span>LessAtCr</span>
                        <strong>{money(num(values.lessAtCr))}</strong>
                        <span>NetDue</span>
                        <strong>{money(netDue)}</strong>
                        <span>Penalty</span>
                        <strong>{money(previewPenalty)}</strong>
                        <span>D.F.D</span>
                        <strong>—</strong>
                      </div>

                      <div className="cg-table-wrap rc-charge-table">
                        <table className="cg-table cg-table--legacy">
                          <thead>
                            <tr>
                              <th className="is-num">Bank</th>
                              <th className="is-num">Penalty</th>
                              <th className="is-num">INC</th>
                              <th className="is-num">Verif</th>
                              <th className="is-num">EnrollFee</th>
                              <th className="is-num">Others</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="is-num">{money(num(values.bankCharges))}</td>
                              <td className="is-num">{money(num(values.penalty))}</td>
                              <td className="is-num">{money(num(values.incCharge))}</td>
                              <td className="is-num">{money(num(values.verifCharge))}</td>
                              <td className="is-num">{money(num(values.enrollmentFee))}</td>
                              <td className="is-num">{money(num(values.otherCharges))}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                        </>
                      )}
                      {classicDailyAdj ? (
                        <div className="rc-daily-adj-summary">
                          <div className="rc-daily-address">
                            <span>Address</span>
                            <strong>{address || '—'}</strong>
                          </div>
                          <div className="cg-table-wrap rc-daily-summary">
                            <table className="cg-table cg-table--legacy">
                              <thead>
                                <tr>
                                  <th>Subscriber</th>
                                  <th className="is-num">{values.subscriberName || '—'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td>Total Collected Amount</td>
                                  <td className="is-num">{money(paid)}</td>
                                </tr>
                                <tr>
                                  <td>Adjusted Amount</td>
                                  <td className="is-num">—</td>
                                </tr>
                                <tr>
                                  <td>Balance Amount</td>
                                  <td className="is-num">{money(balance)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </section>

                  {classicDailyAdj ? null : (
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Landmark size={15} aria-hidden="true" />
                      {classicDailyLike ? 'Cheque / DD Details' : 'Cheque / DD / RTGS / NEFT Details'}
                    </h3>
                    <div className="cg-entry-col rc-cheque-col">
                      <EntryRow label="Number">
                        <span className="rc-cheque-pair">
                          <Field
                            name="chequeNumber"
                            type="text"
                            maxLength={values.mode === 'RTGS/NEFT' ? 22 : 6}
                            inputMode={values.mode === 'RTGS/NEFT' ? 'text' : 'numeric'}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue(
                                'chequeNumber',
                                values.mode === 'RTGS/NEFT'
                                  ? event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                                  : event.target.value.replace(/\D/g, '')
                              )
                            }
                          />
                          <DateField name="chequeDate" />
                        </span>
                        <EntryError name="chequeNumber" />
                        <EntryError name="chequeDate" />
                      </EntryRow>
                      <EntryRow label="Bank">
                        <span className="rc-cheque-pair">
                          <Field name="chequeBank" type="text" maxLength={100} />
                          {classicDailyLike ? null : (
                            <select
                              aria-label="Cheque type"
                              value={values.chequeNonLocal ? 'Non Local' : 'Local'}
                              onChange={(event) =>
                                void setFieldValue('chequeNonLocal', event.target.value === 'Non Local')
                              }
                            >
                              <option value="Local">Local</option>
                              <option value="Non Local">Non Local</option>
                            </select>
                          )}
                          <label className="cg-entry-check">
                            <Field type="checkbox" name="chequeNonLocal" />
                            <span className="cg-entry-switch" aria-hidden="true" />
                            <span className="cg-entry-check-text">Non Local</span>
                          </label>
                        </span>
                        <EntryError name="chequeBank" />
                      </EntryRow>
                      <EntryRow label="Place">
                        <span className="rc-cheque-pair">
                          <Field name="chequePlace" type="text" maxLength={60} />
                          <label className="cg-entry-check">
                            <Field type="checkbox" name="sameCheque" />
                            <span className="cg-entry-switch" aria-hidden="true" />
                            <span className="cg-entry-check-text">Same Cheque</span>
                          </label>
                        </span>
                        <EntryError name="chequePlace" />
                      </EntryRow>
                      {classicDailyLike ? null : (
                        <EntryRow label="Amount">
                          <span className="rc-cheque-pair">
                            <Field
                              name="chequeAmount"
                              type="text"
                              inputMode="decimal"
                              placeholder="0.00"
                              className="is-amount"
                              onChange={moneyChange('chequeAmount')}
                            />
                            <span className="rc-balance-field">
                              <em>Balance</em>
                              <input type="text" className="is-amount" value={money(chequeBalance)} readOnly aria-label="Balance" />
                            </span>
                          </span>
                          <EntryError name="chequeAmount" />
                        </EntryRow>
                      )}
                    </div>
                  </section>
                  )}
                </aside>
              </div>
              ) : (
              <div className="rc-entry-layout">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      Receipt Details
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        <EntryRow label="Collection At" required>
                          <Field
                            as="select"
                            name="collectionAtBranchId"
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
                          <EntryError name="collectionAtBranchId" />
                        </EntryRow>
                        <EntryRow label="Branch" required>
                          <Field
                            as="select"
                            name="branchId"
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
                          <EntryError name="branchId" />
                        </EntryRow>
                        <EntryRow label="Mode" required>
                          <Field
                            as="select"
                            name="mode"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const nextMode = event.target.value;
                              const debit = defaultDebitForMode(nextMode, accounts);
                              void setFieldValue('mode', nextMode);
                              void setFieldValue('debitToLabel', debit.debitToLabel);
                              void setFieldValue('debitAccountId', debit.debitAccountId);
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
                          <EntryError name="mode" />
                        </EntryRow>
                        <EntryRow label="TR No">
                          <Field name="trNo" type="text" maxLength={20} />
                          <EntryError name="trNo" />
                        </EntryRow>
                        <EntryRow label="TR Date" required={Boolean(values.trNo.trim())}>
                          <DateField name="trDate" />
                          <EntryError name="trDate" />
                        </EntryRow>
                      </div>
                      <div className="cg-entry-col">
                        <EntryRow label="Date Of Receipt" required>
                          <DateField name="receiptDate" />
                          <EntryError name="receiptDate" />
                        </EntryRow>
                        <EntryRow label="Receipt No">
                          <span className="rc-receipt-pair">
                            <Field name="receiptSeries" type="text" maxLength={10} placeholder="Series" />
                            <Field
                              name="receiptNo"
                              type="text"
                              inputMode="numeric"
                              maxLength={10}
                              placeholder="Auto if blank"
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('receiptNo', event.target.value.replace(/\D/g, ''))
                              }
                            />
                          </span>
                          <EntryError name="receiptSeries" />
                          <EntryError name="receiptNo" />
                        </EntryRow>
                        <EntryRow label="Group" required>
                          <Field
                            as="select"
                            name="groupId"
                            disabled={!values.branchId}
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
                          <EntryError name="groupId" />
                        </EntryRow>
                        <EntryRow label="Subscriber" required>
                          <Field
                            as="select"
                            name="groupMemberId"
                            disabled={!values.groupId}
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
                          <EntryError name="groupMemberId" />
                        </EntryRow>
                        <EntryRow label="Tkt No">
                          <Field name="ticketNumber" type="text" readOnly />
                        </EntryRow>
                        <EntryRow label="Collection Agent">
                          <Field as="select" name="collectionAgentId">
                            <option value="">Select agent</option>
                            {agents.map((agent) => (
                              <option key={agent.agentId} value={String(agent.agentId)}>
                                {agent.agentName}
                              </option>
                            ))}
                          </Field>
                        </EntryRow>
                        <EntryRow label="Debit To" required>
                          <Field
                            as="select"
                            name="debitToLabel"
                            disabled={isAdvRctAdj}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const label = event.target.value;
                              const account = accounts.find((item) => item.accountName === label);
                              void setFieldValue('debitToLabel', label);
                              void setFieldValue('debitAccountId', account ? String(account.accountId) : '');
                            }}
                          >
                            <option value="">{debitLabels.length ? 'Select debit account' : 'No debit account'}</option>
                            {debitLabels.map((label) => (
                              <option key={label} value={label}>
                                {label}
                              </option>
                            ))}
                          </Field>
                          <EntryError name="debitToLabel" />
                        </EntryRow>
                        {showAdjustedFrom ? (
                          <EntryRow label="Adjusted From" required>
                            <Field
                              name="adjustedFrom"
                              type="text"
                              maxLength={60}
                              placeholder={isAdvRctAdj ? 'BranchCode-PersonName (e.g. hyd-pavan)' : 'Branch-Group-Ticket'}
                            />
                            <EntryError name="adjustedFrom" />
                          </EntryRow>
                        ) : null}
                        {showAdjustedTo ? (
                          <EntryRow label="Adjusted To" required>
                            <Field
                              name="adjustedTo"
                              type="text"
                              maxLength={60}
                              placeholder="Branch-Group-Ticket"
                            />
                            <EntryError name="adjustedTo" />
                          </EntryRow>
                        ) : null}
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <IndianRupee size={15} aria-hidden="true" />
                      Amount & Installments
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        {moneyInput('receiptAmount', 'Receipt Amount', true)}
                        {moneyInput('subscriptionAmount', 'Subscription')}
                        {moneyInput('discount', 'Discount')}
                        {moneyInput('incentive', 'Incentive')}
                        {moneyInput('futureAmount', 'Future')}
                      </div>
                      <div className="cg-entry-col">
                        <EntryRow label="Inst From">
                          <span className="rc-inst-pair">
                            <Field
                              name="installmentFrom"
                              type="text"
                              inputMode="numeric"
                              maxLength={3}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('installmentFrom', event.target.value.replace(/\D/g, ''))
                              }
                            />
                            <em>TO</em>
                            <Field
                              name="installmentTo"
                              type="text"
                              inputMode="numeric"
                              maxLength={3}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('installmentTo', event.target.value.replace(/\D/g, ''))
                              }
                            />
                          </span>
                          <EntryError name="installmentFrom" />
                          <EntryError name="installmentTo" />
                        </EntryRow>
                        <EntryRow label="Months">
                          <input type="text" value={monthSpan} readOnly aria-label="Months" />
                        </EntryRow>
                        <EntryRow label="Total Charges">
                          <input type="text" className="is-amount" value={money(chargeTotal)} readOnly aria-label="Total charges" />
                        </EntryRow>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Charges
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        {CHARGE_FIELDS.slice(0, 3).map(([name, label]) => (
                          <span key={name}>{moneyInput(name, label)}</span>
                        ))}
                      </div>
                      <div className="cg-entry-col">
                        {CHARGE_FIELDS.slice(3).map(([name, label]) => (
                          <span key={name}>{moneyInput(name, label)}</span>
                        ))}
                      </div>
                    </div>
                  </section>

                  {showCheque ? (
                    <section>
                      <h3 className="cg-entry-section-head">
                        <Landmark size={15} aria-hidden="true" />
                        {values.mode === 'RTGS/NEFT' ? 'RTGS / NEFT Details' : 'Cheque / DD Details'}
                      </h3>
                      <div className="cg-entry-grid">
                        <div className="cg-entry-col">
                          <EntryRow
                            label={values.mode === 'RTGS/NEFT' ? 'UTR / Ref No' : 'Cheque / DD No'}
                            required
                          >
                            <Field
                              name="chequeNumber"
                              type="text"
                              maxLength={values.mode === 'RTGS/NEFT' ? 22 : 6}
                              inputMode={values.mode === 'RTGS/NEFT' ? 'text' : 'numeric'}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue(
                                  'chequeNumber',
                                  values.mode === 'RTGS/NEFT'
                                    ? event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                                    : event.target.value.replace(/\D/g, '')
                                )
                              }
                            />
                            <EntryError name="chequeNumber" />
                          </EntryRow>
                          <EntryRow
                            label={values.mode === 'RTGS/NEFT' ? 'Transfer Date' : 'Cheque Date'}
                            required
                          >
                            <DateField name="chequeDate" />
                            <EntryError name="chequeDate" />
                          </EntryRow>
                          {moneyInput('chequeAmount', 'Instrument Amount')}
                        </div>
                        <div className="cg-entry-col">
                          <EntryRow label="Bank" required>
                            <Field name="chequeBank" type="text" maxLength={100} />
                            <EntryError name="chequeBank" />
                          </EntryRow>
                          <EntryRow label="Place">
                            <Field name="chequePlace" type="text" maxLength={60} />
                            <EntryError name="chequePlace" />
                          </EntryRow>
                          {values.mode === 'DD/Cheque' ? (
                            <EntryRow label="Cheque Type">
                              <div className="cg-entry-checks">
                                <label className="cg-entry-check">
                                  <Field type="checkbox" name="chequeNonLocal" />
                                  <span className="cg-entry-switch" aria-hidden="true" />
                                  <span className="cg-entry-check-text">Non Local</span>
                                </label>
                                <label className="cg-entry-check">
                                  <Field type="checkbox" name="sameCheque" />
                                  <span className="cg-entry-switch" aria-hidden="true" />
                                  <span className="cg-entry-check-text">Same Cheque</span>
                                </label>
                              </div>
                            </EntryRow>
                          ) : null}
                        </div>
                      </div>
                    </section>
                  ) : null}

                  <section>
                    <h3 className="cg-entry-section-head">
                      <NotebookPen size={15} aria-hidden="true" />
                      Remarks
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        <EntryRow label="Reason">
                          <Field
                            name="reason"
                            as="textarea"
                            rows={2}
                            maxLength={250}
                            placeholder="Reason / remarks (optional)"
                          />
                          <EntryError name="reason" />
                        </EntryRow>
                      </div>
                    </div>
                  </section>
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
                      <dt>Address</dt>
                      <dd>{address || '—'}</dd>
                      <dt>Paid up to</dt>
                      <dd>{paidUpTo || '—'}</dd>
                      <dt>Penalty</dt>
                      <dd>₹{money(num(values.penalty))}</dd>
                    </dl>

                    <div className="rc-side-title">
                      <CalendarRange size={14} /> Installments
                    </div>
                    <div className="cg-table-wrap rc-side-table">
                      <table className="cg-table cg-table--legacy enr-table">
                        <thead>
                          <tr>
                            <th className="is-center">S.No</th>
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
                              <td colSpan={6} className="cg-table-state">Loading…</td>
                            </tr>
                          ) : installments.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="cg-table-state">No installments loaded</td>
                            </tr>
                          ) : (
                            installments.map((row, index) => {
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
                                  <td className="is-center">{index + 1}</td>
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
                  </div>
                </aside>
              </div>

              )}
              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update Receipt' : 'Save'}
                listPath={LIST_PATH}
                onPrint={() => openReceiptSlip(values)}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
                trailing={
                  showSelfChits ? (
                    <button
                      type="button"
                      className="cg-entry-self"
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
                  ) : null
                }
              />
            </Form>
          );
        }}
      </Formik>
      {receiptModal.modal}
    </div>
  );
}
