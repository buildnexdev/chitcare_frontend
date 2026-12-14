/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit receipt form page for the member receipts.
 */
import { Field, Form, Formik } from 'formik';
import {
  Building2,
  IndianRupee,
  Landmark,
  Layers,
  ReceiptText,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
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
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  SELF_CHIT_MODES,
  buildReceiptPayload,
  emptyMemberReceiptForm,
  memberReceiptApi,
  recordToForm,
  type GroupMemberOption,
  type MemberReceiptFormValues,
  type SelfChitTicketLine,
} from '../../services/memberReceiptService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/member-receipt.css';
import {
  isChequeMode,
  money,
  num,
  receiptBaseRules,
  sanitizeMoney,
  todayIso,
} from './receiptFormUtils';

const LIST_PATH = '/transactions/members/self-chit-receipt-entry-list';
const RECEIPT_TYPE = 'SelfChit' as const;

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = () => Yup.object(receiptBaseRules(SELF_CHIT_MODES));

/*
 * This function is used to define the emptyLine type.
*/
const emptyLine = (): SelfChitTicketLine => ({
  groupId: null,
  groupMemberId: null,
  groupName: null,
  chitNo: null,
  outstanding: 0,
  adjAmount: 0,
  bankCharges: 0,
  penalty: 0,
  adjMonths: null,
});

/*
 * This function is used to define the lineError type.
*/
const lineError = (line: SelfChitTicketLine) => {
  if (num(line.adjAmount) < 0 || num(line.bankCharges) < 0 || num(line.penalty) < 0) {
    return 'Amounts cannot be negative';
  }
  if (num(line.outstanding) > 0 && num(line.adjAmount) > num(line.outstanding)) {
    return 'Adjustment exceeds outstanding';
  }
  if (line.adjMonths && !/^\d{1,3}$/.test(String(line.adjMonths))) {
    return 'Adj months must be a number';
  }
  return null;
};

