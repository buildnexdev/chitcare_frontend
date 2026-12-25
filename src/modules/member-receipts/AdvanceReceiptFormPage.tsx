/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the advance receipt form page for the member receipts.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  IndianRupee,
  Landmark,
  ReceiptText,
  Search,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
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
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  ADVANCE_MODES,
  buildReceiptPayload,
  emptyMemberReceiptForm,
  memberReceiptApi,
  recordToForm,
  type MemberReceiptFormValues,
} from '../../services/memberReceiptService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { receiptBaseRules, sanitizeMoney } from './receiptFormUtils';

const LIST_PATH = '/transactions/members/advance-receipt-entry-list';
const RECEIPT_TYPE = 'Advance' as const;
const CASH_DEBIT_LABEL = 'CASH ON HAND';
const BANK_DEBIT_MODES = new Set(['DD/Cheque', 'RTGS/NEFT']);

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = () => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { groupId, groupMemberId, trDate, ...base } = receiptBaseRules(ADVANCE_MODES);
  return Yup.object({
    ...base,
    subscriberName: Yup.string()
      .trim()
      .required('Subscriber is required')
      .min(3, 'Enter at least 3 characters')
      .max(100, 'Max 100 characters'),
    debitToLabel: Yup.string().trim().required('Debit To is required').max(100, 'Max 100 characters'),
  });
};

/*
 * This function is used to define the accountText type.
*/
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

const formatAddress = (detail: Awaited<ReturnType<typeof memberApi.get>>) => {
  const current =
    detail.addresses?.find((item) => item.addressType === 'Current') ?? detail.addresses?.[0];
  return [
    current?.addressLine1,
    current?.addressLine2,
    current?.city,
    current?.district,
    current?.state,
    current?.pincode,
  ]
    .filter(Boolean)
    .join(', ');
};

