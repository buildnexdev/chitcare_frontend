/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sub ref payment form page for the sub ref payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, UserRound, Wallet } from 'lucide-react';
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
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildSubRefPaymentPayload,
  emptySubRefPaymentForm,
  recordToSubRefPaymentForm,
  subRefPaymentApi,
  type SubRefPaymentFormValues,
} from '../../services/subRefPaymentService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/payments-to-sub-ref-entry-list';

const clearedPosition = {
  subscriberName: '',
  memberAddress: '',
  payable: '0',
  paid: '0',
  netPayable: '0',
};

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isEdit: boolean, originalAmount: number) =>
  Yup.object({
    branchId: Yup.string().required('Branch is required'),
    groupId: Yup.string().required('Group is required'),
    ticketNumber: Yup.string().trim().required('Ticket is required'),
    subscriberName: Yup.string().test(
      'position',
      'No payable subscription refund was found for this ticket',
      function (value) {
        return !this.parent.ticketNumber || Boolean(value?.trim());
      }
    ),
    paymentDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      ),
    accountId: Yup.string().required('Account is required'),
    amount: Yup.string()
      .trim()
      .required('Amount is required')
      .matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount (max 2 decimals)')
      .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0)
      .test('within-payable', 'Amount cannot exceed the net payable', function (value) {
        const limit = num(this.parent.netPayable) + (isEdit ? originalAmount : 0);
        return !this.parent.subscriberName || num(value) <= limit;
      }),
    narration: Yup.string().max(250, 'Max 250 characters'),
    chequeNumber: Yup.string()
      .trim()
      .max(20, 'Max 20 characters')
      .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
    chequeDate: Yup.string().when('chequeNumber', ([chequeNumber], field) =>
      String(chequeNumber ?? '').trim() ? field.required('Cheque date is required') : field
    ),
  });

/*
 * This function is used to define the SubRefPaymentFormPage type.
*/
export default function SubRefPaymentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = id ? Number(id) : null;
  const isEdit = paymentId !== null && !Number.isNaN(paymentId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SubRefPaymentFormValues>(
    emptySubRefPaymentForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const schema = useMemo(
    () => buildSchema(isEdit, num(initialValues.amount)),
    [isEdit, initialValues.amount]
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
      chitGroupApi.list({ page: 1, pageSize: 500 }),
      accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
    ]).then(([branchResult, groupResult, accountResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
      setAccounts(accountResult.status === 'fulfilled' ? accountResult.value.data : []);
      if (!isEdit && branchRows.length === 1) {
        const only = String(branchRows[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
        void subRefPaymentApi
          .nextNumber(Number(only), 'SREF')
          .then((next) =>
            setInitialValues((current) => ({
              ...current,
              paymentSeries: next.paymentSeries || 'SREF',
              paymentNo: String(next.paymentNo),
            }))
          )
          .catch(() => undefined);
      }
    });
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || paymentId === null) return;
    let cancelled = false;
    void (async () => {
      try {
        const record = await subRefPaymentApi.get(paymentId);
        if (cancelled) return;
        const form = recordToSubRefPaymentForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load payment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, paymentId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadNextNumber = async (
    branchId: string,
    setValues: (patch: Partial<SubRefPaymentFormValues>) => void
  ) => {
    if (isEdit || !branchId) return;
    try {
      const next = await subRefPaymentApi.nextNumber(Number(branchId), 'SREF');
      setValues({ paymentSeries: next.paymentSeries || 'SREF', paymentNo: String(next.paymentNo) });
    } catch {
      setValues({ paymentSeries: 'SREF', paymentNo: '' });
    }
  };

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<SubRefPaymentFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await subRefPaymentApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      setValues({
        subscriberName: preview.subscriberName || '',
        memberAddress: preview.memberAddress || '',
        payable: String(preview.payable ?? 0),
        paid: String(preview.paid ?? 0),
        netPayable: String(preview.netPayable ?? 0),
        ...(preview.netPayable > 0 ? { amount: String(preview.netPayable) } : {}),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load the refund payable for this ticket.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: SubRefPaymentFormValues, helpers: FormikHelpers<SubRefPaymentFormValues>) => {
    const blank = emptySubRefPaymentForm();
    const next: SubRefPaymentFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      paymentDate: values.paymentDate || blank.paymentDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      try {
        const numbered = await subRefPaymentApi.nextNumber(Number(next.branchId), 'SREF');
        next.paymentSeries = numbered.paymentSeries || 'SREF';
        next.paymentNo = String(numbered.paymentNo);
      } catch {
        next.paymentNo = '';
      }
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SubRefPaymentFormValues,
    helpers: FormikHelpers<SubRefPaymentFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSubRefPaymentPayload(values);
      if (isEdit && paymentId) {
        await subRefPaymentApi.update(paymentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Payment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await subRefPaymentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Payment of ₹${money(num(values.amount))} saved for ${values.subscriberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save payment.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Payment Entry' : 'Payment Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading payment…" size="sm" />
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
          const patch = (next: Partial<SubRefPaymentFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.subscriberName);
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <HandCoins size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="subRefPayment" label="Payment Code" recordId={paymentId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Payments to Subscription Refunds
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branchId = event.target.value;
                            patch({ branchId, groupId: '', ticketNumber: '', ...clearedPosition });
                            setTickets([]);
                            setPreviewError(null);
                            void loadNextNumber(branchId, patch);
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
                      <EntryRow label="Group & Tkt No" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '', ...clearedPosition });
                              setPreviewError(null);
                              void loadTickets(groupId);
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
                          <Field name="ticketNumber">
                            {({
                              field,
                            }: {
                              field: {
                                name: string;
                                value: string;
                                onChange: (event: ChangeEvent<HTMLInputElement>) => void;
                                onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                              };
                            }) => (
                              <input
                                {...field}
                                type="text"
                                disabled={isEdit || !values.groupId || loadingTickets}
                                aria-label="Ticket number"
                                list="sub-ref-payment-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="sub-ref-payment-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber && !previewError ? (
                          <EntryError name="subscriberName" />
                        ) : null}
                      </EntryRow>
                      <EntryRow label="Paid To">
                        <input
                          type="text"
                          value={loadingPreview ? 'Loading…' : values.subscriberName}
                          readOnly
                          aria-label="Paid To"
                        />
                      </EntryRow>
                      <EntryRow label="Series & No" required>
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly />
                          <Field name="paymentNo" readOnly placeholder="Auto" />
                        </span>
                      </EntryRow>
                      <EntryRow label="Tran.Date" required>
                        <DateField name="paymentDate" />
                        <EntryError name="paymentDate" />
                      </EntryRow>
                      <EntryRow label="All Accounts" required>
                        <Field
                          as="select"
                          name="accountId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const accountId = event.target.value;
                            const account = accounts.find(
                              (row) => String(row.accountId) === accountId
                            );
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
                        <Field name="narration" as="textarea" rows={2} maxLength={250} />
                        <EntryError name="narration" />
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
                                void setFieldValue('amount', event.target.value.replace(/[^\d.]/g, ''))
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
                      <EntryRow label="Number">
                        <Field name="chequeNumber" maxLength={20} />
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
                      Member Information
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong>{loadingPreview ? 'Loading…' : values.subscriberName || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong>{values.memberAddress || '—'}</strong>
                      </div>
                    </div>
                  </section>
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Status
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Payable</span>
                        <strong>{amountText(values.payable)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Paid</span>
                        <strong>{amountText(values.paid)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Net Payable</span>
                        <strong>{amountText(values.netPayable)}</strong>
                      </div>
                    </div>
                  </section>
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