/*
 * This function is used to define the SelfChitReceiptFormPage type.
*/
export default function SelfChitReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);

  const schema = useMemo(buildSchema, []);

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(
    emptyMemberReceiptForm(RECEIPT_TYPE)
  );
  const [lines, setLines] = useState<SelfChitTicketLine[]>([]);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [linesHint, setLinesHint] = useState<string | null>(null);
  const [loadingLines, setLoadingLines] = useState(false);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
      if (!isEdit && branchResult.data.length === 1) {
        const only = String(branchResult.data[0].branchID);
        setInitialValues((current) => ({
          ...current,
          branchId: current.branchId || only,
          collectionAtBranchId: current.collectionAtBranchId || only,
        }));
      }
    } catch {
      setBranches([]);
      setAllGroups([]);
    }
  }, [isEdit]);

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
        form.receiptType = RECEIPT_TYPE;
        setInitialValues(form);
        setLines(record.selfChitLines ?? []);
        if (form.groupId) {
          const members = await memberReceiptApi.groupMembers(Number(form.groupId));
          if (!cancelled) setGroupMembers(members.data ?? []);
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
  }, [isEdit, receiptId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadSelfChitLines = async (groupMemberId: string) => {
    if (!groupMemberId) {
      setLines([]);
      setLinesHint(null);
      return;
    }
    setLoadingLines(true);
    try {
      const result = await memberReceiptApi.selfChitTickets({
        groupMemberId: Number(groupMemberId),
      });
      const next = (result.data ?? []).map((row) => ({
        ...emptyLine(),
        ...row,
        adjAmount: Number(row.adjAmount || 0),
        bankCharges: Number(row.bankCharges || 0),
        penalty: Number(row.penalty || 0),
        adjMonths: row.adjMonths ?? null,
      }));
      setLines(next);
      setLinesHint(
        next.length
          ? result.selfChitCount
            ? `Loaded ${next.length} ticket(s) from ${result.selfChitCount} self-chit link(s).`
            : `Loaded ${next.length} ticket(s) for this subscriber.`
          : 'No tickets found for adjustment.'
      );
    } catch (err: unknown) {
      setLines([]);
      setLinesHint(getApiMessage(err, 'Unable to load self-chit tickets.'));
    } finally {
      setLoadingLines(false);
    }
  };

  const adjTotal = lines.reduce((sum, line) => sum + num(line.adjAmount), 0);
  const bankChargesTotal = lines.reduce((sum, line) => sum + num(line.bankCharges), 0);
  const penaltyTotal = lines.reduce((sum, line) => sum + num(line.penalty), 0);
  const outstandingTotal = lines.reduce((sum, line) => sum + num(line.outstanding), 0);

  const title = isEdit ? 'Edit Self Chit Receipt' : 'New Self Chit Receipt';

  return (
    <MasterFormShell
      icon={<ReceiptText size={18} />}
      title={title}
      subtitle="Transactions → Members → Self Chit Receipts"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            helpers.setStatus(null);
            const badLine = lines.findIndex((line) => lineError(line));
            if (badLine >= 0) {
              helpers.setStatus(
                `Ticket adjustment row ${badLine + 1}: ${lineError(lines[badLine])}.`
              );
              helpers.setSubmitting(false);
              return;
            }
            const receiptAmount = num(values.receiptAmount);
            if (adjTotal > receiptAmount + 0.001) {
              helpers.setStatus(
                `Total adjustment (₹${money(adjTotal)}) cannot exceed the receipt amount (₹${money(receiptAmount)}).`
              );
              helpers.setSubmitting(false);
              return;
            }
            const charges = bankChargesTotal + penaltyTotal;
            const payload = buildReceiptPayload(
              {
                ...values,
                receiptType: RECEIPT_TYPE,
                collectionAtBranchId: values.collectionAtBranchId || values.branchId,
                receiptAmount: String(receiptAmount),
                bankCharges: String(bankChargesTotal || num(values.bankCharges)),
                penalty: String(penaltyTotal || num(values.penalty)),
                totalCharges: String(charges),
                subscriptionAmount:
                  values.subscriptionAmount ||
                  String(Math.max(0, receiptAmount - charges + num(values.discount))),
              },
              { selfChitLines: lines }
            );
            try {
              if (isEdit && receiptId) {
                await memberReceiptApi.update(receiptId, payload);
                navigate(LIST_PATH, { state: { flash: 'Self chit receipt updated successfully.' } });
                return;
              }
              await memberReceiptApi.create(payload);
              navigate(LIST_PATH, { state: { flash: 'Self chit receipt saved successfully.' } });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, setFieldValue, isSubmitting, status }) => {
            const showCheque = isChequeMode(values.mode);
            const invalid = (name: keyof MemberReceiptFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';

            const applyLines = (nextLines: SelfChitTicketLine[]) => {
              setLines(nextLines);
              const totalAdj = nextLines.reduce((sum, line) => sum + num(line.adjAmount), 0);
              const totalBank = nextLines.reduce((sum, line) => sum + num(line.bankCharges), 0);
              const totalPenalty = nextLines.reduce((sum, line) => sum + num(line.penalty), 0);
              if (totalAdj > 0) {
                void setFieldValue('receiptAmount', String(totalAdj));
                void setFieldValue(
                  'subscriptionAmount',
                  String(Math.max(0, totalAdj - totalBank - totalPenalty + num(values.discount)))
                );
              }
              void setFieldValue('bankCharges', String(totalBank));
              void setFieldValue('penalty', String(totalPenalty));
              void setFieldValue('totalCharges', String(totalBank + totalPenalty));
            };

            const patchLine = (index: number, patch: Partial<SelfChitTicketLine>) =>
              applyLines(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));

            const moneyInput = (name: 'receiptAmount' | 'subscriptionAmount' | 'discount') => (
              event: ChangeEvent<HTMLInputElement>
            ) => {
              const value = sanitizeMoney(event.target.value);
              void setFieldValue(name, value);
              if (name === 'discount') {
                void setFieldValue(
                  'subscriptionAmount',
                  String(
                    Math.max(
                      0,
                      num(values.receiptAmount) -
                        num(values.bankCharges) -
                        num(values.penalty) +
                        num(value)
                    )
                  )
                );
              }
            };

            return (
              <Form noValidate>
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
                          setLines([]);
                          setLinesHint(null);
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
                          const mode = event.target.value;
                          void setFieldValue('mode', mode);
                          if (mode === 'Cash') {
                            void setFieldValue('debitToLabel', 'CASH ON HAND');
                            void setFieldValue('chequeNumber', '');
                            void setFieldValue('chequeDate', '');
                            void setFieldValue('chequeBank', '');
                            void setFieldValue('chequePlace', '');
                          } else if (values.debitToLabel === 'CASH ON HAND') {
                            void setFieldValue('debitToLabel', '');
                          }
                        }}
                      >
                        {SELF_CHIT_MODES.map((mode) => (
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
                    <div className="col-12 col-md-6 col-lg-4">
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
                          setLines([]);
                          setLinesHint(null);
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
                    <div className="col-12 col-md-6 col-lg-4">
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
                          if (member && member.subscriptionAmount > 0) {
                            void setFieldValue('subscriptionAmount', String(member.subscriptionAmount));
                          }
                          await loadSelfChitLines(memberId);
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
                    <div className="col-4 col-md-3 col-lg-1">
                      <ReqLabel htmlFor="ticketNumber">Tkt No</ReqLabel>
                      <Field id="ticketNumber" name="ticketNumber" className="form-control" readOnly />
                    </div>
                    <div className="col-8 col-md-9 col-lg-3">
                      <ReqLabel htmlFor="debitToLabel">Debit To</ReqLabel>
                      <Field
                        id="debitToLabel"
                        name="debitToLabel"
                        maxLength={100}
                        placeholder={showCheque ? 'Bank account' : 'CASH ON HAND'}
                        className={`form-control${invalid('debitToLabel')}`}
                      />
                      <MasterFieldError name="debitToLabel" />
                    </div>
                  </div>
                </MasterSection>

                <MasterSection
                  icon={<IndianRupee size={15} />}
                  title="Amounts"
                  hint="Receipt amount is filled automatically from ticket adjustments; you can edit it."
                >
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-md-4">
                      <ReqLabel required htmlFor="receiptAmount">Receipt Amount (₹)</ReqLabel>
                      <Field
                        id="receiptAmount"
                        name="receiptAmount"
                        inputMode="decimal"
                        placeholder="0.00"
                        className={`form-control text-end${invalid('receiptAmount')}`}
                        onChange={moneyInput('receiptAmount')}
                      />
                      <MasterFieldError name="receiptAmount" />
                    </div>
                    <div className="col-6 col-md-4">
                      <ReqLabel htmlFor="subscriptionAmount">Subscription (₹)</ReqLabel>
                      <Field
                        id="subscriptionAmount"
                        name="subscriptionAmount"
                        inputMode="decimal"
                        placeholder="0.00"
                        className={`form-control text-end${invalid('subscriptionAmount')}`}
                        onChange={moneyInput('subscriptionAmount')}
                      />
                      <MasterFieldError name="subscriptionAmount" />
                    </div>
                    <div className="col-6 col-md-4">
                      <ReqLabel htmlFor="discount">Discount (₹)</ReqLabel>
                      <Field
                        id="discount"
                        name="discount"
                        inputMode="decimal"
                        placeholder="0.00"
                        className={`form-control text-end${invalid('discount')}`}
                        onChange={moneyInput('discount')}
                      />
                      <MasterFieldError name="discount" />
                    </div>
                  </div>
                </MasterSection>

                {showCheque ? (
                  <MasterSection
                    icon={<Landmark size={15} />}
                    title={values.mode === 'RTGS/NEFT' ? 'RTGS / NEFT Details' : 'Cheque / DD Details'}
                  >
                    <div className="row g-2 g-md-3">
                      <div className="col-12 col-md-6 col-lg-3">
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
                      <div className="col-12 col-md-6 col-lg-3">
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
                      <div className="col-12 col-md-6 col-lg-3">
                        <ReqLabel required htmlFor="chequeBank">Bank</ReqLabel>
                        <Field
                          id="chequeBank"
                          name="chequeBank"
                          maxLength={100}
                          className={`form-control${invalid('chequeBank')}`}
                        />
                        <MasterFieldError name="chequeBank" />
                      </div>
                      <div className="col-12 col-md-6 col-lg-3">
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
                        <div className="col-12">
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

                <MasterSection
                  icon={<Layers size={15} />}
                  title="Self Chit Tickets Adjustment"
                  hint={linesHint ?? 'Select a subscriber to load the tickets to adjust.'}
                >
                  <div className="cg-table-wrap rc-lines-wrap">
                    <table className="cg-table enr-table rc-lines-table">
                      <thead>
                        <tr>
                          <th>Group</th>
                          <th>Chit No</th>
                          <th className="is-num">Outstanding</th>
                          <th className="is-num">Adj Amt</th>
                          <th className="is-num">Bank Charges</th>
                          <th className="is-num">Penalty</th>
                          <th>Adj Months</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingLines ? (
                          <tr>
                            <td colSpan={7} className="cg-table-state">Loading tickets…</td>
                          </tr>
                        ) : lines.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="cg-table-state">
                              No tickets to adjust.
                            </td>
                          </tr>
                        ) : (
                          lines.map((line, index) => {
                            const error = lineError(line);
                            const overAdj =
                              num(line.outstanding) > 0 &&
                              num(line.adjAmount) > num(line.outstanding);
                            return (
                              <tr
                                key={`${line.groupMemberId ?? 'x'}-${index}`}
                                className={error ? 'rc-line-error' : undefined}
                                title={error ?? undefined}
                              >
                                <td>{line.groupName || '—'}</td>
                                <td>{line.chitNo || '—'}</td>
                                <td className="is-num">{money(line.outstanding)}</td>
                                <td>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    aria-label={`Adjustment amount row ${index + 1}`}
                                    className={`form-control form-control-sm text-end${overAdj ? ' is-invalid' : ''}`}
                                    value={line.adjAmount}
                                    onChange={(event) =>
                                      patchLine(index, {
                                        adjAmount: Math.max(0, num(event.target.value)),
                                      })
                                    }
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    aria-label={`Bank charges row ${index + 1}`}
                                    className="form-control form-control-sm text-end"
                                    value={line.bankCharges}
                                    onChange={(event) =>
                                      patchLine(index, {
                                        bankCharges: Math.max(0, num(event.target.value)),
                                      })
                                    }
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    aria-label={`Penalty row ${index + 1}`}
                                    className="form-control form-control-sm text-end"
                                    value={line.penalty}
                                    onChange={(event) =>
                                      patchLine(index, {
                                        penalty: Math.max(0, num(event.target.value)),
                                      })
                                    }
                                  />
                                </td>
                                <td>
                                  <input
                                    inputMode="numeric"
                                    maxLength={3}
                                    aria-label={`Adjustment months row ${index + 1}`}
                                    className="form-control form-control-sm"
                                    value={line.adjMonths ?? ''}
                                    onChange={(event) =>
                                      setLines((prev) =>
                                        prev.map((item, i) =>
                                          i === index
                                            ? {
                                                ...item,
                                                adjMonths:
                                                  event.target.value.replace(/\D/g, '') || null,
                                              }
                                            : item
                                        )
                                      )
                                    }
                                  />
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                      {lines.length ? (
                        <tfoot>
                          <tr>
                            <th colSpan={2}>Total</th>
                            <th className="is-num">{money(outstandingTotal)}</th>
                            <th className="is-num">{money(adjTotal)}</th>
                            <th className="is-num">{money(bankChargesTotal)}</th>
                            <th className="is-num">{money(penaltyTotal)}</th>
                            <th />
                          </tr>
                        </tfoot>
                      ) : null}
                    </table>
                  </div>
                </MasterSection>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Receipt' : 'Save Receipt'}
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
