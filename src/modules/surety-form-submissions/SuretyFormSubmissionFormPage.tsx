/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form submission form page for the surety form submissions.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarCheck, FileCheck2, Ticket, UserRound } from 'lucide-react';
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
import type { SuretyGuarantorLine } from '../../services/suretyFormIssueService';
import {
  buildSuretyFormSubmissionPayload,
  emptySuretyFormSubmissionForm,
  recordToSuretyFormSubmissionForm,
  suretyFormSubmissionApi,
  type SuretyFormSubmissionFormValues,
} from '../../services/suretyFormSubmissionService';
import '../../styles/member-receipt.css';
import { todayIso } from '../member-receipts/receiptFormUtils';
import SuretyGuarantorLines from '../surety-form-issues/SuretyGuarantorLines';

const LIST_PATH = '/transactions/guarantors/surety-forms-submission-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the ticketValue type.
*/
const ticketValue = (ticket: GroupMemberOption) => ticket.ticketNumber || ticket.chitNumber || '';

/*
 * This function is used to define the notFuture type.
*/
const notFuture = (label: string) =>
  Yup.string().test('not-future', `${label} cannot be in the future`, (value) =>
    !value ? true : value <= todayIso()
  );

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  prizedSubscriber: Yup.string().trim().max(150, 'Max 150 characters'),
  issueDate: notFuture('Issue date'),
  submissionDate: notFuture('Submission date')
    .required('Submission date is required')
    .test('after-issue', 'Submission date cannot be before the issue date', function (value) {
      const issued = String(this.parent.issueDate ?? '').slice(0, 10);
      return !value || !issued || value >= issued;
    }),
  approvalDate: notFuture('Approval date').test(
    'after-submission',
    'Approval date cannot be before the submission date',
    function (value) {
      const submitted = String(this.parent.submissionDate ?? '');
      return !value || !submitted || value >= submitted;
    }
  ),
  guarantors: Yup.array().min(1, 'Add at least one guarantor'),
});

const createSchema = editSchema.shape({
  prizedSubscriber: Yup.string()
    .trim()
    .max(150, 'Max 150 characters')
    .required('Prized subscriber could not be loaded for this ticket'),
});

/*
 * This function is used to define the SourceIssue type.
*/
type SourceIssue = { issueId: number | null; loaded: boolean };

