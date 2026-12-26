/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group commencement form page.
 */
import { Formik, Form, Field } from 'formik';
import {
  Calendar,
  CheckCircle2,
  FileText,
  Flag,
  History,
  Layers3,
  List,
  Loader2,
  PlayCircle,
  Printer,
  Save,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEntryPermission } from '../../permissions/useEntryPermission';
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
import { FileUploadField, StatusValue, notifyError, notifySuccess } from '../../components/ui';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import '../../styles/chit-group-entry.css';
import '../../styles/commencement-entry.css';

const LIST_PATH = '/chit-group/group-commencement';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the GroupCommencementFormPageProps type.
*/
type GroupCommencementFormPageProps = {
  mode: FormMode;
  commencementId?: number;
};

const toDisplayDate = (iso: string) => {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
};

const fromDisplayDate = (text: string) => {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return '';
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

const validationMessage = (errors: Record<string, unknown>) =>
  Object.values(errors)
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .join('. ');

function DateBox({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (iso: string) => void;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(toDisplayDate(value));

  useEffect(() => {
    setText(toDisplayDate(value));
  }, [value]);

  const commit = (next: string) => {
    setText(next);
    const iso = fromDisplayDate(next);
    if (iso || next.trim() === '') onChange(iso);
  };

  return (
    <span className="cg-entry-date">
      <input
        type="text"
        value={text}
        placeholder="DD/MM/YYYY"
        disabled={disabled}
        onChange={(event) => commit(event.target.value)}
      />
      <button
        type="button"
        className="cg-entry-cal"
        disabled={disabled}
        aria-label="Choose date"
        onClick={() => pickerRef.current?.showPicker?.()}
      >
        <Calendar size={14} />
      </button>
      <input
        ref={pickerRef}
        type="date"
        value={value}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}

function EntryRow({
  label,
  required,
  check,
  children,
}: {
  label: string;
  required?: boolean;
  check?: boolean;
  children: ReactNode;
}) {
  const row = (
    <>
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className={`cg-entry-control${check ? ' is-check' : ''}`}>{children}</span>
    </>
  );

  if (check) {
    return <div className="cg-entry-row">{row}</div>;
  }

  return <label className="cg-entry-row">{row}</label>;
}

/*
 * This function is used to define the CommencementDocumentField type.
*/
function CommencementDocumentField({
  readOnly,
  selectedFile,
  existingFileName,
  existingDocumentUrl,
  existingRemoved,
  onFileChange,
  onRemoveExisting,
}: {
  readOnly: boolean;
  selectedFile: File | null;
  existingFileName?: string | null;
  existingDocumentUrl: string | null;
  existingRemoved: boolean;
  onFileChange: (file: File | null) => void;
  onRemoveExisting: () => void;
}) {
  return (
    <FileUploadField
      accept=".pdf,image/*,.png,.jpg,.jpeg,.jfif,.webp"
      readOnly={readOnly}
      file={selectedFile}
      existingFileName={existingFileName}
      existingUrl={existingDocumentUrl}
      existingRemoved={existingRemoved}
      emptyLabel="No document chosen"
      onFileChange={onFileChange}
      onRemoveExisting={onRemoveExisting}
    />
  );
}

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

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

/*
 * This function is used to define the formatDateTime type.
*/
const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN');
};

/*
 * This function is used to define the employeeLabel type.
*/
const employeeLabel = (employee: EmployeeListItem) =>
  employee.fullName ||
  [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
  employee.employeeCode ||
  `Employee #${employee.userID}`;

/*
 * This function is used to define the GroupCommencementFormPage type.
*/
export default function GroupCommencementFormPage({
  mode,
  commencementId,
}: GroupCommencementFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave, canEdit } = useEntryPermission(mode === 'edit');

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
      ? 'VIEW GROUP COMMENCEMENT'
      : mode === 'edit'
        ? 'EDIT GROUP COMMENCEMENT'
        : 'ADD GROUP COMMENCEMENT';
  const uniqueCode = useEntryUniqueCode(
    mode === 'create' ? 'commencement' : undefined,
    record?.commencementCode
  );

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
        notifySuccess('Verification checklist saved.');
      } else if (action === 'approve') {
        if (!window.confirm('Approve this group commencement?')) return;
        await groupCommencementApi.approve(commencementId);
        setActionMessage('Group commencement approved.');
        notifySuccess('Group commencement approved.');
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
        notifySuccess('Group commenced successfully.');
      }
      await reloadRecord(commencementId);
    } catch (err: unknown) {
      const message = apiErrorMessage(err, `Unable to ${action} group commencement.`);
      setStatus(message);
      notifyError('Action failed', message);
    } finally {
      setActionBusy(null);
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="cg-entry-page commencement-entry-page">
        <p className="mb-0">Loading group commencement...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page commencement-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  const history = record?.history ?? [];
  const documents = record?.documents ?? [];
  const existingDocumentUrl = resolveUploadUrl(record?.documentFilePath);
  const canVerify = canEdit && Boolean(commencementId) && !locked;
  const canApprove =
    canEdit &&
    Boolean(commencementId) &&
    !locked &&
    record?.status !== 'Approved' &&
    record?.status !== 'Commenced';
  const canCommence = canEdit && Boolean(commencementId) && record?.status === 'Approved';

  return (
    <div className="cg-entry-page commencement-entry-page">
      <Formik
        initialValues={initialValues}
        validationSchema={schema}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={async (values, helpers) => {
          if (readOnly || locked) return;
          try {
            const formData = buildGroupCommencementFormData({
              ...values,
              commencementCode: values.commencementCode || uniqueCode.code,
            });
            if (mode === 'edit' && commencementId) {
              await groupCommencementApi.update(commencementId, formData);
            } else {
              await groupCommencementApi.create(formData);
            }
            notifySuccess('Group commencement saved successfully.');
            navigate(LIST_PATH);
          } catch (err: unknown) {
            const message = apiErrorMessage(err, 'Unable to save group commencement.');
            helpers.setStatus(message);
            notifyError('Save failed', message);
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, errors, submitCount, setStatus }) => {
          const formError = submitCount > 0 ? validationMessage(errors) : '';
          const alertMessage = formError || status;
          return (
            <Form className="cg-entry-form">
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Flag size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  label="Commencement Code"
                  value={record?.commencementCode || values.commencementCode || uniqueCode.code}
                />
              </div>

              {alertMessage ? <div className="cg-entry-alert">{alertMessage}</div> : null}
              {actionMessage ? (
                <div className="cg-entry-alert cg-entry-alert--ok">{actionMessage}</div>
              ) : null}
              {locked ? (
                <div className="cg-entry-alert cg-entry-alert--warn">
                  This group has been commenced. Critical schedule and financial links are locked.
                </div>
              ) : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Layers3 size={15} aria-hidden="true" />
                  Group Snapshot
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Chit Group" required>
                      <Field
                        as="select"
                        name="groupId"
                        disabled={fieldsDisabled || mode === 'edit'}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void handleGroupChange(event.target.value, setFieldValue);
                        }}
                      >
                        <option value="">Select chit group</option>
                        {groups.map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupCode ? `${group.groupCode} — ` : ''}
                            {group.groupName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Group Code">
                      <Field type="text" name="groupCode" disabled />
                    </EntryRow>
                    <EntryRow label="Branch">
                      <Field type="text" name="branchName" disabled />
                    </EntryRow>
                    <EntryRow label="Chit Value">
                      <Field type="text" name="chitValue" className="is-amount" disabled />
                    </EntryRow>
                    <EntryRow label="Total Members">
                      <Field type="text" name="totalMembers" disabled />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Group Duration">
                      <Field type="text" name="groupDurationMonths" disabled />
                    </EntryRow>
                    <EntryRow label="Enrolled Members">
                      <input
                        type="text"
                        value={record?.enrolledMembersCount ?? '-'}
                        disabled
                        readOnly
                      />
                    </EntryRow>
                    <EntryRow label="PSO Number">
                      <Field type="text" name="psoNumber" disabled />
                    </EntryRow>
                    <EntryRow label="FDR Number">
                      <Field type="text" name="fdrNumber" disabled />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Calendar size={15} aria-hidden="true" />
                  Commencement Schedule
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Commencement Date">
                      <DateBox
                        value={values.commencementDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('commencementDate', iso);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="First Auction Date">
                      <DateBox
                        value={values.firstAuctionDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('firstAuctionDate', iso);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Auction Day">
                      <Field as="select" name="auctionDay" disabled={fieldsDisabled}>
                        <option value="">Select day</option>
                        {AUCTION_DAYS.map((day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Auction Time">
                      <Field
                        type="text"
                        name="auctionTime"
                        placeholder="HH:MM"
                        disabled={fieldsDisabled}
                      />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Commencement Venue">
                      <Field type="text" name="commencementVenue" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="First Installment Due">
                      <DateBox
                        value={values.firstInstallmentDueDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('firstInstallmentDueDate', iso);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Collection Start Date">
                      <DateBox
                        value={values.collectionStartDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('collectionStartDate', iso);
                        }}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Users size={15} aria-hidden="true" />
                  Assignment And Documents
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Group Manager">
                      <Field as="select" name="groupManagerId" disabled={fieldsDisabled}>
                        <option value="">Select employee</option>
                        {employees.map((employee) => (
                          <option key={employee.userID} value={String(employee.userID)}>
                            {employeeLabel(employee)}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Assigned Agent">
                      <Field as="select" name="assignedAgentId" disabled={fieldsDisabled}>
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentName} ({agent.agentCode})
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Document">
                      <CommencementDocumentField
                        readOnly={fieldsDisabled}
                        selectedFile={values.commencementDocument}
                        existingFileName={record?.documentFileName}
                        existingDocumentUrl={existingDocumentUrl}
                        existingRemoved={values.removeDocument}
                        onFileChange={(file) => {
                          void setFieldValue('commencementDocument', file);
                          if (file) void setFieldValue('removeDocument', false);
                        }}
                        onRemoveExisting={() => {
                          void setFieldValue('commencementDocument', null);
                          void setFieldValue('removeDocument', true);
                        }}
                      />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Remarks">
                      <Field
                        as="textarea"
                        name="commencementRemarks"
                        rows={3}
                        disabled={fieldsDisabled}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <ShieldCheck size={15} aria-hidden="true" />
                  Verification Checklist
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    {(
                      [
                        ['psoVerified', 'PSO Verified'],
                        ['fdrVerified', 'FDR Verified'],
                        ['subscriberEnrollmentVerified', 'Enrollment Verified'],
                        ['requiredDocumentsVerified', 'Documents Verified'],
                      ] as const
                    ).map(([name, label]) => (
                      <EntryRow key={name} label={label} check>
                        <label className="cg-entry-check">
                          <Field type="checkbox" name={name} disabled={fieldsDisabled} />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">{values[name] ? 'Yes' : 'No'}</span>
                        </label>
                      </EntryRow>
                    ))}
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Verified By">
                      <Field as="select" name="verifiedBy" disabled={fieldsDisabled}>
                        <option value="">Select user</option>
                        {employees.map((employee) => (
                          <option key={employee.userID} value={String(employee.userID)}>
                            {employeeLabel(employee)}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Verification Date">
                      <DateBox
                        value={values.verificationDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('verificationDate', iso);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Verification Remarks">
                      <Field
                        as="textarea"
                        name="verificationRemarks"
                        rows={2}
                        disabled={fieldsDisabled}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              {documents.length > 0 ? (
                <section>
                  <h3 className="cg-entry-section-head">
                    <FileText size={15} aria-hidden="true" />
                    Supporting Documents
                  </h3>
                  <div className="commencement-entry-history">
                    <table>
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                          <th>File</th>
                          <th>Uploaded At</th>
                          <th>Open</th>
                        </tr>
                      </thead>
                      <tbody>
                        {documents.map((doc, index) => {
                          const url = resolveUploadUrl(doc.filePath);
                          return (
                            <tr key={doc.docId}>
                              <td className="is-center">{index + 1}</td>
                              <td>{doc.fileName}</td>
                              <td>{formatDateTime(doc.uploadedAt)}</td>
                              <td>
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
              ) : null}

              {history.length > 0 ? (
                <section>
                  <h3 className="cg-entry-section-head">
                    <History size={15} aria-hidden="true" />
                    Change History
                  </h3>
                  <div className="commencement-entry-history">
                    <table>
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                          <th>When</th>
                          <th>Change</th>
                          <th>From</th>
                          <th>To</th>
                          <th>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((item, index) => (
                          <tr key={item.historyId}>
                            <td className="is-center">{index + 1}</td>
                            <td>{formatDateTime(item.changedAt)}</td>
                            <td>{item.changeType}</td>
                            <td><StatusValue value={item.fromStatus} /></td>
                            <td><StatusValue value={item.toStatus} /></td>
                            <td>{item.remarks || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}

              <div className="cg-entry-actions">
                <div className="cg-entry-buttons">
                  {!readOnly && !locked && canSave ? (
                    <button type="submit" className="cg-entry-save" disabled={isSubmitting}>
                      {isSubmitting ? <Loader2 size={14} className="cg-entry-spin" /> : <Save size={14} />}
                      {isSubmitting ? 'Saving' : 'Save'}
                    </button>
                  ) : null}
                  {canVerify ? (
                    <button
                      type="button"
                      className="cg-entry-action"
                      disabled={Boolean(actionBusy)}
                      onClick={() => void runAction('verify', values, setStatus)}
                    >
                      <ShieldCheck size={14} />
                      {actionBusy === 'verify' ? 'Verifying' : 'Verify'}
                    </button>
                  ) : null}
                  {canApprove ? (
                    <button
                      type="button"
                      className="cg-entry-action"
                      disabled={Boolean(actionBusy)}
                      onClick={() => void runAction('approve', values, setStatus)}
                    >
                      <CheckCircle2 size={14} />
                      {actionBusy === 'approve' ? 'Approving' : 'Approve'}
                    </button>
                  ) : null}
                  {canCommence ? (
                    <button
                      type="button"
                      className="cg-entry-save"
                      disabled={Boolean(actionBusy)}
                      onClick={() => void runAction('commence', values, setStatus)}
                    >
                      <PlayCircle size={14} />
                      {actionBusy === 'commence' ? 'Commencing' : 'Commence'}
                    </button>
                  ) : null}
                  {readOnly ? (
                    <button type="button" className="cg-entry-action" onClick={() => window.print()}>
                      <Printer size={14} />
                      Print
                    </button>
                  ) : null}
                  <button type="button" className="cg-entry-cancel" onClick={() => navigate(LIST_PATH)}>
                    <X size={14} />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
                    <List size={14} />
                    Go To List
                  </button>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
