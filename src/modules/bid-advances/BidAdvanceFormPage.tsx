/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid advance form page for the bid advances.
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
import {
  bidAdvanceApi,
  buildBidAdvancePayload,
  emptyBidAdvanceForm,
  recordToBidAdvanceForm,
  type BidAdvanceFormValues,
} from '../../services/bidAdvanceService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/member-receipt.css';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/bid-advance-entry-list';
const DEFAULT_SERIES = 'BPA';
const MAX_INTEREST = 999999.99;

const clearedPosition = {
  groupMemberId: '',
  paidTo: '',
  memberAddress: '',
  currentInstallment: '',
  defaultsCount: '0',
  paidUpTo: '',
  chitAmount: '0',
  companyCommission: '0',
  advanceAmount: '0',
  lessAdjAmount: '0',
  totalPaid: '0',
};

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isEdit: boolean) =>
  Yup.object({
    branchId: Yup.string().required('Branch is required'),
    groupId: Yup.string().required('Group is required'),
    ticketNumber: Yup.string().trim().required('Ticket is required').max(40, 'Max 40 characters'),
    groupMemberId: isEdit
      ? Yup.string()
      : Yup.string().required('Member position could not be loaded for this ticket'),
    advanceType: Yup.string().oneOf(['Loan', 'BidAdvance'], 'Select a valid type').required(),
    paymentSeries: Yup.string()
      .trim()
      .required('Series is required')
      .max(40, 'Max 40 characters')
      .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
    paymentNo: Yup.string()
      .trim()
      .max(9, 'Max 9 digits')
      .matches(/^\d*$/, 'Payment number must be digits only'),
    paymentDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      ),
    accountId: Yup.string().required('Cash / Bank account is required'),
    amount: moneyField('Amount')
      .required('Amount is required')
      .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0),
    interest: moneyField('Interest').test(
      'interest-max',
      'Interest is too large',
      (value) => num(value) <= MAX_INTEREST
    ),
    narration: Yup.string().max(500, 'Max 500 characters'),
    chequeNumber: Yup.string()
      .trim()
      .max(60, 'Max 60 characters')
      .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
    chequeDate: Yup.string().when('chequeNumber', ([chequeNumber], field) =>
      String(chequeNumber ?? '').trim() ? field.required('Cheque date is required') : field
    ),
    adjTo: Yup.string().trim().max(120, 'Max 120 characters'),
  });

/*
 * This function is used to define the previewToPatch type.
*/
const previewToPatch = (preview: Record<string, unknown>): Partial<BidAdvanceFormValues> => ({
  groupMemberId: String(preview.groupMemberId ?? ''),
  paidTo: (preview.paidTo as string) || '',
  memberAddress: (preview.memberAddress as string) || '',
  currentInstallment: (preview.currentInstallment as string) || '',
  defaultsCount: String(preview.defaultsCount ?? 0),
  paidUpTo: (preview.paidUpTo as string) || '',
  chitAmount: String(preview.chitAmount ?? 0),
  companyCommission: String(preview.companyCommission ?? 0),
  advanceAmount: String(preview.advanceAmount ?? 0),
  lessAdjAmount: String(preview.lessAdjAmount ?? 0),
  totalPaid: String(preview.totalPaid ?? 0),
});

