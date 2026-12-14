/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group subscriber form page for the group subscribers.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  FileText,
  Layers3,
  List,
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
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';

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

/*
 * This function is used to define the FieldError type.
*/
function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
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

  const title =
    mode === 'view'
      ? 'View Group Subscriber'
      : mode === 'edit'
        ? 'Edit Group Subscriber'
        : 'Add Group Subscriber';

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
      <div className="emp-page">
        <p className="text-muted">Loading group subscriber...</p>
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
  const existingDocumentUrl = resolveUploadUrl(record?.documentFilePath);

  return (
    <div className="sc-page">
      <section className="sc-card">
        <FormPageHeader title={title} />
        <Formik
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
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
          {({ values, setFieldValue, isSubmitting, status }) => {
            const selectableTickets = ticketOptions.length
              ? ticketOptions
              : values.ticketNumber
                ? [values.ticketNumber]
                : [];

            return (
              <Form>
                {status && <div className="alert alert-danger py-2 mx-3 mt-3 mb-0">{status}</div>}
                {locked && (
                  <div className="alert alert-warning py-2 mx-3 mt-3 mb-0">
                    This subscriber has been withdrawn. Enrollment details are locked.
                  </div>
                )}

                <section className="sc-section">
                  <h6 className="sc-section-title">A. Group Details</h6>
                  <FormSectionHint
                    icon={<Layers3 size={13} />}
                    subtitle="Select chit group to load capacity and default subscription"
                  />
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-lg-6">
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
                            {group.groupCode ? `${group.groupCode} — ` : ''}
                            {group.groupName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="groupId" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Group Code</label>
                      <Field name="groupCode" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Branch</label>
                      <Field name="branchName" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Chit Value</label>
                      <Field name="chitValue" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Total Tickets</label>
                      <Field name="totalTickets" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Enrolled Tickets</label>
                      <Field name="enrolledTickets" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Available Tickets</label>
                      <Field name="availableTickets" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Group Status</label>
                      <Field name="groupStatus" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        Monthly Subscription
                      </label>
                      <Field name="monthlySubscription" className="form-control" disabled />
                    </div>
                  </div>
                </section>

                <section className="sc-section">
                  <h6 className="sc-section-title">B. Subscriber</h6>
                  <FormSectionHint
                    icon={<UserRound size={13} />}
                    subtitle="Select an existing member; contact and agent details autofill"
                  />
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-lg-6">
                      <label className="form-label branch-form-label">
                        Subscriber <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="memberId"
                        className="form-select"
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
                      <FieldError name="memberId" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Subscriber Code</label>
                      <Field name="memberCode" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Subscriber Name</label>
                      <Field name="memberName" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Mobile</label>
                      <Field
                        name="mobileNumber"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Area</label>
                      <Field
                        as="select"
                        name="areaId"
                        className="form-select"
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
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Agent</label>
                      <Field
                        as="select"
                        name="agentId"
                        className="form-select"
                        disabled={fieldsDisabled}
                      >
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentCode} — {agent.agentName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-12">
                      <label className="form-label branch-form-label">Address</label>
                      <Field
                        as="textarea"
                        name="addressText"
                        className="form-control"
                        rows={2}
                        disabled={fieldsDisabled}
                      />
                    </div>
                  </div>
                </section>

                <section className="sc-section">
                  <h6 className="sc-section-title">C. Ticket</h6>
                  <FormSectionHint
                    icon={<Ticket size={13} />}
                    subtitle="Assign an available ticket and enrollment amounts"
                  />
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        Ticket Number <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="ticketNumber"
                        className="form-select"
                        disabled={fieldsDisabled}
                      >
                        <option value="">Select ticket</option>
                        {selectableTickets.map((ticket) => (
                          <option key={ticket} value={ticket}>
                            {ticket}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="ticketNumber" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        Enrollment Date <span className="req">*</span>
                      </label>
                      <Field
                        type="date"
                        name="enrollmentDate"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="enrollmentDate" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        Subscription Amount <span className="req">*</span>
                      </label>
                      <Field
                        name="subscriptionAmount"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="subscriptionAmount" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        First Installment Due
                      </label>
                      <Field
                        type="date"
                        name="firstInstallmentDueDate"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="firstInstallmentDueDate" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Enrollment Fee</label>
                      <Field
                        name="enrollmentFee"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="enrollmentFee" />
                    </div>
                  </div>
                </section>

                <section className="sc-section">
                  <h6 className="sc-section-title">D. Guarantor</h6>
                  <FormSectionHint
                    icon={<Users size={13} />}
                    subtitle="Optional guarantor with verification status"
                  />
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-lg-6">
                      <label className="form-label branch-form-label">Guarantor</label>
                      <Field
                        as="select"
                        name="guarantorId"
                        className="form-select"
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
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Guarantor Name</label>
                      <Field name="guarantorName" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Contact</label>
                      <Field
                        name="guarantorContact"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Relationship</label>
                      <Field
                        name="guarantorRelationship"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        Verification Status
                      </label>
                      <Field
                        as="select"
                        name="guarantorVerificationStatus"
                        className="form-select"
                        disabled={fieldsDisabled}
                      >
                        {GUARANTOR_VERIFICATION_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="sc-section">
                  <h6 className="sc-section-title">E. Documents & Approval</h6>
                  <FormSectionHint
                    icon={<Shield size={13} />}
                    subtitle="KYC, enrollment document, and approval status"
                  />
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">
                        KYC Status <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="kycStatus"
                        className="form-select"
                        disabled={fieldsDisabled}
                      >
                        {KYC_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="kycStatus" />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Approval Status</label>
                      <Field name="approvalStatus" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Approved By</label>
                      <Field name="approvedByName" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Approved Date</label>
                      <Field name="approvedAt" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                      <label className="form-label branch-form-label">Member Status</label>
                      <Field name="memberStatus" className="form-control" disabled />
                    </div>
                    <div className="col-12 col-lg-6">
                      <label className="form-label branch-form-label">
                        Enrollment Document
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        disabled={fieldsDisabled}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                          const file = event.target.files?.[0] ?? null;
                          void setFieldValue('enrollmentDocument', file);
                        }}
                      />
                      {record?.documentFileName ? (
                        <div className="mt-1">
                          <small className="text-muted d-block">
                            Current: {record.documentFileName}
                          </small>
                          {existingDocumentUrl ? (
                            <a
                              href={existingDocumentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="small"
                            >
                              Download current document
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <div className="col-12">
                      <label className="form-label branch-form-label">Remarks</label>
                      <Field
                        as="textarea"
                        name="remarks"
                        className="form-control"
                        rows={2}
                        disabled={fieldsDisabled}
                      />
                    </div>
                  </div>
                </section>

                {history.length > 0 && (
                  <section className="sc-section">
                    <h6 className="sc-section-title">
                      <FileText size={14} />
                      Change history
                    </h6>
                    <div className="sc-table-wrap">
                      <table className="sc-table">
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
                              <td data-label="When">{formatDateTime(item.changedAt)}</td>
                              <td data-label="Change">{item.changeType}</td>
                              <td data-label="From">{item.fromStatus || '-'}</td>
                              <td data-label="To">{item.toStatus || '-'}</td>
                              <td data-label="Remarks">{item.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                <footer className="sc-actions">
                  <button
                    type="button"
                    className="sc-btn sc-btn--ghost"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    <X size={15} />
                    {readOnly ? 'Back' : 'Cancel'}
                  </button>
                  {!readOnly && !locked && (
                    <button type="submit" className="sc-btn sc-btn--success" disabled={isSubmitting}>
                      <Save size={15} />
                      {isSubmitting ? 'Saving...' : 'Save'}
                    </button>
                  )}
                </footer>
              </Form>
            );
          }}
        </Formik>
      </section>
    </div>
  );
}

/*
 * This function is used to define the FormPageHeader type.
*/
function FormPageHeader({ title }: { title: string }) {
  return (
    <header className="sc-head">
      <span className="lv-head-icon" aria-hidden="true">
        <UserPlus size={18} />
      </span>
      <div className="sc-head-text">
        <h1 className="sc-title">{title}</h1>
        <p className="sc-subtitle">Enroll a member into a chit group with ticket, guarantor and KYC.</p>
      </div>
      <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
        <List size={15} />
        <span>Go To List</span>
      </Link>
    </header>
  );
}

/*
 * This function is used to define the FormSectionHint type.
*/
function FormSectionHint({ icon, subtitle }: { icon: ReactNode; subtitle: string }) {
  return (
    <p className="sc-section-hint">
      {icon}
      {subtitle}
    </p>
  );
}
