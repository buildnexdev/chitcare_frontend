/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the reallotment form page for the reallotments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarCheck, FileX2, NotebookPen, Repeat, Ticket, UserRound } from 'lucide-react';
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
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildReallotmentPayload,
  emptyReallotmentForm,
  reallotmentApi,
  recordToReallotmentForm,
  type ReallotmentFormValues,
} from '../../services/reallotmentService';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/re-allotment-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the dateOnly type.
*/
const dateOnly = (value: unknown) => (value ? String(value).slice(0, 10) : '');

const clearedPosition: Partial<ReallotmentFormValues> = {
  groupMemberId: '',
  subscriberName: '',
  enrollmentDate: '',
  memberAddress: '',
  removedDate: '',
  removalId: '',
  removalAuthorizedBy: '',
  removalReasons: '',
  removalSubscriptionAmount: '0',
  removalCharges: '0',
  removalBoc: '0',
  removalNetPayable: '0',
  runningInstallment: '',
  subPayable: '0',
  paidAmount: '0',
  balancePayable: '0',
  prevOtherCharges: '0',
  netPayable: '0',
  paidUpTo: '',
  memberStatus: '',
};

/*
 * This function is used to define the previewToForm type.
*/
const previewToForm = (preview: Record<string, unknown>): Partial<ReallotmentFormValues> => ({
  groupMemberId: String(preview.groupMemberId ?? ''),
  subscriberName: (preview.subscriberName as string) || '',
  enrollmentDate: dateOnly(preview.enrollmentDate),
  memberAddress: (preview.memberAddress as string) || '',
  removedDate: dateOnly(preview.removedDate),
  removalId: preview.removalId ? String(preview.removalId) : '',
  removalAuthorizedBy: (preview.removalAuthorizedBy as string) || '',
  removalReasons: (preview.removalReasons as string) || '',
  removalSubscriptionAmount: String(preview.removalSubscriptionAmount ?? 0),
  removalCharges: String(preview.removalCharges ?? 0),
  removalBoc: String(preview.removalBoc ?? 0),
  removalNetPayable: String(preview.removalNetPayable ?? 0),
  runningInstallment: (preview.runningInstallment as string) || '',
  subPayable: String(preview.subPayable ?? 0),
  paidAmount: String(preview.paidAmount ?? 0),
  balancePayable: String(preview.balancePayable ?? 0),
  prevOtherCharges: String(preview.prevOtherCharges ?? 0),
  netPayable: String(preview.netPayable ?? 0),
  paidUpTo: (preview.paidUpTo as string) || '',
  memberStatus: (preview.memberStatus as string) || '',
  ...(preview.branchId ? { branchId: String(preview.branchId) } : {}),
});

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
      : Yup.string().required('Removal details could not be loaded for this ticket'),
    reallotmentDate: Yup.string()
      .required('Re-allotment date is required')
      .test('not-future', 'Re-allotment date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      )
      .test('after-removal', 'Re-allotment date cannot be before the removal date', function (value) {
        const removed = String(this.parent.removedDate ?? '');
        return !value || !removed || value >= removed;
      })
      .test('after-enrol', 'Re-allotment date cannot be before the enrollment date', function (value) {
        const enrolled = String(this.parent.enrollmentDate ?? '');
        return !value || !enrolled || value >= enrolled;
      }),
    authorizedBy: Yup.string()
      .trim()
      .max(60, 'Max 60 characters')
      .matches(/^[A-Za-z .'-]*$/, 'Only letters, spaces and . \' -'),
    remarks: Yup.string().trim().max(250, 'Max 250 characters'),
  });

