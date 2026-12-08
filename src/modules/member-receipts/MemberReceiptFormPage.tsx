import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Printer, Save, Users, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  ADJUSTED_FROM_MODES,
  ADJUSTED_TO_MODES,
  CHEQUE_MODES,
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
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

type Props = {
  receiptType?: ReceiptType;
};

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const num = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const sumCharges = (values: MemberReceiptFormValues) =>
  num(values.bankCharges) +
  num(values.penalty) +
  num(values.incCharge) +
  num(values.verifCharge) +
  num(values.enrollmentFee) +
  num(values.otherCharges);

export default function MemberReceiptFormPage({ receiptType = 'Member' }: Props) {
  const isDaily = receiptType === 'Daily';
  const isWeekly = receiptType === 'Weekly';
  const isDailyAdj = receiptType === 'DailyAdj';
  const isSimpleReceipt = isDaily || isWeekly;
  const LIST_PATH = isDailyAdj
    ? '/transactions/members/daily-adj-receipt-entry-list'
    : isWeekly
      ? '/transactions/members/weekly-receipt-entry-list'
      : isDaily
        ? '/transactions/members/daily-receipt-entry-list'
        : '/transactions/members/member-receipt-entry-list';

  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const modes = isDailyAdj
    ? [...DAILY_ADJ_MODES]
    : isWeekly
      ? [...WEEKLY_MODES]
      : isDaily
        ? [...DAILY_MODES]
        : [...MEMBER_MODES];
  const showPrintActions = !isSimpleReceipt;
  const showSelfChits = !isSimpleReceipt && !isDailyAdj;
  const queryMode = normalizeAdvRctAdjMode(searchParams.get('mode'));

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        mode: Yup.string().required('Mode is required'),
        receiptDate: Yup.string().required('Receipt date is required'),
        receiptAmount: Yup.string()
          .required('Receipt amount is required')
          .test('gt0', 'Receipt amount must be greater than 0', (value) => num(value || '') > 0),
        groupMemberId: Yup.string().required('Subscriber / Group+Ticket is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(() => {
    const base = emptyMemberReceiptForm(receiptType);
    if (!isEdit && receiptType === 'Member' && queryMode && modes.includes(queryMode as (typeof MEMBER_MODES)[number])) {
      base.mode = queryMode;
      if (ADJUSTED_FROM_MODES.has(queryMode)) {
        base.debitToLabel = 'ADVANCED SUBSCRIPTION COLLECTION';
      }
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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selfChitsHint, setSelfChitsHint] = useState<string | null>(null);

  const title = isDailyAdj
    ? isEdit
      ? 'Edit Daily Adjustment Receipts Entry'
      : 'Daily Adjustment Receipts Entry'
    : isWeekly
      ? isEdit
        ? 'Edit Weekly Receipts Entry'
        : 'Weekly Receipts Entry'
      : isDaily
        ? isEdit
          ? 'Edit Daily Receipts Entry'
          : 'Daily Receipts Entry'
        : isEdit
          ? 'Edit Member Receipts Entry'
          : 'Member Receipts Entry';

  const trailLabel = isDailyAdj
    ? 'Daily Adj Receipts Entry'
    : isWeekly
      ? 'Weekly Receipts Entry'
      : isDaily
        ? 'Daily Receipts Entry'
        : 'Members Receipts Entry';

  useEffect(() => {
    if (isEdit || receiptType !== 'Member' || !queryMode) return;
    setInitialValues((prev) => {
      if (prev.mode === queryMode) return prev;
      return {
        ...prev,
        mode: queryMode,
        debitToLabel: ADJUSTED_FROM_MODES.has(queryMode)
          ? 'ADVANCED SUBSCRIPTION COLLECTION'
          : prev.debitToLabel,
      };
    });
  }, [isEdit, queryMode, receiptType]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult, agentResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        agentApi.list({ page: 1, pageSize: 200 }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
      setAgents(agentResult.data ?? []);
    } catch {
      setBranches([]);
      setAllGroups([]);
      setAgents([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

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
    branchId
      ? allGroups.filter((group) => group.branchId === Number(branchId))
      : allGroups;

  const applyPreview = async (
    groupMemberId: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    if (!groupMemberId) {
      setInstallments([]);
      setAddress('');
      setPayable(0);
      setPaid(0);
      setPaidUpTo(null);
      return;
    }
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
        void setFieldValue(
          'installmentTo',
          String(Math.min(3, preview.installmentHistory.length))
        );
      }
    } catch {
      setInstallments([]);
    }
  };

  const printStub = (values: MemberReceiptFormValues, receiptNumber?: string) => {
    const html = `<!doctype html><html><head><title>Receipt</title>
      <style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-bottom:1px solid #ddd}</style>
      </head><body>
      <h1>${isDaily ? 'Daily' : 'Member'} Receipt</h1>
      <table>
        <tr><td>Receipt No</td><td>${receiptNumber || `${values.receiptSeries}/${values.receiptNo}`}</td></tr>
        <tr><td>Date</td><td>${values.receiptDate}</td></tr>
        <tr><td>Subscriber</td><td>${values.subscriberName}</td></tr>
        <tr><td>Ticket</td><td>${values.ticketNumber}</td></tr>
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

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading receipt…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title={title}
        description={`Transactions → Members → ${trailLabel}`}
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          setSelfChitsHint(null);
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
              setSuccessMessage(
                isDailyAdj
                  ? 'Daily Adjustment Receipts updated successfully.'
                  : isWeekly
                    ? 'Weekly Receipts updated successfully.'
                    : isDaily
                      ? 'Daily Receipts updated successfully.'
                      : 'Member Receipts updated successfully.'
              );
              helpers.setSubmitting(false);
              return;
            }
            await memberReceiptApi.create(payload);
            const isAdvAdj =
              values.mode === 'Adv. Rct. Adj' || values.mode === 'Adv.Rct.Adj';
            setSuccessMessage(
              isDailyAdj
                ? 'Daily Adjustment Receipts Entered successfully.'
                : isWeekly
                  ? 'Member Receipts Entered successfully.'
                  : isDaily
                    ? 'Daily Receipts Entered successfully.'
                    : isAdvAdj
                      ? 'Advance Receipt Adjustment in Receipt entry is inserted successfully'
                      : 'Member Receipts Entered successfully.'
            );
            helpers.resetForm({ values: emptyMemberReceiptForm(receiptType) });
            setInstallments([]);
            setAddress('');
            setPayable(0);
            setPaid(0);
            setPaidUpTo(null);
            setGroupMembers([]);
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
            helpers.setSubmitting(false);
            return null;
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty, submitForm }) => {
          const showCheque = CHEQUE_MODES.has(values.mode);
          const showAdjustedFrom =
            !isSimpleReceipt && !isDailyAdj && ADJUSTED_FROM_MODES.has(values.mode);
          const showAdjustedTo =
            !isSimpleReceipt && ADJUSTED_TO_MODES.has(values.mode);
          const isAdvRctAdj =
            values.mode === 'Adv. Rct. Adj' || values.mode === 'Adv.Rct.Adj';
          const chargeTotal = sumCharges(values);
          const monthSpan =
            values.installmentFrom && values.installmentTo
              ? `${values.installmentFrom}-${values.installmentTo}`
              : installments.length
                ? `1-${Math.min(3, installments.length)}`
                : '—';

          const saveAndNew = async () => {
            const result = await submitForm();
            void result;
          };

          const saveAndPrint = async () => {
            setSuccessMessage(null);
            const totals = sumCharges(values);
            const payload = buildReceiptPayload({
              ...values,
              receiptType,
              totalCharges: String(totals),
              collectionAtBranchId: values.collectionAtBranchId || values.branchId,
            });
            try {
              if (isEdit && receiptId) {
                await memberReceiptApi.update(receiptId, payload);
                setSuccessMessage(
                  isDailyAdj
                    ? 'Daily Adjustment Receipts updated successfully.'
                    : isWeekly
                      ? 'Weekly Receipts updated successfully.'
                      : isDaily
                        ? 'Daily Receipts updated successfully.'
                        : 'Member Receipts updated successfully.'
                );
                printStub(values);
                return;
              }
              const created = await memberReceiptApi.create(payload);
              const isAdvAdj =
                values.mode === 'Adv. Rct. Adj' || values.mode === 'Adv.Rct.Adj';
              setSuccessMessage(
                isDailyAdj
                  ? 'Daily Adjustment Receipts Entered successfully.'
                  : isWeekly
                    ? 'Member Receipts Entered successfully.'
                    : isDaily
                      ? 'Daily Receipts Entered successfully.'
                      : isAdvAdj
                        ? 'Advance Receipt Adjustment in Receipt entry is inserted successfully'
                        : 'Member Receipts Entered successfully.'
              );
              printStub(values, created.receiptNumber);
              resetForm({ values: emptyMemberReceiptForm(receiptType) });
              setInstallments([]);
              setAddress('');
              setGroupMembers([]);
            } catch (err: unknown) {
              // Formik status via alert
              window.alert(getApiMessage(err, 'Unable to save receipt.'));
            }
          };

          return (
            <Form className="member-receipt-form">
              {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
              {successMessage ? (
                <div className="alert alert-success py-2 mb-0">{successMessage}</div>
              ) : null}
              {selfChitsHint ? (
                <div className="alert alert-info py-2 mb-0">{selfChitsHint}</div>
              ) : null}

              <div className="row g-3 align-items-start">
                <div className="col-12 col-xl-7">
                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">
                      {isDailyAdj
                        ? 'Member Receipts'
                        : isWeekly
                          ? 'Weekly Receipts'
                          : isDaily
                            ? 'Daily Receipts'
                            : 'Member Receipts'}
                    </h6>
                    <div className="row g-2">
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Collection At <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="collectionAtBranchId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('collectionAtBranchId', event.target.value);
                            if (!values.branchId) {
                              void setFieldValue('branchId', event.target.value);
                            }
                          }}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Branch <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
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
                            setInstallments([]);
                          }}
                        >
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="branchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Mode <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="mode"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const nextMode = event.target.value;
                            void setFieldValue('mode', nextMode);
                            if (
                              nextMode === 'Adv. Rct. Adj' ||
                              nextMode === 'Adv.Rct.Adj'
                            ) {
                              void setFieldValue(
                                'debitToLabel',
                                'ADVANCED SUBSCRIPTION COLLECTION'
                              );
                            } else if (
                              values.debitToLabel === 'ADVANCED SUBSCRIPTION COLLECTION'
                            ) {
                              void setFieldValue('debitToLabel', 'CASH ON HAND');
                            }
                          }}
                        >
                          {modes.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="mode" component="div" className="text-danger small" />
                      </div>

                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Date Of Receipt <span className="text-danger">*</span>
                        </label>
                        <Field name="receiptDate" type="date" className="form-control" />
                        <ErrorMessage
                          name="receiptDate"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-8 col-lg-5">
                        <label className="form-label">Group</label>
                        <Field
                          as="select"
                          name="groupId"
                          className="form-select"
                          disabled={!values.branchId}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            const groupId = event.target.value;
                            void setFieldValue('groupId', groupId);
                            void setFieldValue('groupMemberId', '');
                            void setFieldValue('ticketNumber', '');
                            void setFieldValue('subscriberName', '');
                            setInstallments([]);
                            if (groupId) {
                              const group = allGroups.find((g) => String(g.groupId) === groupId);
                              void setFieldValue('chitGroupName', group?.groupName || '');
                              const result = await memberReceiptApi.groupMembers(Number(groupId));
                              setGroupMembers(result.data ?? []);
                            } else {
                              setGroupMembers([]);
                            }
                          }}
                        >
                          <option value="">Select group</option>
                          {groupsForBranch(values.branchId).map((group) => (
                            <option key={group.groupId} value={String(group.groupId)}>
                              {group.groupCode} — {group.groupName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-6 col-sm-4 col-lg-3">
                        <label className="form-label">Tkt No.</label>
                        <Field name="ticketNumber" className="form-control" disabled />
                      </div>

                      <div className="col-6 col-sm-4 col-lg-3">
                        <label className="form-label">Receipt Series</label>
                        <Field name="receiptSeries" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-4 col-lg-3">
                        <label className="form-label">Receipt No</label>
                        <Field name="receiptNo" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-6 col-lg-3">
                        <label className="form-label">TR. No.</label>
                        <Field name="trNo" className="form-control" />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-3">
                        <label className="form-label">TR Date</label>
                        <Field name="trDate" type="date" className="form-control" />
                      </div>

                      <div className="col-12">
                        <label className="form-label">
                          Subscriber <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="groupMemberId"
                          className="form-select"
                          disabled={!values.groupId}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            const memberId = event.target.value;
                            void setFieldValue('groupMemberId', memberId);
                            const member = groupMembers.find(
                              (item) => String(item.groupMemberId) === memberId
                            );
                            if (member) {
                              void setFieldValue(
                                'ticketNumber',
                                member.ticketNumber || member.chitNumber || ''
                              );
                              void setFieldValue('subscriberName', member.subscriberName);
                              void setFieldValue('subscriberCode', member.memberCode || '');
                            }
                            await applyPreview(memberId, setFieldValue);
                          }}
                        >
                          <option value="">Select subscriber</option>
                          {groupMembers.map((member) => (
                            <option
                              key={member.groupMemberId}
                              value={String(member.groupMemberId)}
                            >
                              {member.ticketNumber || member.chitNumber || member.memberCode} —{' '}
                              {member.subscriberName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="groupMemberId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label">Collection Agent</label>
                        <Field as="select" name="collectionAgentId" className="form-select">
                          <option value="">Select agent</option>
                          {agents.map((agent) => (
                            <option key={agent.agentId} value={String(agent.agentId)}>
                              {agent.agentName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label">Debit To</label>
                        <Field name="debitToLabel" className="form-control" />
                      </div>

                      {showAdjustedFrom ? (
                        <div className="col-12 col-md-6">
                          <label className="form-label">
                            Adjusted From
                            {isAdvRctAdj ? <span className="text-danger"> *</span> : null}
                          </label>
                          <Field
                            name="adjustedFrom"
                            className="form-control"
                            placeholder={
                              isAdvRctAdj ? 'Branch Code-PersonName' : 'Branch-Group-Ticket'
                            }
                          />
                          {isAdvRctAdj ? (
                            <div className="text-danger small mt-1">
                              Branch Code-PersonName Example : hyd-pavan (Minimum 5 characters)
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                      {showAdjustedTo ? (
                        <div className="col-12 col-md-6">
                          <label className="form-label">Adjusted To</label>
                          <Field
                            name="adjustedTo"
                            className="form-control"
                            placeholder="Branch-Group-Ticket"
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="member-receipt-panel mt-3">
                    <h6 className="member-receipt-panel-title">
                      Receipt Amount, Installments & Charges
                    </h6>
                    <div className="row g-2">
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Receipt Amount <span className="text-danger">*</span>
                        </label>
                        <Field
                          name="receiptAmount"
                          className="form-control"
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const amount = event.target.value;
                            void setFieldValue('receiptAmount', amount);
                            const totals = sumCharges(values);
                            void setFieldValue(
                              'subscriptionAmount',
                              String(Math.max(0, num(amount) - totals + num(values.discount)))
                            );
                          }}
                        />
                        <ErrorMessage
                          name="receiptAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Incentive</label>
                        <Field name="incentive" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Total Charges</label>
                        <input className="form-control" value={chargeTotal} readOnly />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Future</label>
                        <Field name="futureAmount" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Subscription</label>
                        <Field name="subscriptionAmount" className="form-control" />
                      </div>

                      {(
                        [
                          ['bankCharges', 'Bank Charg'],
                          ['penalty', 'Penalty'],
                          ['incCharge', 'Inc Charge'],
                          ['verifCharge', 'Verif Charg'],
                          ['enrollmentFee', 'Enrollment'],
                          ['otherCharges', 'Others'],
                        ] as const
                      ).map(([name, label]) => (
                        <div className="col-6 col-sm-4" key={name}>
                          <label className="form-label">{label}</label>
                          <Field
                            name={name}
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              void setFieldValue(name, event.target.value);
                              const next = { ...values, [name]: event.target.value };
                              const totals = sumCharges(next);
                              void setFieldValue('totalCharges', String(totals));
                              void setFieldValue(
                                'subscriptionAmount',
                                String(
                                  Math.max(0, num(values.receiptAmount) - totals + num(values.discount))
                                )
                              );
                            }}
                          />
                        </div>
                      ))}

                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Discount</label>
                        <Field name="discount" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Inst From</label>
                        <Field name="installmentFrom" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Inst To</label>
                        <Field name="installmentTo" className="form-control" />
                      </div>
                      <div className="col-12 col-sm-6">
                        <label className="form-label">Months</label>
                        <input className="form-control" value={monthSpan} readOnly />
                      </div>
                      <div className="col-12">
                        <label className="form-label">Reasons</label>
                        <Field name="reason" as="textarea" rows={2} className="form-control" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-xl-5">
                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">Subscriber Information</h6>
                    <div className="member-receipt-summary">
                      <div className="label">Address</div>
                      <div className="value">{address || '—'}</div>
                      <div className="label">Payable</div>
                      <div className="value is-danger">{money(payable)}</div>
                      <div className="label">Paid</div>
                      <div className="value">{money(paid)}</div>
                      <div className="label">Paidupto</div>
                      <div className="value">{paidUpTo || '—'}</div>
                    </div>

                    <div className="member-receipt-table-wrap">
                      <table className="table table-sm table-bordered mb-0">
                        <thead className="table-primary">
                          <tr>
                            <th>NO</th>
                            <th>A.DATE</th>
                            <th>MONTH</th>
                            <th className="text-end">DIVIDEND</th>
                            <th className="text-end">AMOUNT</th>
                            <th className="text-end">PAID</th>
                            <th className="text-end">DUE</th>
                          </tr>
                        </thead>
                        <tbody>
                          {installments.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="text-center text-muted">
                                Select subscriber to load installments
                              </td>
                            </tr>
                          ) : (
                            installments.map((row) => (
                              <tr key={row.instNo}>
                                <td>{row.instNo}</td>
                                <td>{row.auctionDate || '—'}</td>
                                <td>{row.monthLabel}</td>
                                <td className="text-end">{money(row.dividend)}</td>
                                <td className="text-end">{money(row.amount)}</td>
                                <td className="text-end">{money(row.paid)}</td>
                                <td className="text-end">{money(row.due)}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="member-receipt-totals">
                      <span>
                        LessAtCr:{' '}
                        <strong className="text-danger">{money(num(values.lessAtCr))}</strong>
                      </span>
                      <span>
                        NetDue:{' '}
                        <strong className="text-danger">{money(num(values.netDue) || payable)}</strong>
                      </span>
                      <span>
                        Penalty: <strong>{money(num(values.penalty))}</strong>
                      </span>
                    </div>
                  </div>

                  {showCheque ? (
                    <div className="member-receipt-panel">
                      <h6 className="member-receipt-panel-title">
                        Cheque / DD / RTGS / NEFT Details
                      </h6>
                      <div className="row g-2">
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Number</label>
                          <Field name="chequeNumber" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Date</label>
                          <Field name="chequeDate" type="date" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Bank</label>
                          <Field name="chequeBank" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Place</label>
                          <Field name="chequePlace" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Amount</label>
                          <Field name="chequeAmount" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6 d-flex align-items-end">
                          <div className="member-receipt-checkboxes w-100">
                            <label className="form-check mb-0">
                              <Field
                                type="checkbox"
                                name="chequeNonLocal"
                                className="form-check-input"
                              />
                              <span className="form-check-label">Non Local</span>
                            </label>
                            <label className="form-check mb-0">
                              <Field
                                type="checkbox"
                                name="sameCheque"
                                className="form-check-input"
                              />
                              <span className="form-check-label">Same Cheque</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="member-receipt-actions">
                <button
                  type="button"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                  onClick={() => void saveAndNew()}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving…' : 'Save & New'}
                </button>
                {showPrintActions ? (
                  <button
                    type="button"
                    className="btn btn-success d-inline-flex align-items-center gap-2 px-4"
                    disabled={isSubmitting}
                    onClick={() => void saveAndPrint()}
                  >
                    <Printer size={15} />
                    Save & Print
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (dirty && !window.confirm('Discard unsaved changes?')) return;
                    resetForm({
                      values: isEdit ? initialValues : emptyMemberReceiptForm(receiptType),
                    });
                    setSuccessMessage(null);
                    if (!isEdit) {
                      setInstallments([]);
                      setAddress('');
                      setGroupMembers([]);
                    }
                  }}
                >
                  <X size={15} />
                  Cancel
                </button>
                <Link
                  to={LIST_PATH}
                  className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4"
                >
                  <List size={15} />
                  Go To List
                </Link>
                {showSelfChits ? (
                  <button
                    type="button"
                    className="btn btn-outline-info d-inline-flex align-items-center gap-2 px-4"
                    onClick={() => {
                      if (!values.subscriberName) {
                        setSelfChitsHint('Select a subscriber first.');
                        return;
                      }
                      const others = groupMembers
                        .filter((m) => String(m.groupMemberId) !== values.groupMemberId)
                        .slice(0, 8)
                        .map(
                          (m) =>
                            `${m.ticketNumber || m.chitNumber || '?'} — ${m.subscriberName}`
                        );
                      setSelfChitsHint(
                        others.length
                          ? `Self chits (same group): ${others.join('; ')}`
                          : 'No other tickets found in this group for Get Self Chits (stub).'
                      );
                    }}
                  >
                    <Users size={15} />
                    Get Self Chits
                  </button>
                ) : null}
                {isEdit ? (
                  <button
                    type="button"
                    className="btn btn-link"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    Back to list
                  </button>
                ) : null}
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
