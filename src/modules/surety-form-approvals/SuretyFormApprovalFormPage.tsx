/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form approval form page for the surety form approvals.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  CalendarCheck,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Ticket,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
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
import { guarantorApi, type GuarantorListRecord } from '../../services/guarantorService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import type { SuretyGuarantorLine } from '../../services/suretyFormIssueService';
import {
  buildSuretyFormApprovalPayload,
  emptySuretyFormApprovalForm,
  recordToSuretyFormApprovalForm,
  suretyFormApprovalApi,
  type SuretyFormApprovalFormValues,
} from '../../services/suretyFormApprovalService';
import '../../styles/member-receipt.css';
import { todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/guarantors/surety-forms-approval-entry-list';
const NAME_MAX = 180;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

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
  submissionDate: notFuture('Submission date').test(
    'after-issue',
    'Submission date cannot be before the issue date',
    function (value) {
      const issued = this.parent.issueDate as string;
      return !value || !issued || value >= issued;
    }
  ),
  approvalDate: notFuture('Approval date')
    .required('Approval date is required')
    .test('after-submission', 'Approval date cannot be before the submission date', function (value) {
      const submitted = this.parent.submissionDate as string;
      return !value || !submitted || value >= submitted;
    }),
  guarantors: Yup.array().min(1, 'Add at least one guarantor'),
});

const createSchema = editSchema.shape({
  prizedSubscriber: Yup.string()
    .trim()
    .required('Subscriber could not be loaded for this ticket'),
});

const clearedPreview = {
  prizedSubscriber: '',
  issueDate: '',
  submissionDate: '',
};

const clearedLine = { guarantorId: '', guarantorName: '', verifiedDate: '' };

