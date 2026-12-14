/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sub ref payment form page for the sub ref payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, Ticket, UserRound, Wallet } from 'lucide-react';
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
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildSubRefPaymentPayload,
  emptySubRefPaymentForm,
  recordToSubRefPaymentForm,
  subRefPaymentApi,
  type SubRefPaymentFormValues,
} from '../../services/subRefPaymentService';
import '../../styles/member-receipt.css';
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

  const handleSubmit = async (
    values: SubRefPaymentFormValues,
    helpers: FormikHelpers<SubRefPaymentFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSubRefPaymentPayload(values);
      if (isEdit && paymentId) {
        await subRefPaymentApi.update(paymentId, payload);
        navigate(LIST_PATH, { state: { flash: 'Payment updated successfully.' } });
        return;
      }
      await subRefPaymentApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Payment of ₹${money(num(values.amount))} saved for ${values.subscriberName}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save payment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<HandCoins size={18} />}
      title={isEdit ? 'Edit Payment to Sub.Ref.' : 'New Payment to Sub.Ref.'}
      subtitle="Transactions → Members → Payments to Sub.Ref. (Not Comm. Groups)"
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
            const invalid = (name: keyof SubRefPaymentFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SubRefPaymentFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Ticket">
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="groupId">Group</ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            className={`form-select${invalid('groupId')}`}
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
                                {group.groupCode} — {group.groupName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="groupId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="ticketNumber">Ticket</ReqLabel>
                          <Field
                            as="select"
                            id="ticketNumber"
                            name="ticketNumber"
                            disabled={isEdit || !values.groupId || loadingTickets}
                            className={`form-select${invalid('ticketNumber') || invalid('subscriberName')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              void setFieldValue('ticketNumber', ticketNumber);
                              void loadPreview(values.branchId, values.groupId, ticketNumber, patch);
                            }}
                          >
                            <option value="">
                              {!values.groupId
                                ? 'Select group first'
                                : loadingTickets
                                  ? 'Loading tickets…'
                                  : tickets.length
                                    ? 'Select ticket'
                                    : 'No tickets in this group'}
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
                          {values.ticketNumber && !previewError ? (
                            <MasterFieldError name="subscriberName" />
                          ) : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Wallet size={15} />} title="Payment Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="paymentNo">Series &amp; No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="paymentSeries"
                              name="paymentSeries"
                              readOnly
                              className="form-control"
                              style={{ maxWidth: 90 }}
                            />
                            <Field
                              id="paymentNo"
                              name="paymentNo"
                              readOnly
                              placeholder="Auto"
                              className="form-control"
                            />
                          </div>
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="paymentDate">Transaction Date</ReqLabel>
                          <Field
                            id="paymentDate"
                            name="paymentDate"
                            type="date"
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
                              void setFieldValue('amount', event.target.value.replace(/[^\d.]/g, ''))
                            }
                          />
                          <MasterFieldError name="amount" />
                        </div>
                        <div className="col-12">
                          <ReqLabel required htmlFor="accountId">Paid From Account</ReqLabel>
                          <Field
                            as="select"
                            id="accountId"
                            name="accountId"
                            className={`form-select${invalid('accountId')}`}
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
                          <MasterFieldError name="accountId" />
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="narration">Narration</ReqLabel>
                          <Field
                            id="narration"
                            name="narration"
                            as="textarea"
                            rows={2}
                            maxLength={250}
                            placeholder="Optional note for this payment"
                            className={`form-control${invalid('narration')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="narration" />
                            <small className="text-muted ms-auto">{values.narration.length}/250</small>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<CreditCard size={15} />}
                      title="Cheque / D.D. Details"
                      hint="Leave blank for cash payments."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="chequeNumber">Cheque / D.D. Number</ReqLabel>
                          <Field
                            id="chequeNumber"
                            name="chequeNumber"
                            maxLength={20}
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
                            {loadingPreview
                              ? 'Loading member…'
                              : values.subscriberName || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.subscriberName
                              ? `Ticket ${values.ticketNumber}`
                              : 'Pick a group and ticket to see the refund payable'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Payable</span>
                          <strong>₹{money(num(values.payable))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Paid</span>
                          <strong>₹{money(num(values.paid))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>This payment</dt>
                        <dd>₹{money(num(values.amount))}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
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
