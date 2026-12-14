/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the subscription refund form page for the subscription refunds.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Building2, CalendarCheck, NotebookPen, Undo2, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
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
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildRefundPayload,
  emptySubscriptionRefundForm,
  recordToRefundForm,
  subscriptionRefundApi,
  type SubscriptionRefundFormValues,
} from '../../services/subscriptionRefundService';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/subscription-refund-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  groupMemberId: Yup.string().required('Member position could not be loaded for this ticket'),
  refundDate: Yup.string()
    .required('Refund date is required')
    .test('not-future', 'Refund date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-enrol', 'Refund date cannot be before the enrollment date', function (value) {
      const enrolled = String(this.parent.enrollmentDate ?? '').slice(0, 10);
      return !value || !enrolled || value >= enrolled;
    }),
  makePayment: Yup.boolean(),
  authorizedBy: Yup.string()
    .trim()
    .max(60, 'Max 60 characters')
    .matches(/^[A-Za-z .'-]*$/, 'Only letters, spaces and . \' -')
    .when('makePayment', ([makePayment], field) =>
      makePayment ? field.required('Authorized By is required to make payment').min(2, 'Enter a valid name') : field
    ),
  reasons: Yup.string()
    .trim()
    .required('Reason for refund is required')
    .min(5, 'Enter at least 5 characters')
    .max(250, 'Max 250 characters'),
  netPayable: Yup.string().test(
    'payable',
    'Net payable is zero — there is nothing to refund',
    function (value) {
      return !this.parent.makePayment || !this.parent.groupMemberId || num(value) > 0;
    }
  ),
});

const clearedPosition = {
  groupMemberId: '',
  subscriberName: '',
  enrollmentDate: '',
  paidUpTo: '',
  subscriptionAmount: '0',
  charges: '0',
  netPayable: '0',
  memberAddress: '',
};

/*
 * This function is used to define the SubscriptionRefundFormPage type.
*/
export default function SubscriptionRefundFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const refundId = id ? Number(id) : null;
  const isEdit = refundId !== null && !Number.isNaN(refundId);

  const [initialValues, setInitialValues] = useState<SubscriptionRefundFormValues>(
    emptySubscriptionRefundForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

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
    ]).then(([branchResult, groupResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
      if (!isEdit && branchRows.length === 1) {
        const only = String(branchRows[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
      }
    });
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || refundId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await subscriptionRefundApi.get(refundId);
        if (cancelled) return;
        const form = recordToRefundForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load subscription refund.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, refundId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<SubscriptionRefundFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await subscriptionRefundApi.preview(Number(groupId), ticketNumber.trim());
      setValues({
        groupMemberId: String(preview.groupMemberId),
        subscriberName: preview.subscriberName || '',
        enrollmentDate: preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '',
        paidUpTo: preview.paidUpTo || '',
        subscriptionAmount: String(preview.subscriptionAmount ?? 0),
        charges: String(preview.charges ?? 0),
        netPayable: String(preview.netPayable ?? 0),
        memberAddress: preview.memberAddress || '',
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SubscriptionRefundFormValues,
    helpers: FormikHelpers<SubscriptionRefundFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildRefundPayload(values);
      if (isEdit && refundId) {
        await subscriptionRefundApi.update(refundId, payload);
        navigate(LIST_PATH, { state: { flash: 'Subscription refund updated successfully.' } });
        return;
      }
      await subscriptionRefundApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Subscription refund saved for ${values.subscriberName}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save subscription refund.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Undo2 size={18} />}
      title={isEdit ? 'Edit Subscription Refund' : 'New Subscription Refund'}
      subtitle="Transactions → Members → Subscription Refunds"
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
            const invalid = (name: keyof SubscriptionRefundFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SubscriptionRefundFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Ticket">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              patch({
                                branchId: event.target.value,
                                groupId: '',
                                ticketNumber: '',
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
                            disabled={!values.branchId}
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
                            disabled={!values.groupId || loadingTickets}
                            className={`form-select${invalid('ticketNumber') || invalid('groupMemberId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              void setFieldValue('ticketNumber', ticketNumber);
                              void loadPreview(values.groupId, ticketNumber, patch);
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
                          {values.ticketNumber ? <MasterFieldError name="groupMemberId" /> : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarCheck size={15} />} title="Refund Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="refundDate">Refund Date</ReqLabel>
                          <Field
                            id="refundDate"
                            name="refundDate"
                            type="date"
                            max={todayIso()}
                            min={values.enrollmentDate || undefined}
                            className={`form-control${invalid('refundDate')}`}
                          />
                          <MasterFieldError name="refundDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required={values.makePayment} htmlFor="authorizedBy">
                            Authorized By
                          </ReqLabel>
                          <Field
                            id="authorizedBy"
                            name="authorizedBy"
                            maxLength={60}
                            placeholder="Approver name"
                            className={`form-control${invalid('authorizedBy')}`}
                          />
                          <MasterFieldError name="authorizedBy" />
                        </div>
                        <div className="col-12 col-md-4 d-flex align-items-end">
                          <div className="mc-choice-group">
                            <label className="mc-choice">
                              <Field type="checkbox" name="makePayment" />
                              <span>Make payment for this transaction</span>
                            </label>
                          </div>
                        </div>
                        <div className="col-12">
                          <MasterFieldError name="netPayable" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Reason">
                      <ReqLabel required htmlFor="reasons">Reason for refund</ReqLabel>
                      <Field
                        id="reasons"
                        name="reasons"
                        as="textarea"
                        rows={3}
                        maxLength={250}
                        placeholder="Why is this subscription being refunded?"
                        className={`form-control${invalid('reasons')}`}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name="reasons" />
                        <small className="text-muted ms-auto">{values.reasons.length}/250</small>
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
                            {values.groupMemberId
                              ? `Ticket ${values.ticketNumber} · Enrolled ${formatDate(values.enrollmentDate)}`
                              : 'Pick a group and ticket to see the position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Subscription</span>
                          <strong>₹{money(num(values.subscriptionAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Charges</span>
                          <strong>₹{money(num(values.charges))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Paid up to</dt>
                        <dd>{values.paidUpTo || '—'}</dd>
                        <dt>Enrolled on</dt>
                        <dd>{formatDate(values.enrollmentDate)}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Refund' : 'Save Refund'}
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