/*
 * This function is used to define the SuretyFormApprovalFormPage type.
*/
export default function SuretyFormApprovalFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const approvalId = id ? Number(id) : null;
  const isEdit = approvalId !== null && !Number.isNaN(approvalId);

  const [initialValues, setInitialValues] = useState<SuretyFormApprovalFormValues>(
    emptySuretyFormApprovalForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [hasSubmission, setHasSubmission] = useState(false);
  const [guarantorHits, setGuarantorHits] = useState<GuarantorListRecord[]>([]);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [lineError, setLineError] = useState<string | null>(null);
  const searchTimer = useRef<number | undefined>(undefined);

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
    if (!isEdit || approvalId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suretyFormApprovalApi.get(approvalId);
        if (cancelled) return;
        const form = recordToSuretyFormApprovalForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load approval.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, approvalId, loadTickets]);

  useEffect(() => () => window.clearTimeout(searchTimer.current), []);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    patch: (next: Partial<SuretyFormApprovalFormValues>) => void,
    replaceGuarantors: boolean
  ) => {
    setPreviewError(null);
    setHasSubmission(false);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    setLoadingPreview(true);
    try {
      const preview = await suretyFormApprovalApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      const submitted = Boolean(preview.sourceSubmissionId);
      setHasSubmission(submitted);
      if (!submitted && !isEdit) {
        setPreviewError(
          'No surety form submission found for this ticket. Enter the Surety Form Submission first.'
        );
      }
      patch({
        prizedSubscriber: (preview.prizedSubscriber as string) || '',
        issueDate: (preview.issueDate as string) || '',
        submissionDate: (preview.submissionDate as string) || '',
        ...(replaceGuarantors && Array.isArray(preview.guarantors)
          ? { guarantors: preview.guarantors as SuretyGuarantorLine[] }
          : {}),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load approval preview.'));
      patch(clearedPreview);
    } finally {
      setLoadingPreview(false);
    }
  };

  const searchGuarantors = (search: string) => {
    window.clearTimeout(searchTimer.current);
    if (!search.trim()) {
      setGuarantorHits([]);
      return;
    }
    searchTimer.current = window.setTimeout(async () => {
      try {
        const result = await guarantorApi.list({ search: search.trim(), page: 1, pageSize: 15 });
        setGuarantorHits(result.data ?? []);
      } catch {
        setGuarantorHits([]);
      }
    }, 250);
  };

  const resetLineState = () => {
    setEditIndex(null);
    setLineError(null);
    setGuarantorHits([]);
  };

  const resetLineInputs = (patch: (next: Partial<SuretyFormApprovalFormValues>) => void) => {
    patch(clearedLine);
    resetLineState();
  };

  const addGuarantorLine = (
    values: SuretyFormApprovalFormValues,
    patch: (next: Partial<SuretyFormApprovalFormValues>) => void
  ) => {
    const name = values.guarantorName.trim();
    if (!name) {
      setLineError('Enter or pick a guarantor name.');
      return;
    }
    if (name.length > NAME_MAX) {
      setLineError(`Guarantor name must be at most ${NAME_MAX} characters.`);
      return;
    }
    if (values.verifiedDate && values.verifiedDate > todayIso()) {
      setLineError('Verify date cannot be in the future.');
      return;
    }
    const duplicate = values.guarantors.some(
      (row, index) =>
        index !== editIndex &&
        (values.guarantorId
          ? row.guarantorId === Number(values.guarantorId)
          : row.guarantorName.trim().toLowerCase() === name.toLowerCase())
    );
    if (duplicate) {
      setLineError(`${name} is already in the guarantor list.`);
      return;
    }
    const line: SuretyGuarantorLine = {
      guarantorId: values.guarantorId ? Number(values.guarantorId) : null,
      guarantorName: name,
      verifiedDate: values.verifiedDate || null,
      sortOrder: values.guarantors.length + 1,
    };
    const next = [...values.guarantors];
    if (editIndex !== null && editIndex >= 0 && editIndex < next.length) {
      next[editIndex] = { ...next[editIndex], ...line, sortOrder: next[editIndex].sortOrder };
    } else {
      next.push(line);
    }
    patch({ guarantors: next, ...clearedLine });
    resetLineState();
  };

  const handleSubmit = async (
    values: SuretyFormApprovalFormValues,
    helpers: FormikHelpers<SuretyFormApprovalFormValues>
  ) => {
    helpers.setStatus(null);
    if (!isEdit && !hasSubmission) {
      helpers.setStatus(
        'No surety form submission found for this ticket. Enter the Surety Form Submission first.'
      );
      helpers.setSubmitting(false);
      return;
    }
    try {
      const payload = buildSuretyFormApprovalPayload(values);
      if (isEdit && approvalId) {
        await suretyFormApprovalApi.update(approvalId, payload);
        navigate(LIST_PATH, { state: { flash: 'Surety form approval updated successfully.' } });
        return;
      }
      await suretyFormApprovalApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Surety form approval saved for ${values.prizedSubscriber}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save approval.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ShieldCheck size={18} />}
      title={isEdit ? 'Edit P.S. Surety Form Approval' : 'New P.S. Surety Form Approval'}
      subtitle="Transactions → Guarantors → Surety Forms Approval Entry"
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
          {({ values, errors, touched, submitCount, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof SuretyFormApprovalFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuretyFormApprovalFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const verifiedCount = values.guarantors.filter((row) => row.verifiedDate).length;
            const group = allGroups.find((item) => String(item.groupId) === values.groupId);
            const branch = branches.find((item) => String(item.branchID) === values.branchId);
            const guarantorsError =
              submitCount > 0 && typeof errors.guarantors === 'string' ? errors.guarantors : null;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Chit Reference">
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
                                ...clearedPreview,
                              });
                              setTickets([]);
                              setPreviewError(null);
                            }}
                          >
                            <option value="">Select branch</option>
                            {branches.map((item) => (
                              <option key={item.branchID} value={String(item.branchID)}>
                                {item.branchName}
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
                              patch({ groupId, ticketNumber: '', ...clearedPreview });
                              setPreviewError(null);
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'Select group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((item) => (
                              <option key={item.groupId} value={String(item.groupId)}>
                                {item.groupCode} — {item.groupName}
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
                            className={`form-select${invalid('ticketNumber') || invalid('prizedSubscriber')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              patch({ ticketNumber, ...clearedPreview });
                              void loadPreview(
                                values.branchId,
                                values.groupId,
                                ticketNumber,
                                patch,
                                !isEdit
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
                          {values.ticketNumber && !loadingPreview ? (
                            <MasterFieldError name="prizedSubscriber" />
                          ) : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<CalendarCheck size={15} />}
                      title="Approval Details"
                      hint="Issue and submission dates are filled from the latest surety form submission for this ticket."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="issueDate">Issue Date</ReqLabel>
                          <Field
                            id="issueDate"
                            name="issueDate"
                            type="date"
                            readOnly
                            tabIndex={-1}
                            className="form-control"
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="submissionDate">Submission Date</ReqLabel>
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
                          <ReqLabel required htmlFor="approvalDate">Approval Date</ReqLabel>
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

                    <MasterSection
                      icon={<Users size={15} />}
                      title="Guarantors"
                      hint="Search the guarantor master or type a name, then add it to the list."
                    >
                      <div className="row g-2 g-md-3 align-items-end">
                        <div className="col-12 col-md-7 position-relative">
                          <ReqLabel htmlFor="guarantorName">Guarantor</ReqLabel>
                          <Field
                            id="guarantorName"
                            name="guarantorName"
                            autoComplete="off"
                            maxLength={NAME_MAX}
                            placeholder="Search guarantor by name"
                            className={`form-control${lineError ? ' is-invalid' : ''}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              patch({ guarantorName: event.target.value, guarantorId: '' });
                              setLineError(null);
                              searchGuarantors(event.target.value);
                            }}
                          />
                          {guarantorHits.length ? (
                            <div
                              className="list-group position-absolute w-100 mt-1 shadow-sm"
                              style={{ zIndex: 20, maxHeight: 240, overflowY: 'auto' }}
                            >
                              {guarantorHits.map((hit) => (
                                <button
                                  key={hit.guarantorId}
                                  type="button"
                                  className="list-group-item list-group-item-action py-1 small"
                                  onClick={() => {
                                    patch({
                                      guarantorId: String(hit.guarantorId),
                                      guarantorName: hit.guarantorName || '',
                                    });
                                    setGuarantorHits([]);
                                  }}
                                >
                                  <span className="fw-semibold">{hit.guarantorName}</span>
                                  {hit.guarantorCode || hit.mobileNumber ? (
                                    <span className="text-muted">
                                      {' '}
                                      · {[hit.guarantorCode, hit.mobileNumber].filter(Boolean).join(' · ')}
                                    </span>
                                  ) : null}
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </div>
                        <div className="col-12 col-md-5">
                          <ReqLabel htmlFor="verifiedDate">Verify Date</ReqLabel>
                          <Field
                            id="verifiedDate"
                            name="verifiedDate"
                            type="date"
                            max={todayIso()}
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              patch({ verifiedDate: event.target.value });
                              setLineError(null);
                            }}
                          />
                        </div>
                        {lineError ? (
                          <div className="col-12 mt-1">
                            <div className="gr-field-error">{lineError}</div>
                          </div>
                        ) : null}
                        <div className="col-12 d-flex flex-wrap justify-content-end gap-2">
                          <button
                            type="button"
                            className="sc-btn sc-btn--soft-primary"
                            onClick={() => addGuarantorLine(values, patch)}
                          >
                            {editIndex !== null ? <Pencil size={15} /> : <Plus size={15} />}
                            {editIndex !== null ? 'Update Surety' : 'Add Surety'}
                          </button>
                          <button
                            type="button"
                            className="sc-btn sc-btn--ghost"
                            onClick={() => resetLineInputs(patch)}
                          >
                            <RotateCcw size={15} />
                            Clear
                          </button>
                        </div>
                      </div>

                      <div className="cg-table-wrap rc-lines-wrap mt-3">
                        <table className="cg-table enr-table rc-lines-table" style={{ minWidth: 0 }}>
                          <thead>
                            <tr>
                              <th className="is-center">#</th>
                              <th>Guarantor</th>
                              <th>Verified Date</th>
                              <th className="is-center">Edit</th>
                              <th className="is-center">Remove</th>
                            </tr>
                          </thead>
                          <tbody>
                            {!values.guarantors.length ? (
                              <tr className={guarantorsError ? 'rc-line-error' : undefined}>
                                <td colSpan={5} className="cg-table-state">
                                  No guarantors added yet.
                                </td>
                              </tr>
                            ) : (
                              values.guarantors.map((row, index) => (
                                <tr
                                  key={`${row.guarantorName}-${index}`}
                                  className={editIndex === index ? 'table-active' : undefined}
                                >
                                  <td className="is-center">{index + 1}</td>
                                  <td className="fw-semibold">{row.guarantorName}</td>
                                  <td>{formatDate(row.verifiedDate)}</td>
                                  <td className="is-center">
                                    <button
                                      type="button"
                                      className="cg-action-btn is-edit"
                                      title="Edit guarantor"
                                      onClick={() => {
                                        setEditIndex(index);
                                        setLineError(null);
                                        patch({
                                          guarantorId: row.guarantorId ? String(row.guarantorId) : '',
                                          guarantorName: row.guarantorName,
                                          verifiedDate: row.verifiedDate || '',
                                        });
                                      }}
                                    >
                                      <Pencil size={14} />
                                    </button>
                                  </td>
                                  <td className="is-center">
                                    <button
                                      type="button"
                                      className="cg-action-btn is-close"
                                      title="Remove guarantor"
                                      onClick={() => {
                                        const guarantors = values.guarantors.filter((_, i) => i !== index);
                                        if (editIndex === index) {
                                          patch({ guarantors, ...clearedLine });
                                          resetLineState();
                                          return;
                                        }
                                        patch({ guarantors });
                                        if (editIndex !== null && editIndex > index)
                                          setEditIndex(editIndex - 1);
                                      }}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      {guarantorsError ? <div className="gr-field-error">{guarantorsError}</div> : null}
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
                              ? 'Loading subscriber…'
                              : values.prizedSubscriber || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.ticketNumber
                              ? `${group?.groupCode || 'Group'} · Ticket ${values.ticketNumber}`
                              : 'Pick a group and ticket to load the prized subscriber'}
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
                          <strong>{verifiedCount}</strong>
                        </div>
                      </div>
                      <div
                        className={`rc-side-stat rc-side-stat--wide ${
                          values.guarantors.length - verifiedCount > 0 ? 'is-amber' : 'is-green'
                        }`}
                      >
                        <span>Pending verification</span>
                        <strong>{values.guarantors.length - verifiedCount}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Branch</dt>
                        <dd>{branch?.branchName || '—'}</dd>
                        <dt>Group</dt>
                        <dd>{group ? `${group.groupCode} — ${group.groupName}` : '—'}</dd>
                        <dt>Issued on</dt>
                        <dd>{formatDate(values.issueDate)}</dd>
                        <dt>Submitted on</dt>
                        <dd>{formatDate(values.submissionDate)}</dd>
                        <dt>Approval date</dt>
                        <dd>{formatDate(values.approvalDate)}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Approval' : 'Save Approval'}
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
