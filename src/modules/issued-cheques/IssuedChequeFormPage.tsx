/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the issued cheque form page for the issued cheques.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Banknote, NotebookPen, ShieldCheck, UserRound } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  ISSUED_CHEQUE_STATUSES,
  buildIssuedChequePayload,
  emptyIssuedChequeForm,
  issuedChequeApi,
  recordToIssuedChequeForm,
  type IssuedChequeFormValues,
} from '../../services/issuedChequeService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/issued-cheques-list';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  bankAccountId: Yup.string().required('Bank A/C is required'),
  chequeNumber: Yup.string()
    .trim()
    .required('Cheque number is required')
    .max(20, 'Max 20 characters')
    .matches(/^[A-Za-z0-9/-]+$/, 'Only letters, digits, / and -'),
  chequeDate: Yup.string()
    .required('Cheque date is required')
    .test('post-dated', 'A post dated cheque must have a future cheque date', function (value) {
      return this.parent.chequeStatus !== 'Post dated' || !value || value > todayIso();
    }),
  amount: Yup.string()
    .trim()
    .required('Amount is required')
    .matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount (max 2 decimals)')
    .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0),
  subscriberName: Yup.string()
    .trim()
    .required('Payee is required')
    .max(100, 'Max 100 characters'),
  bankName: Yup.string().trim().max(100, 'Max 100 characters'),
  placeName: Yup.string().trim().max(60, 'Max 60 characters'),
  ticketNumber: Yup.string().trim().max(20, 'Max 20 characters'),
  chequeStatus: Yup.string()
    .required('Status is required')
    .oneOf([...ISSUED_CHEQUE_STATUSES], 'Select a valid status'),
  statusDate: Yup.string()
    .required('Status date is required')
    .test('not-future', 'Status date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  remarks: Yup.string().max(250, 'Max 250 characters'),
});

