/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group subscriber form page for the group subscribers.
 */
import { Formik, Form, Field } from 'formik';
import {
  Calendar,
  History,
  Layers3,
  List,
  Loader2,
  Save,
  Shield,
  Ticket,
  UserPlus,
  UserRound,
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
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { areaApi, type AreaRecord } from '../../services/areaService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { guarantorApi, type GuarantorListRecord } from '../../services/guarantorService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import {
  GUARANTOR_VERIFICATION_STATUSES,
  KYC_STATUSES,
  applyGroupSummaryToForm,
  buildGroupSubscriberFormData,
  emptyGroupSubscriberForm,
  groupSubscriberApi,
  recordToGroupSubscriberForm,
  resolveUploadUrl,
  type GroupSubscriberFormValues,
  type GroupSubscriberRecord,
  type GroupSummary,
} from '../../services/groupSubscriberService';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { FileUploadField, StatusValue } from '../../components/ui';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import '../../styles/chit-group-entry.css';
import '../../styles/subscriber-entry.css';

const LIST_PATH = '/chit-group/group-subscribers';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the GroupSubscriberFormPageProps type.
*/
type GroupSubscriberFormPageProps = {
  mode: FormMode;
  groupMemberId?: number;
};

const schema = Yup.object({
  groupId: Yup.string().required('Chit group is required'),
  memberId: Yup.string().required('Subscriber is required'),
  ticketNumber: Yup.string().trim().required('Ticket number is required'),
  enrollmentDate: Yup.string().required('Enrollment date is required'),
  subscriptionAmount: Yup.number()
    .typeError('Enter subscription amount')
    .required('Subscription amount is required')
    .moreThan(0, 'Subscription amount must be greater than 0'),
  firstInstallmentDueDate: Yup.string().nullable(),
  enrollmentFee: Yup.number()
    .transform((value, original) => (original === '' || original === null ? undefined : value))
    .typeError('Enter a valid fee')
    .nullable()
    .notRequired()
    .min(0, 'Fee cannot be negative'),
  kycStatus: Yup.string().oneOf([...KYC_STATUSES]).required('KYC status is required'),
  guarantorVerificationStatus: Yup.string().oneOf([
    ...GUARANTOR_VERIFICATION_STATUSES,
  ]),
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

const toDisplayDate = (iso: string) => {
  const match = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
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

/*
 * This function is used to define the DateBox type.
*/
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
  const isoValue = String(value || '').slice(0, 10);
  const [text, setText] = useState(toDisplayDate(isoValue));

  useEffect(() => {
    setText(toDisplayDate(isoValue));
  }, [isoValue]);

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
        value={isoValue}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}

/*
 * This function is used to define the EntryRow type.
*/
function EntryRow({
  label,
  required,
  wide,
  children,
}: {
  label: string;
  required?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className={`cg-entry-control${wide ? ' is-wide' : ''}`}>{children}</span>
    </label>
  );
}

/*
 * This function is used to define the GroupSubscriberFormPage type.
*/
export default function GroupSubscriberFormPage({
  mode,
  groupMemberId,
}: GroupSubscriberFormPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryGroupId = searchParams.get('groupId') || '';
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');

  const [record, setRecord] = useState<GroupSubscriberRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [members, setMembers] = useState<MemberListRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [guarantors, setGuarantors] = useState<GuarantorListRecord[]>([]);
  const [areas, setAreas] = useState<AreaRecord[]>([]);
  const [groupSummary, setGroupSummary] = useState<GroupSummary | null>(null);
  const [prefillGroupId] = useState(queryGroupId);
  const [ticketOptions, setTicketOptions] = useState<string[]>([]);
  const uniqueCode = useEntryUniqueCode(
    mode === 'create' ? 'enrollment' : undefined,
    record?.enrollmentCode
  );

  const title =
    mode === 'view'
      ? 'VIEW GROUP SUBSCRIBER'
      : mode === 'edit'
        ? 'EDIT GROUP SUBSCRIBER'
        : 'ADD GROUP SUBSCRIBER';

  const locked = record?.memberStatus === 'Withdrawn';
  const fieldsDisabled = readOnly || locked;

  const loadLookups = useCallback(async () => {
    try {
      const [groupResult, memberResult, agentResult, guarantorResult, areaResult] =
        await Promise.all([
          chitGroupApi.list({ page: 1, pageSize: 500 }),
          memberApi.list({ page: 1, pageSize: 500, status: 'Active' }),
          agentApi.list({ page: 1, pageSize: 500 }),
          guarantorApi.list({ page: 1, pageSize: 500 }),
          areaApi.list({ page: 1, pageSize: 500 }),
        ]);
      setGroups(groupResult.data);
      setMembers(memberResult.data);
      setAgents(agentResult.data);
      setGuarantors(guarantorResult.data);
      setAreas(areaResult.data);
    } catch {
      setGroups([]);
      setMembers([]);
      setAgents([]);
      setGuarantors([]);
      setAreas([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !groupMemberId || Number.isNaN(groupMemberId)) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await groupSubscriberApi.get(groupMemberId);
        if (cancelled) return;
        setRecord(data);
        if (data.groupId) {
          try {
            const summary = await groupSubscriberApi.groupSummary(data.groupId);
            if (!cancelled) {
              setGroupSummary(summary);
              const tickets = [...(summary.availableTicketNumbers ?? [])];
              if (data.ticketNumber && !tickets.includes(data.ticketNumber)) {
                tickets.unshift(data.ticketNumber);
              }
              setTicketOptions(tickets);
            }
          } catch {
            if (data.ticketNumber) setTicketOptions([data.ticketNumber]);
          }
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(apiErrorMessage(err, 'Unable to load group subscriber.'));
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [groupMemberId, isEdit]);

  useEffect(() => {
    if (mode !== 'create' || !prefillGroupId || record) return;
    let cancelled = false;
    void (async () => {
      try {
        const summary = await groupSubscriberApi.groupSummary(Number(prefillGroupId));
        if (cancelled) return;
        setGroupSummary(summary);
        setTicketOptions(summary.availableTicketNumbers ?? []);
      } catch {
        // Prefill still uses list defaults when summary fails.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, prefillGroupId, record]);

  const createPrefillValues = useMemo((): GroupSubscriberFormValues | null => {
    if (mode !== 'create' || !groupSummary) return null;
    const blank = emptyGroupSubscriberForm();
    blank.groupId = String(groupSummary.groupId);
    blank.groupCode = groupSummary.groupCode ?? '';
    blank.groupName = groupSummary.groupName ?? '';
    blank.branchId = groupSummary.branchId ? String(groupSummary.branchId) : '';
    blank.branchName = groupSummary.branchName
      ? `${groupSummary.branchName}${
          groupSummary.branchCode ? ` (${groupSummary.branchCode})` : ''
        }`
      : '';
    blank.chitValue =
      groupSummary.chitValue != null ? String(groupSummary.chitValue) : '';
    blank.totalTickets = String(groupSummary.totalTickets ?? '');
    blank.enrolledTickets = String(groupSummary.enrolledTickets ?? '');
    blank.availableTickets = String(groupSummary.availableTickets ?? '');
    blank.groupStatus = groupSummary.groupStatus ?? '';
    blank.monthlySubscription =
      groupSummary.monthlySubscription != null
        ? String(groupSummary.monthlySubscription)
        : '';
    blank.subscriptionAmount =
      groupSummary.monthlySubscription != null
        ? String(groupSummary.monthlySubscription)
        : '';
    return blank;
  }, [mode, groupSummary]);

  const initialValues = useMemo((): GroupSubscriberFormValues => {
    if (record) {
      const form = recordToGroupSubscriberForm(record);
      if (groupSummary) {
        return {
          ...form,
          groupCode: groupSummary.groupCode ?? form.groupCode,
          groupName: groupSummary.groupName ?? form.groupName,
          branchId: groupSummary.branchId ? String(groupSummary.branchId) : form.branchId,
          branchName: groupSummary.branchName
            ? `${groupSummary.branchName}${
                groupSummary.branchCode ? ` (${groupSummary.branchCode})` : ''
              }`
            : form.branchName,
          chitValue:
            groupSummary.chitValue != null ? String(groupSummary.chitValue) : form.chitValue,
          totalTickets: String(groupSummary.totalTickets ?? form.totalTickets),
          enrolledTickets: String(groupSummary.enrolledTickets ?? form.enrolledTickets),
          availableTickets: String(groupSummary.availableTickets ?? form.availableTickets),
          groupStatus: groupSummary.groupStatus ?? form.groupStatus,
          monthlySubscription:
            groupSummary.monthlySubscription != null
              ? String(groupSummary.monthlySubscription)
              : form.monthlySubscription,
        };
      }
      return form;
    }
    if (createPrefillValues) return createPrefillValues;
    const blank = emptyGroupSubscriberForm();
    if (prefillGroupId) {
      blank.groupId = prefillGroupId;
    }
    return blank;
  }, [record, groupSummary, prefillGroupId, createPrefillValues]);

  const handleGroupChange = async (
    groupId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    await setFieldValue('groupId', groupId);
    if (!groupId) {
      setGroupSummary(null);
      setTicketOptions([]);
      await setFieldValue('groupCode', '');
      await setFieldValue('groupName', '');
      await setFieldValue('branchId', '');
      await setFieldValue('branchName', '');
      await setFieldValue('chitValue', '');
      await setFieldValue('totalTickets', '');
      await setFieldValue('enrolledTickets', '');
      await setFieldValue('availableTickets', '');
      await setFieldValue('groupStatus', '');
      await setFieldValue('monthlySubscription', '');
      await setFieldValue('subscriptionAmount', '');
      await setFieldValue('ticketNumber', '');
      return;
    }
    try {
      const summary = await groupSubscriberApi.groupSummary(Number(groupId));
      setGroupSummary(summary);
      setTicketOptions(summary.availableTicketNumbers ?? []);
      await applyGroupSummaryToForm(summary, setFieldValue, {
        setSubscriptionDefault: mode === 'create',
      });
      await setFieldValue('ticketNumber', '');
    } catch {
      const listed = groups.find((group) => String(group.groupId) === groupId);
      if (listed) {
        await setFieldValue('groupCode', listed.groupCode ?? '');
        await setFieldValue('groupName', listed.groupName ?? '');
        await setFieldValue('branchId', String(listed.branchId));
        await setFieldValue('branchName', listed.branchName ?? '');
        if (listed.totalChitValue != null) {
          await setFieldValue('chitValue', String(listed.totalChitValue));
        }
        if (listed.numberOfMembers != null) {
          await setFieldValue('totalTickets', String(listed.numberOfMembers));
        }
        if (listed.monthlySubscriptionAmount != null) {
          await setFieldValue(
            'monthlySubscription',
            String(listed.monthlySubscriptionAmount)
          );
          if (mode === 'create') {
            await setFieldValue(
              'subscriptionAmount',
              String(listed.monthlySubscriptionAmount)
            );
          }
        }
      }
    }
  };

  const applyMemberDefaults = async (
    memberId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    await setFieldValue('memberId', memberId);
    if (!memberId) {
      await setFieldValue('memberCode', '');
      await setFieldValue('memberName', '');
      await setFieldValue('mobileNumber', '');
      await setFieldValue('addressText', '');
      await setFieldValue('areaId', '');
      await setFieldValue('areaName', '');
      await setFieldValue('agentId', '');
      return;
    }

    const listed = members.find((member) => String(member.memberId) === memberId);
    if (listed) {
      await setFieldValue('memberCode', listed.memberCode ?? '');
      await setFieldValue('memberName', listed.memberName ?? '');
      await setFieldValue('mobileNumber', listed.mobileNumber ?? '');
      await setFieldValue('areaId', listed.areaId ? String(listed.areaId) : '');
      await setFieldValue('areaName', listed.areaName ?? '');
      await setFieldValue('agentId', listed.agentId ? String(listed.agentId) : '');
    }

    try {
      const detail = await memberApi.get(Number(memberId));
      await setFieldValue('memberCode', detail.memberCode ?? '');
      await setFieldValue('memberName', detail.memberName ?? '');
      await setFieldValue('mobileNumber', detail.mobileNumber ?? '');
      await setFieldValue('areaId', detail.areaId ? String(detail.areaId) : '');
      await setFieldValue('areaName', detail.areaName ?? '');
      await setFieldValue('agentId', detail.agentId ? String(detail.agentId) : '');
      const current = detail.addresses?.find(
        (address) => address.addressType?.toLowerCase() === 'current'
      );
      const address = current ?? detail.addresses?.[0];
      if (address) {
        const lines = [
          address.addressLine1,
          address.addressLine2,
          address.city,
          address.district,
          address.state,
          address.pincode,
        ]
          .filter(Boolean)
          .join(', ');
        await setFieldValue('addressText', lines);
      }
      if (detail.kyc?.verificationStatus && mode === 'create') {
        const status =
          detail.kyc.verificationStatus === 'Verified' ? 'Verified' : 'Pending';
        await setFieldValue('kycStatus', status);
      }
    } catch {
      // Keep list-level defaults when detail fetch fails.
    }
  };

  const applyGuarantorDefaults = async (
    guarantorId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    await setFieldValue('guarantorId', guarantorId);
    if (!guarantorId) {
      await setFieldValue('guarantorName', '');
      await setFieldValue('guarantorContact', '');
      await setFieldValue('guarantorVerificationStatus', 'Pending');
      return;
    }
    const listed = guarantors.find(
      (guarantor) => String(guarantor.guarantorId) === guarantorId
    );
    if (listed) {
      await setFieldValue('guarantorName', listed.guarantorName ?? '');
      await setFieldValue('guarantorContact', listed.mobileNumber ?? '');
      await setFieldValue(
        'guarantorVerificationStatus',
        listed.verificationStatus || 'Pending'
      );
    }
    try {
      const detail = await guarantorApi.get(Number(guarantorId));
      await setFieldValue('guarantorName', detail.guarantorName ?? '');
      await setFieldValue('guarantorContact', detail.mobileNumber ?? '');
      await setFieldValue(
        'guarantorVerificationStatus',
        detail.verificationStatus || 'Pending'
      );
    } catch {
      // Keep list defaults.
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="cg-entry-page subscriber-entry-page">
        <p className="mb-0">Loading group subscriber...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page subscriber-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  const history = record?.history ?? [];
  const existingDocumentUrl = resolveUploadUrl(record?.documentFilePath);

  return (
    <div className="cg-entry-page subscriber-entry-page">
      <Formik
        initialValues={initialValues}
        validationSchema={schema}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={async (values, helpers) => {
          if (readOnly || locked) return;
          try {
            const formData = buildGroupSubscriberFormData(values);
            if (mode === 'edit' && groupMemberId) {
              await groupSubscriberApi.update(groupMemberId, formData);
            } else {
              await groupSubscriberApi.create(formData);
            }
            navigate(LIST_PATH);
          } catch (err: unknown) {
            helpers.setStatus(apiErrorMessage(err, 'Unable to save group subscriber.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, errors, submitCount }) => {
          const selectableTickets = ticketOptions.length
            ? ticketOptions
            : values.ticketNumber
              ? [values.ticketNumber]
              : [];
          const formError = submitCount > 0 ? validationMessage(errors) : '';
          const alertMessage = formError || status;

          return (
            <Form className="cg-entry-form">
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <UserPlus size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  label="Enrollment Code"
                  value={record?.enrollmentCode || uniqueCode.code}
                />
              </div>

              {alertMessage ? <div className="cg-entry-alert">{alertMessage}</div> : null}
              {locked ? (
                <div className="cg-entry-alert cg-entry-alert--warn">
                  This subscriber has been withdrawn. Enrollment details are locked.
                </div>
              ) : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Layers3 size={15} aria-hidden="true" />
                  Group Details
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
                      <Field type="text" name="chitValue" disabled />
                    </EntryRow>
                    <EntryRow label="Total Tickets">
                      <Field type="text" name="totalTickets" disabled />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Enrolled Tickets">
                      <Field type="text" name="enrolledTickets" disabled />
                    </EntryRow>
                    <EntryRow label="Available Tickets">
                      <Field type="text" name="availableTickets" disabled />
                    </EntryRow>
                    <EntryRow label="Group Status">
                      {values.groupStatus ? (
                        <StatusValue value={values.groupStatus} />
                      ) : (
                        <Field type="text" name="groupStatus" disabled />
                      )}
                    </EntryRow>
                    <EntryRow label="Monthly Sub.">
                      <Field type="text" name="monthlySubscription" disabled />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <UserRound size={15} aria-hidden="true" />
                  Subscriber Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Subscriber" required>
                      <Field
                        as="select"
                        name="memberId"
                        disabled={fieldsDisabled || mode === 'edit'}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void applyMemberDefaults(event.target.value, setFieldValue);
                        }}
                      >
                        <option value="">Select member</option>
                        {members.map((member) => (
                          <option key={member.memberId} value={String(member.memberId)}>
                            {member.memberCode} — {member.memberName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Subscriber Code">
                      <Field type="text" name="memberCode" disabled />
                    </EntryRow>
                    <EntryRow label="Subscriber Name">
                      <Field type="text" name="memberName" disabled />
                    </EntryRow>
                    <EntryRow label="Mobile">
                      <Field type="text" name="mobileNumber" disabled={fieldsDisabled} />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Area">
                      <Field
                        as="select"
                        name="areaId"
                        disabled={fieldsDisabled}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const next = event.target.value;
                          void setFieldValue('areaId', next);
                          const area = areas.find(
                            (item) => String(item.areaId) === next
                          );
                          void setFieldValue('areaName', area?.areaName ?? '');
                        }}
                      >
                        <option value="">Select area</option>
                        {areas.map((area) => (
                          <option key={area.areaId} value={String(area.areaId)}>
                            {area.areaName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Agent">
                      <Field as="select" name="agentId" disabled={fieldsDisabled}>
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentCode} — {agent.agentName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Address" wide>
                      <Field as="textarea" name="addressText" rows={2} disabled={fieldsDisabled} />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Ticket size={15} aria-hidden="true" />
                  Ticket Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Ticket Number" required>
                      <Field as="select" name="ticketNumber" disabled={fieldsDisabled}>
                        <option value="">Select ticket</option>
                        {selectableTickets.map((ticket) => (
                          <option key={ticket} value={ticket}>
                            {ticket}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Enrollment Date" required>
                      <DateBox
                        value={values.enrollmentDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('enrollmentDate', iso);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Subscription" required>
                      <Field
                        name="subscriptionAmount"
                        type="text"
                        inputMode="decimal"
                        className="is-amount"
                        disabled={fieldsDisabled}
                      />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="First Inst. Due">
                      <DateBox
                        value={values.firstInstallmentDueDate}
                        disabled={fieldsDisabled}
                        onChange={(iso) => {
                          void setFieldValue('firstInstallmentDueDate', iso);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Enrollment Fee">
                      <Field
                        name="enrollmentFee"
                        type="text"
                        inputMode="decimal"
                        disabled={fieldsDisabled}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Users size={15} aria-hidden="true" />
                  Guarantor Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Guarantor">
                      <Field
                        as="select"
                        name="guarantorId"
                        disabled={fieldsDisabled}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void applyGuarantorDefaults(event.target.value, setFieldValue);
                        }}
                      >
                        <option value="">Select guarantor</option>
                        {guarantors.map((guarantor) => (
                          <option
                            key={guarantor.guarantorId}
                            value={String(guarantor.guarantorId)}
                          >
                            {guarantor.guarantorCode} — {guarantor.guarantorName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Guarantor Name">
                      <Field type="text" name="guarantorName" disabled />
                    </EntryRow>
                    <EntryRow label="Contact">
                      <Field type="text" name="guarantorContact" disabled={fieldsDisabled} />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Relationship">
                      <Field
                        type="text"
                        name="guarantorRelationship"
                        disabled={fieldsDisabled}
                      />
                    </EntryRow>
                    <EntryRow label="Verification">
                      <Field
                        as="select"
                        name="guarantorVerificationStatus"
                        disabled={fieldsDisabled}
                      >
                        {GUARANTOR_VERIFICATION_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Shield size={15} aria-hidden="true" />
                  Documents And Approval
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="KYC Status" required>
                      <Field as="select" name="kycStatus" disabled={fieldsDisabled}>
                        {KYC_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Approval Status">
                      {values.approvalStatus ? (
                        <StatusValue value={values.approvalStatus} />
                      ) : (
                        <Field type="text" name="approvalStatus" disabled />
                      )}
                    </EntryRow>
                    <EntryRow label="Approved By">
                      <Field type="text" name="approvedByName" disabled />
                    </EntryRow>
                    <EntryRow label="Approved Date">
                      <input
                        type="text"
                        value={toDisplayDate(values.approvedAt) || ''}
                        disabled
                        readOnly
                      />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Member Status">
                      {values.memberStatus ? (
                        <StatusValue value={values.memberStatus} />
                      ) : (
                        <Field type="text" name="memberStatus" disabled />
                      )}
                    </EntryRow>
                    <EntryRow label="Enrollment Doc" wide>
                      <FileUploadField
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        readOnly={fieldsDisabled}
                        file={values.enrollmentDocument}
                        existingFileName={record?.documentFileName}
                        existingUrl={existingDocumentUrl}
                        existingRemoved={values.removeDocument}
                        emptyLabel="No document chosen"
                        onFileChange={(file) => {
                          void setFieldValue('enrollmentDocument', file);
                          if (file) void setFieldValue('removeDocument', false);
                        }}
                        onRemoveExisting={() => {
                          void setFieldValue('enrollmentDocument', null);
                          void setFieldValue('removeDocument', true);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Remarks" wide>
                      <Field as="textarea" name="remarks" rows={2} disabled={fieldsDisabled} />
                    </EntryRow>
                  </div>
                </div>
              </section>

              {history.length > 0 ? (
                <section>
                  <h3 className="cg-entry-section-head">
                    <History size={15} aria-hidden="true" />
                    Change History
                  </h3>
                  <div className="subscriber-entry-history">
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