/*
 * This function is used to define the BidAdvanceFormPage type.
*/
export default function BidAdvanceFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const advanceId = id ? Number(id) : null;
  const isEdit = advanceId !== null && !Number.isNaN(advanceId);

  const [initialValues, setInitialValues] = useState<BidAdvanceFormValues>(emptyBidAdvanceForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const schema = useMemo(() => buildSchema(isEdit), [isEdit]);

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
      }
    });
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || advanceId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await bidAdvanceApi.get(advanceId);
        if (!cancelled) setInitialValues(recordToBidAdvanceForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bid advance.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, advanceId]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    series: string,
    setValues: (patch: Partial<BidAdvanceFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await bidAdvanceApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      setValues(previewToPatch(preview));
      if (!isEdit) {
        const next = await bidAdvanceApi.nextNumber(Number(branchId), series.trim() || DEFAULT_SERIES);
        setValues({
          paymentSeries: next.paymentSeries || DEFAULT_SERIES,
          paymentNo: String(next.paymentNo),
        });
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: BidAdvanceFormValues,
    helpers: FormikHelpers<BidAdvanceFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildBidAdvancePayload(values);
      if (isEdit && advanceId) {
        await bidAdvanceApi.update(advanceId, payload);
        navigate(LIST_PATH, { state: { flash: 'Bid advance updated successfully.' } });
        return;
      }
      await bidAdvanceApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Bid advance of ₹${money(num(values.amount))} saved for ${values.paidTo}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bid advance.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<HandCoins size={18} />}
      title={isEdit ? 'Edit Bid Advance' : 'New Bid Advance'}
      subtitle="Transactions → Members → Bid Advance Entry"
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
            const invalid = (name: keyof BidAdvanceFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<BidAdvanceFormValues>) =>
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
                              patch({
                                branchId: event.target.value,
                                groupId: '',
                                ticketNumber: '',
                                paymentNo: '',
                                ...clearedPosition,
                              });
                              setTickets([]);
                              setPreviewError(null);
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
                            className={`form-select${invalid('ticketNumber') || invalid('groupMemberId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              void setFieldValue('ticketNumber', ticketNumber);
                              void loadPreview(
                                values.branchId,
                                values.groupId,
                                ticketNumber,
                                values.paymentSeries,
                                patch
                              );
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
                            <MasterFieldError name="groupMemberId" />
                          ) : null}
                        </div>
                        <div className="col-12">
                          <ReqLabel required>Type</ReqLabel>
                          <div className="mc-choice-group">
                            <label className="mc-choice">
                              <Field type="radio" name="advanceType" value="BidAdvance" />
                              <span>Bid Advance</span>
                            </label>
                            <label className="mc-choice">
                              <Field type="radio" name="advanceType" value="Loan" />
                              <span>Loan</span>
                            </label>
                          </div>
                          <MasterFieldError name="advanceType" />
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
                          <ReqLabel required htmlFor="paymentSeries">Series &amp; No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="paymentSeries"
                              name="paymentSeries"
                              readOnly={isEdit}
                              maxLength={40}
                              className={`form-control${invalid('paymentSeries')}`}
                              style={{ maxWidth: 90 }}
                            />
                            <Field
                              id="paymentNo"
                              name="paymentNo"
                              readOnly={isEdit}
                              inputMode="numeric"
                              maxLength={9}
                              placeholder="Auto"
                              className={`form-control${invalid('paymentNo')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('paymentNo', event.target.value.replace(/\D/g, ''))
                              }
                            />
                          </div>
                          <MasterFieldError name="paymentSeries" />
                          <MasterFieldError name="paymentNo" />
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
                              void setFieldValue('amount', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="amount" />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel required htmlFor="accountId">Cash / Bank A/C</ReqLabel>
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
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="interest">Interest</ReqLabel>
                          <Field
                            id="interest"
                            name="interest"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('interest')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('interest', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="interest" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="adjTo">Adj To</ReqLabel>
                          <Field
                            id="adjTo"
                            name="adjTo"
                            maxLength={120}
                            placeholder="Optional"
                            className={`form-control${invalid('adjTo')}`}
                          />
                          <MasterFieldError name="adjTo" />
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="narration">Narration</ReqLabel>
                          <Field
                            id="narration"
                            name="narration"
                            as="textarea"
                            rows={2}
                            maxLength={500}
                            placeholder="Optional note for this advance"
                            className={`form-control${invalid('narration')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="narration" />
                            <small className="text-muted ms-auto">{values.narration.length}/500</small>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<CreditCard size={15} />}
                      title="Cheque Details"
                      hint="Leave blank for cash payments."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="chequeNumber">Cheque Number</ReqLabel>
                          <Field
                            id="chequeNumber"
                            name="chequeNumber"
                            maxLength={60}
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
                            {loadingPreview ? 'Loading member…' : values.paidTo || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.paidTo
                              ? `Ticket ${values.ticketNumber} · ${values.advanceType === 'Loan' ? 'Loan' : 'Bid Advance'}`
                              : 'Pick a group and ticket to see the payment position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Chit Amount</span>
                          <strong>₹{money(num(values.chitAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Comp. Commission</span>
                          <strong>₹{money(num(values.companyCommission))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Advance Amount</span>
                          <strong>₹{money(num(values.advanceAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Less Adj Amount</span>
                          <strong>₹{money(num(values.lessAdjAmount))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Total Paid</span>
                        <strong>₹{money(num(values.totalPaid))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>This payment</dt>
                        <dd>₹{money(num(values.amount))}</dd>
                        <dt>Current insta.</dt>
                        <dd>{values.currentInstallment || '—'}</dd>
                        <dt>Defaults</dt>
                        <dd>{values.defaultsCount || '0'}</dd>
                        <dt>Paid up to</dt>
                        <dd>{values.paidUpTo || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Advance' : 'Save Advance'}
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