/*
 * This function is used to define the SuretyFormSubmissionFormPage type.
*/
export default function SuretyFormSubmissionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const submissionId = id ? Number(id) : null;
  const isEdit = submissionId !== null && !Number.isNaN(submissionId);

  const [initialValues, setInitialValues] = useState<SuretyFormSubmissionFormValues>(() => ({
    ...emptySuretyFormSubmissionForm(),
    submissionDate: todayIso(),
  }));
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [source, setSource] = useState<SourceIssue>({ issueId: null, loaded: false });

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
    if (!isEdit || submissionId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suretyFormSubmissionApi.get(submissionId);
        if (cancelled) return;
        const form = recordToSuretyFormSubmissionForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load submission.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, submissionId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    patch: (next: Partial<SuretyFormSubmissionFormValues>) => void,
    replaceGuarantors: boolean
  ) => {
    setPreviewError(null);
    setSource({ issueId: null, loaded: false });
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    setLoadingPreview(true);
    try {
      const preview = await suretyFormSubmissionApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      patch({
        prizedSubscriber: (preview.prizedSubscriber as string) || '',
        issueDate: preview.issueDate ? String(preview.issueDate).slice(0, 10) : '',
        ...(replaceGuarantors && Array.isArray(preview.guarantors)
          ? { guarantors: preview.guarantors as SuretyGuarantorLine[] }
          : {}),
      });
      setSource({
        issueId: preview.sourceIssueId != null ? Number(preview.sourceIssueId) : null,
        loaded: true,
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load submission preview.'));
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SuretyFormSubmissionFormValues,
    helpers: FormikHelpers<SuretyFormSubmissionFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuretyFormSubmissionPayload(values);
      if (isEdit && submissionId) {
        await suretyFormSubmissionApi.update(submissionId, payload);
        navigate(LIST_PATH, { state: { flash: 'Surety form submission updated successfully.' } });
        return;
      }
      await suretyFormSubmissionApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Surety form submission saved for ${values.prizedSubscriber || `ticket ${values.ticketNumber}`}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save submission.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<FileCheck2 size={18} />}
      title={isEdit ? 'Edit P.S. Surety Form Submission' : 'New P.S. Surety Form Submission'}
      subtitle="Transactions → Guarantors → Surety Forms Submission Entry"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={isEdit ? editSchema : createSchema}
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof SuretyFormSubmissionFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuretyFormSubmissionFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const group = allGroups.find((row) => String(row.groupId) === values.groupId);
            const holder = tickets.find((row) => ticketValue(row) === values.ticketNumber);
            const verified = values.guarantors.filter((row) => row.verifiedDate).length;
            const clearTicket = { ticketNumber: '', prizedSubscriber: '', issueDate: '', guarantors: [] };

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
                              patch({ branchId: event.target.value, groupId: '', ...clearTicket });
                              setTickets([]);
                              setPreviewError(null);
                              setSource({ issueId: null, loaded: false });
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
                              patch({ groupId, ...clearTicket });
                              setPreviewError(null);
                              setSource({ issueId: null, loaded: false });
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'Select group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((row) => (
                              <option key={row.groupId} value={String(row.groupId)}>
                                {row.groupCode} — {row.groupName}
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
                            className={`form-select${invalid('ticketNumber')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              patch({
                                ticketNumber,
                                prizedSubscriber: '',
                                issueDate: '',
                                ...(isEdit ? {} : { guarantors: [] }),
                              });
                              void loadPreview(values.branchId, values.groupId, ticketNumber, patch, !isEdit);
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
                            {values.ticketNumber && !holder ? (
                              <option value={values.ticketNumber}>{values.ticketNumber}</option>
                            ) : null}
                            {tickets.map((ticket) => {
                              const value = ticketValue(ticket);
                              const flag =
                                ticket.memberStatus && ticket.memberStatus !== 'Active'
                                  ? ` (${ticket.memberStatus})`
                                  : '';
                              return value ? (
                                <option key={ticket.groupMemberId} value={value}>
                                  {value} — {ticket.subscriberName}
                                  {flag}
                                </option>
                              ) : null;
                            })}
                          </Field>
                          <MasterFieldError name="ticketNumber" />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel required={!isEdit} htmlFor="prizedSubscriber">
                            Prized Subscriber
                          </ReqLabel>
                          <Field
                            id="prizedSubscriber"
                            name="prizedSubscriber"
                            readOnly
                            placeholder={loadingPreview ? 'Loading…' : 'Auto-filled from the ticket'}
                            className={`form-control${values.ticketNumber ? invalid('prizedSubscriber') : ''}`}
                          />
                          {values.ticketNumber ? <MasterFieldError name="prizedSubscriber" /> : null}
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="issueDate">Issue Date</ReqLabel>
                          <Field
                            id="issueDate"
                            name="issueDate"
                            type="date"
                            readOnly
                            className={`form-control${invalid('issueDate')}`}
                          />
                          <MasterFieldError name="issueDate" />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                        {!isEdit && source.loaded && source.issueId === null ? (
                          <div className="col-12">
                            <div className="alert alert-info py-2 mb-0 small">
                              No active surety form issue was found for this ticket — add the
                              guarantors manually below.
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarCheck size={15} />} title="Submission Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="submissionDate">Submission Date</ReqLabel>
                          <Field
                            id="submissionDate"
                            name="submissionDate"
                            type="date"
                            max={todayIso()}
                            min={values.issueDate || undefined}
                            className={`form-control${invalid('submissionDate')}`}
                          />
                          <MasterFieldError name="submissionDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="approvalDate">Approval Date</ReqLabel>
                          <Field
                            id="approvalDate"
                            name="approvalDate"
                            type="date"
                            max={todayIso()}
                            min={values.submissionDate || undefined}
                            className={`form-control${invalid('approvalDate')}`}
                          />
                          <MasterFieldError name="approvalDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <SuretyGuarantorLines
                      title="Guarantors Information"
                      dateLabel="Verify Date"
                      hint={
                        isEdit
                          ? undefined
                          : 'Guarantors are pre-filled from the latest surety form issue for this ticket. Add, edit or remove as needed.'
                      }
                    />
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
                              ? 'Loading subscriber…'
                              : values.prizedSubscriber || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.ticketNumber
                              ? `Ticket ${values.ticketNumber}${group ? ` · ${group.groupCode}` : ''}`
                              : 'Pick a group and ticket to load the issued surety form'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Guarantors</span>
                          <strong>{values.guarantors.length}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Verified</span>
                          <strong>{verified}</strong>
                        </div>
                      </div>
                      <div
                        className={`rc-side-stat rc-side-stat--wide ${
                          values.approvalDate ? 'is-green' : 'is-amber'
                        }`}
                      >
                        <span>Approval</span>
                        <strong>{values.approvalDate ? formatDate(values.approvalDate) : 'Pending'}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Group</dt>
                        <dd>{group ? `${group.groupCode} — ${group.groupName}` : '—'}</dd>
                        <dt>Ticket holder</dt>
                        <dd>{holder?.subscriberName || '—'}</dd>
                        <dt>Source issue</dt>
                        <dd>
                          {source.issueId
                            ? `#${source.issueId}`
                            : source.loaded
                              ? 'None found'
                              : '—'}
                        </dd>
                        <dt>Issued on</dt>
                        <dd>{formatDate(values.issueDate)}</dd>
                        <dt>Submitted on</dt>
                        <dd>{formatDate(values.submissionDate)}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Submission' : 'Save Submission'}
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