/*
 * This function is used to define the AdvanceReceiptFormPage type.
*/
export default function AdvanceReceiptFormPage() {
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
  const searchTimer = useRef<number | undefined>(undefined);
  const schema = useMemo(buildSchema, []);

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(
    emptyMemberReceiptForm(RECEIPT_TYPE)
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [memberOptions, setMemberOptions] = useState<MemberListRecord[]>([]);
  const [searching, setSearching] = useState(false);
  const [address, setAddress] = useState('');

  /**
   * @description Load lookups
   */
  const loadLookups = useCallback(async () => {
    const [branchResult, agentResult, accountResult] = await Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      agentApi.list({ page: 1, pageSize: 200 }),
      accountApi.list({ page: 1, pageSize: 100, status: 'Active' }),
    ]);
    const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
    const accountRows = accountResult.status === 'fulfilled' ? accountResult.value.data ?? [] : [];
    setBranches(branchRows);
    setAgents(agentResult.status === 'fulfilled' ? agentResult.value.data ?? [] : []);
    setAccounts(accountRows);
    if (!isEdit) {
      setInitialValues((current) => {
        const staleCash = current.mode !== 'Cash' && current.debitToLabel === CASH_DEBIT_LABEL;
        const missingBank =
          BANK_DEBIT_MODES.has(current.mode) &&
          !debitAccountsForMode(current.mode, accountRows).some(
            (account) => account.accountName === current.debitToLabel
          );
        const next =
          !staleCash && !missingBank ? current : { ...current, ...defaultDebitForMode(current.mode, accountRows) };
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
    return () => window.clearTimeout(searchTimer.current);
  }, [loadLookups]);

  /**
   * @description Load member address
   */
  const loadMemberAddress = async (memberId: number) => {
    try {
      setAddress(formatAddress(await memberApi.get(memberId)));
    } catch {
      setAddress('');
    }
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
        form.receiptType = RECEIPT_TYPE;
        setInitialValues(form);
        if (form.subscriberCode) {
          const result = await memberApi.list({ page: 1, pageSize: 10, search: form.subscriberCode });
          const match = (result.data ?? []).find((member) => member.memberCode === form.subscriberCode);
          if (match && !cancelled) await loadMemberAddress(match.memberId);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load advance receipt.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, receiptId]);

  const searchMembers = (term: string, branchId: string, openAll = false) => {
    window.clearTimeout(searchTimer.current);
    const q = term.trim();
    if (!openAll && q.length < 2) {
      setMemberOptions([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    searchTimer.current = window.setTimeout(async () => {
      try {
        const result = await memberApi.list({
          page: 1,
          pageSize: 10,
          search: q || undefined,
          branchId: branchId ? Number(branchId) : undefined,
        });
        setMemberOptions(result.data ?? []);
      } catch {
        setMemberOptions([]);
      } finally {
        setSearching(false);
      }
    }, openAll ? 0 : 300);
  };

  const applyMember = async (
    member: MemberListRecord,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    setMemberOptions([]);
    void setFieldValue('subscriberName', member.memberName);
    void setFieldValue('subscriberCode', member.memberCode || '');
    await loadMemberAddress(member.memberId);
  };

  /**
   * @description Open receipt slip
   */
  const openReceiptSlip = (values: MemberReceiptFormValues, receiptNumber?: string) => {
    void receiptModal.showAsync(async () => {
      const company = await loadReceiptCompany();
      return slipFromForm(values, company, {
        receiptNumber,
        address,
        collectionAgent: agents.find((agent) => String(agent.agentId) === values.collectionAgentId)?.agentName,
      });
    });
  };

  /**
   * @description Handle submit
   */
  const handleSubmit = async (
    values: MemberReceiptFormValues,
    helpers: FormikHelpers<MemberReceiptFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    const shouldPrint = mode === 'print';
    const payload = buildReceiptPayload({
      ...values,
      receiptType: RECEIPT_TYPE,
      collectionAtBranchId: values.collectionAtBranchId || values.branchId,
      groupId: '',
      groupMemberId: '',
      ticketNumber: '',
    });
    try {
      if (isEdit && receiptId) {
        await memberReceiptApi.update(receiptId, payload);
        if (shouldPrint) {
          setPrintFlash('Advance receipt updated successfully.');
          openReceiptSlip(values);
          return;
        }
        navigate(LIST_PATH, { state: { flash: 'Advance receipt updated successfully.' } });
        return;
      }
      const created = await memberReceiptApi.create(payload);
      if (shouldPrint) {
        const flash = `Advance receipt ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ');
        setPrintFlash(flash);
        openReceiptSlip(values, created.receiptNumber);
        return;
      }
      const flash = `Advance receipt ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ');
      if (mode === 'new') {
        notifySuccess(flash);
        helpers.resetForm({
          values: {
            ...emptyMemberReceiptForm(RECEIPT_TYPE),
            branchId: values.branchId,
            collectionAtBranchId: values.collectionAtBranchId,
            receiptDate: values.receiptDate,
            collectionAgentId: values.collectionAgentId,
            debitToLabel: values.mode === 'Cash' ? CASH_DEBIT_LABEL : values.debitToLabel,
            debitAccountId: values.mode === 'Cash' ? '' : values.debitAccountId,
            mode: values.mode,
          },
        });
        setMemberOptions([]);
        setAddress('');
        return;
      }
      navigate(LIST_PATH, { state: { flash } });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save advance receipt.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  /**
   * @description Title
   */
  const title = isEdit ? 'Edit Advance Receipt' : 'New Advance Receipt';

  /**
   * @description If loading record or load error, return loading spinner or error message
   */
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

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      Advance Receipts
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
                              if (nextMode === 'Cash') {
                                void setFieldValue('chequeNumber', '');
                                void setFieldValue('chequeDate', '');
                                void setFieldValue('chequeBank', '');
                                void setFieldValue('chequePlace', '');
                                void setFieldValue('chequeAmount', '');
                              }
                            }}
                          >
                            {ADVANCE_MODES.map((mode) => (
                              <option key={mode} value={mode}>
                                {mode}
                              </option>
                            ))}
                          </Field>
                          <EntryError name="mode" />
                        </EntryRow>
                        <EntryRow label="Subscriber" required>
                          <span className="rc-lookup">
                            <Field
                              name="subscriberName"
                              type="text"
                              autoComplete="off"
                              maxLength={100}
                              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                const value = event.target.value;
                                setAddress('');
                                void setFieldValue('subscriberName', value);
                                void setFieldValue('subscriberCode', '');
                                searchMembers(value, values.branchId);
                              }}
                              onBlur={() => window.setTimeout(() => setMemberOptions([]), 200)}
                            />
                            <button
                              type="button"
                              className="rc-lookup-btn"
                              title="Look up subscriber"
                              aria-label="Look up subscriber"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => searchMembers(values.subscriberName, values.branchId, true)}
                            >
                              <Search size={13} />
                            </button>
                            {searching || memberOptions.length ? (
                              <div className="rc-lookup-menu" role="listbox">
                                {searching ? (
                                  <div className="rc-lookup-empty">Searching…</div>
                                ) : (
                                  memberOptions.map((member) => (
                                    <button
                                      key={member.memberId}
                                      type="button"
                                      role="option"
                                      aria-selected={false}
                                      className="rc-lookup-item"
                                      onMouseDown={(event) => event.preventDefault()}
                                      onClick={() => void applyMember(member, setFieldValue)}
                                    >
                                      <strong>{member.memberName}</strong>
                                      {member.memberCode ? <span>{member.memberCode}</span> : null}
                                    </button>
                                  ))
                                )}
                              </div>
                            ) : null}
                          </span>
                          <EntryError name="subscriberName" />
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
                        <EntryRow label="TR No">
                          <Field name="trNo" type="text" maxLength={20} />
                          <EntryError name="trNo" />
                        </EntryRow>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <IndianRupee size={15} aria-hidden="true" />
                      Receipt Amount, Charges
                    </h3>
                    <div className="cg-entry-grid">
                      <div className="cg-entry-col">
                        <EntryRow label="Receipt Amount" required>
                          <Field
                            name="receiptAmount"
                            type="text"
                            inputMode="decimal"
                            className="is-amount"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptAmount', sanitizeMoney(event.target.value))
                            }
                          />
                          <EntryError name="receiptAmount" />
                        </EntryRow>
                      </div>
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
                              <td className="is-num">—</td>
                            </tr>
                            <tr>
                              <td>Adjusted Amount</td>
                              <td className="is-num">—</td>
                            </tr>
                            <tr>
                              <td>Balance Amount</td>
                              <td className="is-num">—</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <Landmark size={15} aria-hidden="true" />
                      Cheque / DD Details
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