/*
 * This function is used to define the ReallotmentFormPage type.
*/
export default function ReallotmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reallotmentId = id ? Number(id) : null;
  const isEdit = reallotmentId !== null && !Number.isNaN(reallotmentId);

  const [initialValues, setInitialValues] = useState<ReallotmentFormValues>(emptyReallotmentForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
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
    if (!isEdit || reallotmentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await reallotmentApi.get(reallotmentId);
        if (cancelled) return;
        const form = recordToReallotmentForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load re-allotment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, reallotmentId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<ReallotmentFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await reallotmentApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      setValues(previewToForm(preview));
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load removal details.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: ReallotmentFormValues,
    helpers: FormikHelpers<ReallotmentFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildReallotmentPayload(values);
      if (isEdit && reallotmentId) {
        await reallotmentApi.update(reallotmentId, payload);
        navigate(LIST_PATH, { state: { flash: 'Re-allotment updated successfully.' } });
        return;
      }
      await reallotmentApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Subscriber ${values.subscriberName} (ticket ${values.ticketNumber}) re-allotted successfully.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save re-allotment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Repeat size={18} />}
      title={isEdit ? 'Edit Re-Allotment' : 'New Re-Allotment'}
      subtitle="Transactions → Members → Re-Allotment Entry"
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
            const invalid = (name: keyof ReallotmentFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<ReallotmentFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection
                      icon={<Ticket size={15} />}
                      title="Removed Ticket"
                      hint={
                        isEdit
                          ? 'Branch, group and ticket cannot be changed once re-allotted.'
                          : 'Only tickets that have been removed can be re-allotted.'
                      }
                    >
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
                              const removed = /removed/i.test(ticket.memberStatus ?? '');
                              return value ? (
                                <option key={ticket.groupMemberId} value={value}>
                                  {value} — {ticket.subscriberName}
                                  {removed ? ' (Removed)' : ''}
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
                          <ReqLabel htmlFor="subscriberName">Subscriber</ReqLabel>
                          <Field
                            id="subscriberName"
                            name="subscriberName"
                            readOnly
                            placeholder={loadingPreview ? 'Loading…' : 'Filled from the selected ticket'}
                            className="form-control"
                          />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarCheck size={15} />} title="Re-Allotment Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="reallotmentDate">Re-Allotment Date</ReqLabel>
                          <Field
                            id="reallotmentDate"
                            name="reallotmentDate"
                            type="date"
                            max={todayIso()}
                            min={values.removedDate || values.enrollmentDate || undefined}
                            className={`form-control${invalid('reallotmentDate')}`}
                          />
                          <MasterFieldError name="reallotmentDate" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="authorizedBy">Authorized By</ReqLabel>
                          <Field
                            id="authorizedBy"
                            name="authorizedBy"
                            maxLength={60}
                            placeholder="Approver name"
                            className={`form-control${invalid('authorizedBy')}`}
                          />
                          <MasterFieldError name="authorizedBy" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Remarks">
                      <Field
                        id="remarks"
                        name="remarks"
                        as="textarea"
                        rows={3}
                        maxLength={250}
                        placeholder="Optional note for this re-allotment"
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
                              ? `Ticket ${values.ticketNumber} · Enrolled ${formatDate(values.enrollmentDate)}`
                              : 'Pick a group and a removed ticket to see its position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Sub. Payable</span>
                          <strong>₹{money(num(values.subPayable))}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Paid</span>
                          <strong>₹{money(num(values.paidAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Balance</span>
                          <strong>₹{money(num(values.balancePayable))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Prev. Other Charges</span>
                          <strong>₹{money(num(values.prevOtherCharges))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Paid up to</dt>
                        <dd>{values.paidUpTo || '—'}</dd>
                        <dt>Running inst.</dt>
                        <dd>{values.runningInstallment || '—'}</dd>
                        <dt>Status</dt>
                        <dd>{values.memberStatus || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>

                      <div className="rc-side-title">
                        <FileX2 size={14} /> Removal Details
                      </div>
                      <dl className="rc-side-meta">
                        <dt>Removed on</dt>
                        <dd>{formatDate(values.removedDate)}</dd>
                        <dt>Authorized</dt>
                        <dd>{values.removalAuthorizedBy || '—'}</dd>
                        <dt>Reasons</dt>
                        <dd>{values.removalReasons || '—'}</dd>
                        <dt>Subscription</dt>
                        <dd>₹{money(num(values.removalSubscriptionAmount))}</dd>
                        <dt>Charges</dt>
                        <dd>₹{money(num(values.removalCharges))}</dd>
                        <dt>BOC</dt>
                        <dd>₹{money(num(values.removalBoc))}</dd>
                        <dt>Net payable</dt>
                        <dd>₹{money(num(values.removalNetPayable))}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Re-Allotment' : 'Re-Allot Subscriber'}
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
