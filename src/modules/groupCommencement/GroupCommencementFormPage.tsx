import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Calendar,
  CheckCircle2,
  FileText,
  Layers3,
  PlayCircle,
  Printer,
  Save,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { employeeApi, type EmployeeListItem } from '../../services/employeeService';
import {
  AUCTION_DAYS,
  applyGroupSnapshotToForm,
  buildGroupCommencementFormData,
  buildVerificationPayload,
  emptyGroupCommencementForm,
  groupCommencementApi,
  recordToGroupCommencementForm,
  resolveUploadUrl,
  type GroupCommencementFormValues,
  type GroupCommencementRecord,
} from '../../services/groupCommencementService';
import '../../styles/employee-form.css';

const LIST_PATH = '/chit-group/group-commencement';

type FormMode = 'create' | 'edit' | 'view';

type GroupCommencementFormPageProps = {
  mode: FormMode;
  commencementId?: number;
};

const schema = Yup.object({
  groupId: Yup.string().required('Chit group is required'),
  commencementDate: Yup.string().nullable(),
  firstAuctionDate: Yup.string()
    .nullable()
    .test(
      'auction-after-commencement',
      'First auction date cannot be before commencement date',
      function (value) {
        const commencementDate = this.parent.commencementDate as string;
        if (!value || !commencementDate) return true;
        return value >= commencementDate;
      }
    ),
  commencementVenue: Yup.string().max(255),
  commencementRemarks: Yup.string().nullable(),
});

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN');
};

