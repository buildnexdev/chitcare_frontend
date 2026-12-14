/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the issued cheque form page for the issued cheques.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Banknote, NotebookPen, ShieldCheck, UserRound } from 'lucide-react';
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
import '../../styles/enrollment-list.css';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/issued-cheques-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the statusTone type.
*/
const statusTone = (status: string) => {
  if (status === 'Cleared') return 'is-active';
  if (status === 'Returned') return 'is-inactive';
  return 'is-pending';
};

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

  const handleSubmit = async (
    values: IssuedChequeFormValues,
    helpers: FormikHelpers<IssuedChequeFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildIssuedChequePayload(values);
      if (isEdit && chequeId) {
        await issuedChequeApi.update(chequeId, payload);
        navigate(LIST_PATH, {
          state: { flash: `Cheque ${values.chequeNumber} updated successfully.` },
        });
        return;
      }
      await issuedChequeApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Cheque ${values.chequeNumber} of ₹${money(num(values.amount))} issued to ${values.subscriberName}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save issued cheque.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Banknote size={18} />}
      title={isEdit ? 'Edit Issued Cheque' : 'Issue Cheque'}
      subtitle="Transactions → Members → Issued Cheques"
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
            const invalid = (name: keyof IssuedChequeFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<IssuedChequeFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const bankAccount = bankAccounts.find(
              (account) => String(account.accountId) === values.bankAccountId
            );

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Banknote size={15} />} title="Cheque Details">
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel required htmlFor="bankAccountId">Bank A/C</ReqLabel>
                          <Field
                            as="select"
                            id="bankAccountId"
                            name="bankAccountId"
                            className={`form-select${invalid('bankAccountId')}`}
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
                          <MasterFieldError name="bankAccountId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="chequeNumber">Cheque Number</ReqLabel>
                          <Field
                            id="chequeNumber"
                            name="chequeNumber"
                            disabled={isEdit}
                            maxLength={20}
                            placeholder="e.g. 004512"
                            className={`form-control${invalid('chequeNumber')}`}
                          />
                          <MasterFieldError name="chequeNumber" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="chequeDate">Cheque Date</ReqLabel>
                          <Field
                            id="chequeDate"
                            name="chequeDate"
                            type="date"
                            className={`form-control${invalid('chequeDate')}`}
                          />
                          <MasterFieldError name="chequeDate" />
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
                              void setFieldValue('amount', event.target.value.replace(/[^\d.]/g, ''))
                            }
                          />
                          <MasterFieldError name="amount" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="bankName">Bank Name</ReqLabel>
                          <Field
                            id="bankName"
                            name="bankName"
                            maxLength={100}
                            className={`form-control${invalid('bankName')}`}
                          />
                          <MasterFieldError name="bankName" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="placeName">Place</ReqLabel>
                          <Field
                            id="placeName"
                            name="placeName"
                            maxLength={60}
                            className={`form-control${invalid('placeName')}`}
                          />
                          <MasterFieldError name="placeName" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<UserRound size={15} />}
                      title="Payee"
                      hint="Pick a group and ticket to fill the subscriber, or type the payee name."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="groupId">Chit Group</ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={!values.branchId}
                            className="form-select"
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
                                {group.groupCode} — {group.groupName}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-12 col-md-3">
                          <ReqLabel htmlFor="ticketNumber">Ticket</ReqLabel>
                          <Field
                            as="select"
                            id="ticketNumber"
                            name="ticketNumber"
                            disabled={!values.groupId || loadingTickets}
                            className={`form-select${invalid('ticketNumber')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              const ticket = tickets.find(
                                (t) => (t.ticketNumber || t.chitNumber) === ticketNumber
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
                              (t) => (t.ticketNumber || t.chitNumber) === values.ticketNumber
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
                          <MasterFieldError name="ticketNumber" />
                        </div>
                        <div className="col-12 col-md-5">
                          <ReqLabel required htmlFor="subscriberName">Payee / Subscriber</ReqLabel>
                          <Field
                            id="subscriberName"
                            name="subscriberName"
                            maxLength={100}
                            placeholder="Name on the cheque"
                            className={`form-control${invalid('subscriberName')}`}
                          />
                          <MasterFieldError name="subscriberName" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<ShieldCheck size={15} />} title="Status">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="chequeStatus">Cheque Status</ReqLabel>
                          <Field
                            as="select"
                            id="chequeStatus"
                            name="chequeStatus"
                            className={`form-select${invalid('chequeStatus')}`}
                          >
                            {ISSUED_CHEQUE_STATUSES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="chequeStatus" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="statusDate">Status Date</ReqLabel>
                          <Field
                            id="statusDate"
                            name="statusDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('statusDate')}`}
                          />
                          <MasterFieldError name="statusDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Remarks">
                      <Field
                        id="remarks"
                        name="remarks"
                        as="textarea"
                        rows={2}
                        maxLength={250}
                        placeholder="Optional note about this cheque"
                        className={`form-control${invalid('remarks')}`}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name="remarks" />
                        <small className="text-muted ms-auto">{values.remarks.length}/250</small>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <Banknote size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {values.chequeNumber ? `Cheque ${values.chequeNumber}` : 'New cheque'}
                          </div>
                          <div className="rc-side-sub">
                            {values.subscriberName
                              ? `Pay to ${values.subscriberName}`
                              : 'Enter the payee to see the summary'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stat is-blue rc-side-stat--wide">
                        <span>Amount</span>
                        <strong>₹{money(num(values.amount))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Status</dt>
                        <dd>
                          <span className={`enr-status ${statusTone(values.chequeStatus)}`}>
                            {values.chequeStatus}
                          </span>
                        </dd>
                        <dt>Bank A/C</dt>
                        <dd>{bankAccount?.accountName || values.bankAccountName || '—'}</dd>
                        <dt>Cheque date</dt>
                        <dd>{formatDate(values.chequeDate)}</dd>
                        <dt>Status date</dt>
                        <dd>{formatDate(values.statusDate)}</dd>
                        <dt>Ticket</dt>
                        <dd>{values.ticketNumber || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Cheque' : 'Issue Cheque'}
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