/*
 * This function is used to define the IssuedChequeFormPage type.
*/
export default function IssuedChequeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const chequeId = id ? Number(id) : null;
  const isEdit = chequeId !== null && !Number.isNaN(chequeId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<IssuedChequeFormValues>(
    emptyIssuedChequeForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const bankAccounts = useMemo(
    () => accounts.filter((account) => account.isBankAccount || /bank/i.test(account.accountName)),
    [accounts]
  );

  const loadTickets = useCallback(async (groupId: string) => {
    if (!groupId) {
      setTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const result = await memberReceiptApi.groupMembers(Number(groupId));
      setTickets(result.data ?? []);
    } catch {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
    ]).then(([branchResult, accountResult, groupResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAccounts(accountResult.status === 'fulfilled' ? accountResult.value.data : []);
      setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
      if (!isEdit && branchRows.length === 1) {
        const only = String(branchRows[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
      }
    });
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || chequeId === null) return;
    let cancelled = false;
    void (async () => {
      try {
        const record = await issuedChequeApi.get(chequeId);
        if (cancelled) return;
        const form = recordToIssuedChequeForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load issued cheque.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, chequeId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );


  const resetForNew = async (values: IssuedChequeFormValues, helpers: FormikHelpers<IssuedChequeFormValues>) => {
    const blank = emptyIssuedChequeForm();
    const next: IssuedChequeFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      chequeDate: values.chequeDate || blank.chequeDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
  };

  const handleSubmit = async (
    values: IssuedChequeFormValues,
    helpers: FormikHelpers<IssuedChequeFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildIssuedChequePayload(values);
      if (isEdit && chequeId) {
        await issuedChequeApi.update(chequeId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: `Cheque ${values.chequeNumber} updated successfully.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await issuedChequeApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Cheque ${values.chequeNumber} of ₹${money(num(values.amount))} issued to ${values.subscriberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save issued cheque.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading issued cheque…" size="sm" />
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
          const patch = (next: Partial<IssuedChequeFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Banknote size={18} aria-hidden="true" />
                  <span>{isEdit ? 'Issued Cheque' : 'Issue Cheque'}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="issuedCheque" label="Cheque Code" recordId={chequeId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Banknote size={15} aria-hidden="true" />
                      Cheque Details
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            patch({ branchId: event.target.value, groupId: '', ticketNumber: '' });
                            setTickets([]);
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
                      <EntryRow label="Bank A/C" required>
                        <Field
                          as="select"
                          name="bankAccountId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const accountId = event.target.value;
                            const account = bankAccounts.find(
                              (row) => String(row.accountId) === accountId
                            );
                            patch({
                              bankAccountId: accountId,
                              bankAccountName: account?.accountName ?? '',
                              ...(account?.accountName && !values.bankName
                                ? { bankName: account.accountName }
                                : {}),
                            });
                          }}
                        >
                          <option value="">
                            {bankAccounts.length ? 'Select bank account' : 'No bank accounts found'}
                          </option>
                          {bankAccounts.map((account) => (
                            <option key={account.accountId} value={String(account.accountId)}>
                              {account.accountName}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="bankAccountId" />
                      </EntryRow>
                      <EntryRow label="Cheque No" required>
                        <Field name="chequeNumber">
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
                              disabled={isEdit}
                              maxLength={20}
                              onChange={(event) =>
                                void setFieldValue(
                                  'chequeNumber',
                                  event.target.value.replace(/[^A-Za-z0-9/-]/g, '')
                                )
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="chequeNumber" />
                      </EntryRow>
                      <EntryRow label="Cheque Date" required>
                        <DateField name="chequeDate" />
                        <EntryError name="chequeDate" />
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
                                void setFieldValue(
                                  'amount',
                                  event.target.value.replace(/[^\d.]/g, '')
                                )
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="amount" />
                      </EntryRow>
                      <EntryRow label="Bank Name">
                        <Field name="bankName" maxLength={100} />
                        <EntryError name="bankName" />
                      </EntryRow>
                      <EntryRow label="Place">
                        <Field name="placeName" maxLength={60} />
                        <EntryError name="placeName" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Payee
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Group & Tkt No">
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={!values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '' });
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'No group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((group) => (
                              <option key={group.groupId} value={String(group.groupId)}>
                                {group.groupCode}
                              </option>
                            ))}
                          </Field>
                          <Field
                            as="select"
                            name="ticketNumber"
                            disabled={!values.groupId || loadingTickets}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              const ticket = tickets.find(
                                (item) => (item.ticketNumber || item.chitNumber) === ticketNumber
                              );
                              patch({
                                ticketNumber,
                                ...(ticket ? { subscriberName: ticket.subscriberName } : {}),
                              });
                            }}
                          >
                            <option value="">
                              {!values.groupId
                                ? 'Select group first'
                                : loadingTickets
                                  ? 'Loading…'
                                  : tickets.length
                                    ? 'Select ticket'
                                    : 'No tickets'}
                            </option>
                            {values.ticketNumber &&
                            !tickets.some(
                              (item) => (item.ticketNumber || item.chitNumber) === values.ticketNumber
                            ) ? (
                              <option value={values.ticketNumber}>{values.ticketNumber}</option>
                            ) : null}
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? (
                                <option key={ticket.groupMemberId} value={value}>
                                  {value} — {ticket.subscriberName}
                                </option>
                              ) : null;
                            })}
                          </Field>
                        </span>
                        <EntryError name="ticketNumber" />
                      </EntryRow>
                      <EntryRow label="Payee" required>
                        <Field name="subscriberName" maxLength={100} />
                        <EntryError name="subscriberName" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <ShieldCheck size={15} aria-hidden="true" />
                      Cheque Status
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Status" required>
                        <Field as="select" name="chequeStatus">
                          {ISSUED_CHEQUE_STATUSES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="chequeStatus" />
                      </EntryRow>
                      <EntryRow label="Date" required>
                        <DateField name="statusDate" />
                        <EntryError name="statusDate" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <NotebookPen size={15} aria-hidden="true" />
                      Remarks
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Remarks">
                        <Field name="remarks" as="textarea" rows={3} maxLength={250} />
                        <EntryError name="remarks" />
                      </EntryRow>
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <div className="rc-side-card">
                    <h3 className="cg-entry-section-head">
                      <Banknote size={15} aria-hidden="true" />
                      Cheque Position
                    </h3>
                    <div className="rc-refund-line">
                      <span>Cheque No</span>
                      <strong>{values.chequeNumber || '—'}</strong>
                    </div>
                    <div className="rc-refund-line">
                      <span>Payee</span>
                      <strong>{values.subscriberName || '—'}</strong>
                    </div>
                    <div className="rc-refund-line">
                      <span>Amount</span>
                      <strong>{values.amount ? money(num(values.amount)) : '—'}</strong>
                    </div>
                    <div className="rc-refund-line">
                      <span>Status</span>
                      <strong>{values.chequeStatus || '—'}</strong>
                    </div>
                    <div className="rc-refund-line">
                      <span>Ticket</span>
                      <strong>{values.ticketNumber || '—'}</strong>
                    </div>
                  </div>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => window.print();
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