const employeeLabel = (employee: EmployeeListItem) =>
  employee.fullName ||
  [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
  employee.employeeCode ||
  `Employee #${employee.userID}`;

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

export default function GroupCommencementFormPage({
  mode,
  commencementId,
}: GroupCommencementFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [record, setRecord] = useState<GroupCommencementRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Group Commencement'
      : mode === 'edit'
        ? 'Edit Group Commencement'
        : 'Add Group Commencement';

  const locked = record?.status === 'Commenced';
  const fieldsDisabled = readOnly || locked;

  const loadLookups = useCallback(async () => {
    try {
      const [groupResult, employeeResult, agentResult] = await Promise.all([
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        employeeApi.list({ page: 1, pageSize: 500 }),
        agentApi.list({ page: 1, pageSize: 500 }),
      ]);
      setGroups(groupResult.data);
      setEmployees(employeeResult.data);
      setAgents(agentResult.data);
    } catch {
      setGroups([]);
      setEmployees([]);
      setAgents([]);
    }
  }, []);

  const reloadRecord = useCallback(async (id: number) => {
    const data = await groupCommencementApi.get(id);
    setRecord(data);
    return data;
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !commencementId || Number.isNaN(commencementId)) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await groupCommencementApi.get(commencementId);
        if (cancelled) return;
        setRecord(data);
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(apiErrorMessage(err, 'Unable to load group commencement.'));
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [commencementId, isEdit]);

  const initialValues = useMemo(
    (): GroupCommencementFormValues =>
      record ? recordToGroupCommencementForm(record) : emptyGroupCommencementForm(),
    [record]
  );

  const handleGroupChange = async (
    groupId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    await setFieldValue('groupId', groupId);
    if (!groupId) {
      await setFieldValue('branchId', '');
      await setFieldValue('groupCode', '');
      await setFieldValue('branchName', '');
      await setFieldValue('chitValue', '');
      await setFieldValue('totalMembers', '');
      await setFieldValue('groupDurationMonths', '');
      await setFieldValue('psoId', '');
      await setFieldValue('psoNumber', '');
      await setFieldValue('fdrId', '');
      await setFieldValue('fdrNumber', '');
      return;
    }
    try {
      const snapshot = await groupCommencementApi.groupSnapshot(Number(groupId));
      await applyGroupSnapshotToForm(snapshot, setFieldValue);
    } catch {
      const listed = groups.find((group) => String(group.groupId) === groupId);
      if (listed) {
        await setFieldValue('branchId', String(listed.branchId));
        await setFieldValue('groupCode', listed.groupCode ?? '');
        await setFieldValue('branchName', listed.branchName ?? '');
        if (listed.totalChitValue != null) {
          await setFieldValue('chitValue', String(listed.totalChitValue));
        }
        if (listed.numberOfMembers != null) {
          await setFieldValue('totalMembers', String(listed.numberOfMembers));
        }
        if (listed.chitDurationMonths != null) {
          await setFieldValue('groupDurationMonths', String(listed.chitDurationMonths));
        }
      }
    }
  };

  const runAction = async (
    action: 'verify' | 'approve' | 'commence',
    values: GroupCommencementFormValues,
    setStatus: (message?: string) => void
  ) => {
    if (!commencementId) return;
    setActionBusy(action);
    setActionMessage(null);
    setStatus(undefined);
    try {
      if (action === 'verify') {
        await groupCommencementApi.verify(
          commencementId,
          buildVerificationPayload(values)
        );
        setActionMessage('Verification checklist saved.');
      } else if (action === 'approve') {
        if (!window.confirm('Approve this group commencement?')) return;
        await groupCommencementApi.approve(commencementId);
        setActionMessage('Group commencement approved.');
      } else {
        if (
          !window.confirm(
            'Commence this group? The chit group will be set to Active and edits will be locked.'
          )
        ) {
          return;
        }
        await groupCommencementApi.commence(commencementId);
        setActionMessage('Group commenced successfully.');
      }
      await reloadRecord(commencementId);
    } catch (err: unknown) {
      setStatus(apiErrorMessage(err, `Unable to ${action} group commencement.`));
    } finally {
      setActionBusy(null);
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading group commencement...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <FormPageHeader title={title} />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  const history = record?.history ?? [];
  const documents = record?.documents ?? [];
  const existingDocumentUrl = resolveUploadUrl(record?.documentFilePath);
  const canVerify = Boolean(commencementId) && !locked;
  const canApprove =
    Boolean(commencementId) &&
    !locked &&
    record?.status !== 'Approved' &&
    record?.status !== 'Commenced';
  const canCommence = Boolean(commencementId) && record?.status === 'Approved';

  return (
    <div className="emp-page">
      <FormPageHeader title={title} />
      <div className="role-table-wrap p-3">
        <Formik
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly || locked) return;
            try {
              const formData = buildGroupCommencementFormData(values);
              if (mode === 'edit' && commencementId) {
                await groupCommencementApi.update(commencementId, formData);
              } else {
                await groupCommencementApi.create(formData);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                apiErrorMessage(err, 'Unable to save group commencement.')
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status, setStatus }) => (
            <Form>
              {status && <div className="alert alert-danger py-2">{status}</div>}
              {actionMessage && (
                <div className="alert alert-success py-2">{actionMessage}</div>
              )}
              {locked && (
                <div className="alert alert-warning py-2">
                  This group has been commenced. Critical schedule and financial links are
                  locked.
                </div>
              )}

              <section className="branch-form-section">
                <h6 className="branch-form-section-title">A. Group Snapshot</h6>
                <FormSectionHint
                  icon={<Layers3 size={18} />}
                  subtitle="Select chit group to auto-fill PSO, FDR, and group details"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Commencement Code
                    </label>
                    <Field
                      name="commencementCode"
                      className="form-control"
                      placeholder="Auto CGM-YYYY-####"
                      disabled
                    />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label branch-form-label">
                      Chit Group <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      name="groupId"
                      className="form-select"
                      disabled={fieldsDisabled || mode === 'edit'}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void handleGroupChange(event.target.value, setFieldValue);
                      }}
                    >
                      <option value="">Select chit group</option>
                      {groups.map((group) => (
                        <option key={group.groupId} value={String(group.groupId)}>
                          {group.groupName} ({group.groupCode})
                        </option>
                      ))}
                    </Field>
                    <FieldError name="groupId" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Group Code</label>
                    <Field name="groupCode" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Branch</label>
                    <Field name="branchName" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Chit Value</label>
                    <Field name="chitValue" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Total Members</label>
                    <Field name="totalMembers" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Group Duration (months)</label>
                    <Field name="groupDurationMonths" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Enrolled Members</label>
                    <input
                      className="form-control"
                      value={record?.enrolledMembersCount ?? '-'}
                      disabled
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">PSO Number</label>
                    <Field name="psoNumber" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">FDR Number</label>
                    <Field name="fdrNumber" className="form-control" disabled />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <h6 className="branch-form-section-title">B. Commencement Schedule</h6>
                <FormSectionHint
                  icon={<Calendar size={18} />}
                  subtitle="Commencement and first auction schedule"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Commencement Date</label>
                    <Field
                      type="date"
                      name="commencementDate"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                    <FieldError name="commencementDate" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">First Auction Date</label>
                    <Field
                      type="date"
                      name="firstAuctionDate"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                    <FieldError name="firstAuctionDate" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Auction Day</label>
                    <Field
                      as="select"
                      name="auctionDay"
                      className="form-select"
                      disabled={fieldsDisabled}
                    >
                      <option value="">Select day</option>
                      {AUCTION_DAYS.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Auction Time</label>
                    <Field
                      type="time"
                      name="auctionTime"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label branch-form-label">Commencement Venue</label>
                    <Field
                      name="commencementVenue"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      First Installment Due Date
                    </label>
                    <Field
                      type="date"
                      name="firstInstallmentDueDate"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Collection Start Date</label>
                    <Field
                      type="date"
                      name="collectionStartDate"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <h6 className="branch-form-section-title">C. Assignment & Documents</h6>
                <FormSectionHint
                  icon={<Users size={18} />}
                  subtitle="Manager, agent, remarks and supporting document"
                />
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Group Manager</label>
                    <Field
                      as="select"
                      name="groupManagerId"
                      className="form-select"
                      disabled={fieldsDisabled}
                    >
                      <option value="">Select employee</option>
                      {employees.map((employee) => (
                        <option key={employee.userID} value={String(employee.userID)}>
                          {employeeLabel(employee)}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Assigned Agent</label>
                    <Field
                      as="select"
                      name="assignedAgentId"
                      className="form-select"
                      disabled={fieldsDisabled}
                    >
                      <option value="">Select agent</option>
                      {agents.map((agent) => (
                        <option key={agent.agentId} value={String(agent.agentId)}>
                          {agent.agentName} ({agent.agentCode})
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Commencement Document
                    </label>
                    <input
                      type="file"
                      className="form-control"
                      accept=".pdf,image/*"
                      disabled={fieldsDisabled}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const file = event.target.files?.[0] ?? null;
                        void setFieldValue('commencementDocument', file);
                      }}
                    />
                    {existingDocumentUrl ? (
                      <div className="mt-1">
                        <small className="text-muted d-block">
                          Current: {record?.documentFileName || 'Uploaded document'}
                        </small>
                        <a
                          href={existingDocumentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="small"
                        >
                          Download current document
                        </a>
                      </div>
                    ) : null}
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Remarks</label>
                    <Field
                      as="textarea"
                      name="commencementRemarks"
                      className="form-control"
                      rows={3}
                      disabled={fieldsDisabled}
                    />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <h6 className="branch-form-section-title">D. Verification Checklist</h6>
                <FormSectionHint
                  icon={<ShieldCheck size={18} />}
                  subtitle="Confirm PSO, FDR, enrollment and documents before approve/commence"
                />
                <div className="row g-3">
                  {(
                    [
                      ['psoVerified', 'PSO Verified'],
                      ['fdrVerified', 'FDR Verified'],
                      ['subscriberEnrollmentVerified', 'Subscriber Enrollment Verified'],
                      ['requiredDocumentsVerified', 'Required Documents Verified'],
                    ] as const
                  ).map(([name, label]) => (
                    <div className="col-md-6" key={name}>
                      <div className="form-check">
                        <Field
                          type="checkbox"
                          name={name}
                          className="form-check-input"
                          id={name}
                          disabled={fieldsDisabled}
                        />
                        <label className="form-check-label" htmlFor={name}>
                          {label}
                        </label>
                      </div>
                    </div>
                  ))}
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Verified By</label>
                    <Field
                      as="select"
                      name="verifiedBy"
                      className="form-select"
                      disabled={fieldsDisabled}
                    >
                      <option value="">Select user</option>
                      {employees.map((employee) => (
                        <option key={employee.userID} value={String(employee.userID)}>
                          {employeeLabel(employee)}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Verification Date</label>
                    <Field
                      type="date"
                      name="verificationDate"
                      className="form-control"
                      disabled={fieldsDisabled}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Verification Remarks
                    </label>
                    <Field
                      as="textarea"
                      name="verificationRemarks"
                      className="form-control"
                      rows={2}
                      disabled={fieldsDisabled}
                    />
                  </div>
                </div>
              </section>

              {documents.length > 0 && (
                <section className="branch-form-section mt-4">
                  <FormSectionHint
                    icon={<FileText size={18} />}
                    subtitle="Supporting documents"
                  />
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>File</th>
                          <th>Uploaded At</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {documents.map((doc) => {
                          const url = resolveUploadUrl(doc.filePath);
                          return (
                            <tr key={doc.docId}>
                              <td>{doc.fileName}</td>
                              <td>{formatDateTime(doc.uploadedAt)}</td>
                              <td className="text-end">
                                {url ? (
                                  <a href={url} target="_blank" rel="noreferrer">
                                    Open
                                  </a>
                                ) : (
                                  '-'
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {history.length > 0 && (
                <section className="branch-form-section mt-4">
                  <FormSectionHint icon={<FileText size={18} />} subtitle="Change history" />
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>When</th>
                          <th>Change</th>
                          <th>From</th>
                          <th>To</th>
                          <th>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((item) => (
                          <tr key={item.historyId}>
                            <td>{formatDateTime(item.changedAt)}</td>
                            <td>{item.changeType}</td>
                            <td>{item.fromStatus || '-'}</td>
                            <td>{item.toStatus || '-'}</td>
                            <td>{item.remarks || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <div className="d-flex flex-wrap justify-content-end gap-2 border-top pt-3 mt-3">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(LIST_PATH)}
                >
                  {readOnly ? 'Back' : 'Cancel'}
                </button>
                {readOnly && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => window.print()}
                  >
                    <Printer size={16} className="me-1" />
                    Print
                  </button>
                )}
                {canVerify && (
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    disabled={Boolean(actionBusy)}
                    onClick={() => void runAction('verify', values, setStatus)}
                  >
                    <ShieldCheck size={16} className="me-1" />
                    {actionBusy === 'verify' ? 'Verifying...' : 'Verify Documents'}
                  </button>
                )}
                {canApprove && (
                  <button
                    type="button"
                    className="btn btn-outline-success"
                    disabled={Boolean(actionBusy)}
                    onClick={() => void runAction('approve', values, setStatus)}
                  >
                    <CheckCircle2 size={16} className="me-1" />
                    {actionBusy === 'approve' ? 'Approving...' : 'Approve'}
                  </button>
                )}
                {canCommence && (
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={Boolean(actionBusy)}
                    onClick={() => void runAction('commence', values, setStatus)}
                  >
                    <PlayCircle size={16} className="me-1" />
                    {actionBusy === 'commence' ? 'Commencing...' : 'Commence Group'}
                  </button>
                )}
                {!readOnly && !locked && (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : 'Save'}
                  </button>
                )}
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}

function FormPageHeader({ title }: { title: string }) {
  return (
    <div className="emp-page-header mb-3">
      <div>
        <Link to={LIST_PATH} className="text-decoration-none small text-muted">
          ← Back to group commencement
        </Link>
        <h2 className="h4 mb-0 mt-1">{title}</h2>
      </div>
    </div>
  );
}

function FormSectionHint({ icon, subtitle }: { icon: ReactNode; subtitle: string }) {
  return (
    <div className="d-flex align-items-center gap-2 mb-3">
      <span className="text-primary">{icon}</span>
      <p className="text-muted small mb-0">{subtitle}</p>
    </div>
  );
}
