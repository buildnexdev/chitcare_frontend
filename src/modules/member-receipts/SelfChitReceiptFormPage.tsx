/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit receipt form page for the member receipts.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  Landmark,
  Layers,
  ReceiptText,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { useChitReceiptModal } from '../../components/receipts/ChitReceiptModal';
import { loadReceiptCompany, slipFromForm } from '../../components/receipts/chitReceiptModel';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import { LoadingSpinner, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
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
  num,
  receiptBaseRules,
  sanitizeMoney,
} from './receiptFormUtils';

const LIST_PATH = '/transactions/members/self-chit-receipt-entry-list';
const RECEIPT_TYPE = 'SelfChit' as const;
const CASH_DEBIT_LABEL = 'CASH ON HAND';
const BANK_DEBIT_MODES = new Set(['DD/Cheque', 'RTGS/NEFT']);

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = () => Yup.object(receiptBaseRules(SELF_CHIT_MODES));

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
  if (mode === 'Cash') return accounts.filter(isCashAccount);
  if (BANK_DEBIT_MODES.has(mode)) return accounts.filter(isBankDebitAccount);
  return accounts.filter((account) => !isCashAccount(account));
};

/*
 * This function is used to define the defaultDebitForMode type.
*/
const defaultDebitForMode = (mode: string, accounts: AccountListRecord[]) => {
  if (mode === 'Cash') return { debitToLabel: CASH_DEBIT_LABEL, debitAccountId: '' };
  if (BANK_DEBIT_MODES.has(mode)) {
    const bank = debitAccountsForMode(mode, accounts)[0];
    if (bank) return { debitToLabel: bank.accountName, debitAccountId: String(bank.accountId) };
  }
  return { debitToLabel: '', debitAccountId: '' };
};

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
  const saveMode = useTxnSaveMode();
  const [printFlash, setPrintFlash] = useState<string | null>(null);
  const receiptModal = useChitReceiptModal(() => {
    if (!printFlash) return;
    const flash = printFlash;
    setPrintFlash(null);
    navigate(LIST_PATH, { state: { flash } });
  });

  const schema = useMemo(buildSchema, []);

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(
    emptyMemberReceiptForm(RECEIPT_TYPE)
  );
  const [lines, setLines] = useState<SelfChitTicketLine[]>([]);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [linesHint, setLinesHint] = useState<string | null>(null);
  const [loadingLines, setLoadingLines] = useState(false);

  const loadLookups = useCallback(async () => {
    const [branchResult, groupResult, accountResult] = await Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
      accountApi.list({ page: 1, pageSize: 100, status: 'Active' }),
    ]);
    const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
    const accountRows = accountResult.status === 'fulfilled' ? accountResult.value.data ?? [] : [];
    setBranches(branchRows);
    setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
    setAccounts(accountRows);
    if (!isEdit) {
      setInitialValues((current) => {
        const staleCash = current.mode !== 'Cash' && current.debitToLabel === CASH_DEBIT_LABEL;
        const missingBank =
          BANK_DEBIT_MODES.has(current.mode) &&
          !debitAccountsForMode(current.mode, accountRows).some(
            (account) => account.accountName === current.debitToLabel
          );
        const next = !staleCash && !missingBank ? current : { ...current, ...defaultDebitForMode(current.mode, accountRows) };
        if (branchRows.length === 1) {
          const only = String(branchRows[0].branchID);
          return {
            ...next,
            branchId: next.branchId || only,
            collectionAtBranchId: next.collectionAtBranchId || only,
          };
        }
        return next;
      });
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

  const openReceiptSlip = (values: MemberReceiptFormValues, receiptNumber?: string) => {
    void receiptModal.showAsync(async () => {
      const company = await loadReceiptCompany();
      return slipFromForm(values, company, { receiptNumber });
    });
  };

  const handleSubmit = async (
    values: MemberReceiptFormValues,
    helpers: FormikHelpers<MemberReceiptFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    const shouldPrint = mode === 'print';
    const badLine = lines.findIndex((line) => lineError(line));
    if (badLine >= 0) {
      helpers.setStatus(`Ticket adjustment row ${badLine + 1}: ${lineError(lines[badLine])}.`);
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
        if (shouldPrint) {
          setPrintFlash('Self chit receipt updated successfully.');
          openReceiptSlip(values);
          return;
        }
        navigate(LIST_PATH, { state: { flash: 'Self chit receipt updated successfully.' } });
        return;
      }
      const created = await memberReceiptApi.create(payload);
      if (shouldPrint) {
        const flash = `Self Chit Receipt ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ');
        setPrintFlash(flash);
        openReceiptSlip(values, created.receiptNumber);
        return;
      }
      const flash = `Self Chit Receipt ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ');
      if (mode === 'new') {
        notifySuccess(flash);
        const next = emptyMemberReceiptForm(RECEIPT_TYPE);
        helpers.resetForm({
          values: {
            ...next,
            branchId: values.branchId,
            collectionAtBranchId: values.collectionAtBranchId,
            receiptDate: values.receiptDate,
            debitToLabel: values.mode === 'Cash' ? CASH_DEBIT_LABEL : next.debitToLabel,
          },
        });
        setGroupMembers([]);
        setLines([]);
        setLinesHint(null);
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
          const debitChoices = debitAccountsForMode(values.mode, accounts);
          const debitLabels = [
            ...(values.mode === 'Cash' ? [CASH_DEBIT_LABEL] : []),
            ...debitChoices.map((account) => account.accountName),
          ];
          if (values.debitToLabel && !debitLabels.includes(values.debitToLabel)) {
            debitLabels.push(values.debitToLabel);
          }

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

          const moneyInput = (name: 'receiptAmount' | 'discount') => (
            event: ChangeEvent<HTMLInputElement>
          ) => {
            const value = sanitizeMoney(event.target.value);
            void setFieldValue(name, value);
            const receiptAmount = name === 'receiptAmount' ? value : values.receiptAmount;
            const discount = name === 'discount' ? value : values.discount;
            void setFieldValue(
              'subscriptionAmount',
              String(
                Math.max(
                  0,
                  num(receiptAmount) - num(values.bankCharges) - num(values.penalty) + num(discount)
                )
              )
            );
          };

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ReceiptText size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="memberReceipt" label="Receipt Code" recordId={receiptId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {linesHint ? <div className="cg-entry-alert cg-entry-alert--ok rc-hint">{linesHint}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      Receipts Information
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
                            }}
                          >
                            {SELF_CHIT_MODES.map((mode) => (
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
                          <EntryError name="groupMemberId" />
                        </EntryRow>
                        <EntryRow label="Debit To">
                          <Field
                            as="select"
                            name="debitToLabel"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const label = event.target.value;
                              const account = accounts.find((item) => item.accountName === label);
                              void setFieldValue('debitToLabel', label);
                              void setFieldValue('debitAccountId', account ? String(account.accountId) : '');
                            }}
                          >
                            <option value="">
                              {debitLabels.length ? 'Select debit account' : 'No debit account'}
                            </option>
                            {debitLabels.map((label) => (
                              <option key={label} value={label}>
                                {label}
                              </option>
                            ))}
                          </Field>
                          <EntryError name="debitToLabel" />
                        </EntryRow>
                        <EntryRow label="Receipt Amount" required>
                          <Field
                            name="receiptAmount"
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            className="is-amount"
                            onChange={moneyInput('receiptAmount')}
                          />
                          <EntryError name="receiptAmount" />
                        </EntryRow>
                        <EntryRow label="Discount">
                          <Field
                            name="discount"
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            className="is-amount"
                            onChange={moneyInput('discount')}
                          />
                          <EntryError name="discount" />
                        </EntryRow>
                        <EntryRow label="Subscription">
                          <input
                            type="text"
                            className="is-amount"
                            value={values.subscriptionAmount || '0'}
                            readOnly
                            aria-label="Subscription"
                          />
                        </EntryRow>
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
                        <EntryRow label="TR Date" required={Boolean(values.trNo.trim())}>
                          <DateField name="trDate" />
                          <EntryError name="trDate" />
                        </EntryRow>
                      </div>
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Landmark size={15} aria-hidden="true" />
                      Cheque / DD / RTGS / NEFT Details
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
                    </div>
                  </section>
                </aside>
              </div>

              <section className="rc-self-lines">
                <h3 className="cg-entry-section-head">
                  <Layers size={15} aria-hidden="true" />
                  Self Chit Tickets Adjustment
                </h3>
                <div className="cg-table-wrap">
                  <table className="cg-table cg-table--legacy enr-table">
                    <thead>
                      <tr>
                        <th className="is-center">S.No</th>
                        <th>GroupName</th>
                        <th>Chit No</th>
                        <th className="is-num">OutStanding</th>
                        <th className="is-num">Adj Amt</th>
                        <th className="is-num">BankCharges</th>
                        <th className="is-num">Penalty</th>
                        <th>Adj Months</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingLines ? (
                        <tr>
                          <td colSpan={8} className="cg-table-state">Loading tickets…</td>
                        </tr>
                      ) : lines.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="cg-table-state">No tickets to adjust.</td>
                        </tr>
                      ) : (
                        lines.map((line, index) => {
                          const error = lineError(line);
                          const overAdj =
                            num(line.outstanding) > 0 && num(line.adjAmount) > num(line.outstanding);
                          return (
                            <tr
                              key={`${line.groupMemberId ?? 'x'}-${index}`}
                              className={error ? 'rc-line-error' : undefined}
                              title={error ?? undefined}
                            >
                              <td className="is-center">{index + 1}</td>
                              <td>{line.groupName || '—'}</td>
                              <td>{line.chitNo || '—'}</td>
                              <td className="is-num">{money(line.outstanding)}</td>
                              <td>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Adjustment amount row ${index + 1}`}
                                  className={`is-amount${overAdj ? ' is-invalid' : ''}`}
                                  value={line.adjAmount}
                                  onChange={(event) =>
                                    patchLine(index, {
                                      adjAmount: Math.max(0, num(sanitizeMoney(event.target.value))),
                                    })
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Bank charges row ${index + 1}`}
                                  className="is-amount"
                                  value={line.bankCharges}
                                  onChange={(event) =>
                                    patchLine(index, {
                                      bankCharges: Math.max(0, num(sanitizeMoney(event.target.value))),
                                    })
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Penalty row ${index + 1}`}
                                  className="is-amount"
                                  value={line.penalty}
                                  onChange={(event) =>
                                    patchLine(index, {
                                      penalty: Math.max(0, num(sanitizeMoney(event.target.value))),
                                    })
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  inputMode="numeric"
                                  maxLength={3}
                                  aria-label={`Adjustment months row ${index + 1}`}
                                  value={line.adjMonths ?? ''}
                                  onChange={(event) =>
                                    setLines((prev) =>
                                      prev.map((item, i) =>
                                        i === index
                                          ? {
                                              ...item,
                                              adjMonths: event.target.value.replace(/\D/g, '') || null,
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
                          <th colSpan={3}>Total</th>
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
              </section>

              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update Receipt' : 'Save'}
                listPath={LIST_PATH}
                onPrint={() => openReceiptSlip(values)}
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
