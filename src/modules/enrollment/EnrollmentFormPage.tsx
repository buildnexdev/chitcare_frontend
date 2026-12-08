import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Layers3, List, Save, UserRound, Users, X } from 'lucide-react';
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
import { areaApi, type AreaRecord } from '../../services/areaService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import {
  applyGroupSummaryToForm,
  buildEnrollmentFormData,
  emptyEnrollmentForm,
  groupSubscriberApi,
  recordToEnrollmentForm,
  type EnrollmentFormValues,
  type GroupSubscriberRecord,
  type GroupSummary,
} from '../../services/groupSubscriberService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/members/enrolment-entry-list';

type FormMode = 'create' | 'edit' | 'view';

type EnrollmentFormPageProps = {
  mode: FormMode;
  enrollmentId?: number;
};

const schema = Yup.object({
  enrollBranchId: Yup.string().required('Enrollment branch is required'),
  groupId: Yup.string().required('Chit group is required'),
  memberId: Yup.string().required('Subscriber is required'),
  ticketNumber: Yup.string().trim().required('Ticket number is required'),
  enrollmentDate: Yup.string().required('Enrollment date is required'),
  subscriptionAmount: Yup.number()
    .typeError('Enter subscription amount')
    .required('Subscription amount is required')
    .moreThan(0, 'Subscription amount must be greater than 0'),
});

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

const addressLines = (address?: {
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
}) => {
  if (!address) return '';
  return [
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.district,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(', ');
};

export default function EnrollmentFormPage({ mode, enrollmentId }: EnrollmentFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const groupMemberId = enrollmentId;

  const [record, setRecord] = useState<GroupSubscriberRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [members, setMembers] = useState<MemberListRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [areas, setAreas] = useState<AreaRecord[]>([]);
  const [groupSummary, setGroupSummary] = useState<GroupSummary | null>(null);
  const [ticketOptions, setTicketOptions] = useState<string[]>([]);

  const title =
    mode === 'view'
      ? 'View Enrollment'
      : mode === 'edit'
        ? 'Edit Enrollment Entry'
        : 'Enrollment Entry';

  const locked = record?.memberStatus === 'Withdrawn';
  const fieldsDisabled = readOnly || locked;

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult, memberResult, agentResult, areaResult] =
        await Promise.all([
          branchApi.list({ page: 1, pageSize: 200 }),
          chitGroupApi.list({ page: 1, pageSize: 500 }),
          memberApi.list({ page: 1, pageSize: 500, status: 'Active' }),
          agentApi.list({ page: 1, pageSize: 500 }),
          areaApi.list({ page: 1, pageSize: 500 }),
        ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
      setMembers(memberResult.data);
      setAgents(agentResult.data);
      setAreas(areaResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
      setMembers([]);
      setAgents([]);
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
          setLoadError(apiErrorMessage(err, 'Unable to load enrollment.'));
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [groupMemberId, isEdit]);

  const initialValues = useMemo((): EnrollmentFormValues => {
    if (record) {
      const form = recordToEnrollmentForm(record);
      if (groupSummary) {
        return {
          ...form,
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
          branchName: groupSummary.branchName
            ? `${groupSummary.branchName}${
                groupSummary.branchCode ? ` (${groupSummary.branchCode})` : ''
              }`
            : form.branchName,
        };
      }
      return form;
    }
    return emptyEnrollmentForm();
  }, [record, groupSummary]);

  const filteredGroups = useCallback(
    (enrollBranchId: string) => {
      if (!enrollBranchId) return groups;
      return groups.filter((group) => String(group.branchId) === enrollBranchId);
    },
    [groups]
  );

  const handleGroupChange = async (
    groupId: string,
    setFieldValue: (field: string, value: unknown) => unknown,
    enrollBranchId: string
  ) => {
    await setFieldValue('groupId', groupId);
    if (!groupId) {
      setGroupSummary(null);
      setTicketOptions([]);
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
      if (!enrollBranchId && summary.branchId) {
        await setFieldValue('enrollBranchId', String(summary.branchId));
      }
      await setFieldValue('ticketNumber', '');
    } catch {
      const listed = groups.find((group) => String(group.groupId) === groupId);
      if (listed) {
        await setFieldValue('groupCode', listed.groupCode ?? '');
        await setFieldValue('groupName', listed.groupName ?? '');
        await setFieldValue('branchId', String(listed.branchId));
        await setFieldValue('branchName', listed.branchName ?? '');
        if (listed.monthlySubscriptionAmount != null && mode === 'create') {
          await setFieldValue('subscriptionAmount', String(listed.monthlySubscriptionAmount));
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
      return;
    }

    const listed = members.find((member) => String(member.memberId) === memberId);
    if (listed) {
      await setFieldValue('memberCode', listed.memberCode ?? '');
      await setFieldValue('memberName', listed.memberName ?? '');
      await setFieldValue('mobileNumber', listed.mobileNumber ?? '');
      await setFieldValue('areaId', listed.areaId ? String(listed.areaId) : '');
    }

    try {
      const detail = await memberApi.get(Number(memberId));
      await setFieldValue('memberCode', detail.memberCode ?? '');
      await setFieldValue('memberName', detail.memberName ?? '');
      await setFieldValue('mobileNumber', detail.mobileNumber ?? '');
      await setFieldValue('areaId', detail.areaId ? String(detail.areaId) : '');
      const current = detail.addresses?.find(
        (address) => address.addressType?.toLowerCase() === 'current'
      );
      const address = current ?? detail.addresses?.[0];
      if (address) {
        await setFieldValue('addressText', addressLines(address));
      }
    } catch {
      // keep list defaults
    }
  };

  const applyNomineeFromSubscriber = async (
    memberId: string,
    addressCorr: EnrollmentFormValues['addressCorr'],
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    if (!memberId) return;
    try {
      const detail = await memberApi.get(Number(memberId));
      const office = detail.addresses?.find(
        (address) => address.addressType?.toLowerCase() === 'office'
      );
      const current = detail.addresses?.find(
        (address) => address.addressType?.toLowerCase() === 'current'
      );
      const picked =
        addressCorr === 'Office' ? office ?? current : current ?? office;
      if (picked) {
        await setFieldValue('nomineeDoorNo', '');
        await setFieldValue('nomineeStreet', '');
        await setFieldValue('nomineeAddress', addressLines(picked));
        await setFieldValue('nomineeCity', picked.city ?? '');
        await setFieldValue('nomineeDistrict', picked.district ?? '');
        await setFieldValue('nomineeState', picked.state ?? '');
        await setFieldValue('nomineeCountry', picked.country ?? 'India');
        await setFieldValue('nomineePin', picked.pincode ?? '');
        await setFieldValue('nomineePhone', detail.mobileNumber ?? '');
      } else {
        const lines = addressLines(current ?? office);
        await setFieldValue('nomineeAddress', lines);
        await setFieldValue('nomineePhone', detail.mobileNumber ?? '');
      }
    } catch {
      // ignore
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading enrollment…</p>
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
              const formData = buildEnrollmentFormData(values);
              if (mode === 'edit' && groupMemberId) {
                await groupSubscriberApi.update(groupMemberId, formData);
              } else {
                await groupSubscriberApi.create(formData);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(apiErrorMessage(err, 'Unable to save enrollment.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => {
            const branchGroups = filteredGroups(values.enrollBranchId);
            const selectableTickets = ticketOptions.length
              ? ticketOptions
              : values.ticketNumber
                ? [values.ticketNumber]
                : [];

            return (
              <Form>
                {status ? <div className="alert alert-danger py-2">{status}</div> : null}
                {locked ? (
                  <div className="alert alert-warning py-2">
                    This enrollment has been withdrawn and cannot be edited.
                  </div>
                ) : null}

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">General Information</h6>
                  <FormSectionHint
                    icon={<Layers3 size={18} />}
                    subtitle="Branch, chit group, ticket, and subscriber details"
                  />
                  <div className="row g-3">
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">
                        Enrl Branch <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="enrollBranchId"
                        className="form-select"
                        disabled={fieldsDisabled}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const branchId = event.target.value;
                          void setFieldValue('enrollBranchId', branchId);
                          void setFieldValue('groupId', '');
                          void setFieldValue('ticketNumber', '');
                          setTicketOptions([]);
                          setGroupSummary(null);
                        }}
                      >
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="enrollBranchId" />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">
                        Enroll Date <span className="req">*</span>
                      </label>
                      <Field
                        type="date"
                        name="enrollmentDate"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="enrollmentDate" />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Branch (group)</label>
                      <Field name="branchName" className="form-control" disabled />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">
                        Group <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="groupId"
                        className="form-select"
                        disabled={fieldsDisabled || mode === 'edit'}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void handleGroupChange(
                            event.target.value,
                            setFieldValue,
                            values.enrollBranchId
                          );
                        }}
                      >
                        <option value="">Select group</option>
                        {branchGroups.map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupCode ? `${group.groupCode} — ` : ''}
                            {group.groupName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="groupId" />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">
                        Ticket <span className="req">*</span>
                      </label>
                      <Field as="select" name="ticketNumber" className="form-select" disabled={fieldsDisabled}>
                        <option value="">Select ticket</option>
                        {selectableTickets.map((ticket) => (
                          <option key={ticket} value={ticket}>
                            {ticket}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="ticketNumber" />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Payment Mode</label>
                      <Field as="select" name="paymentMode" className="form-select" disabled={fieldsDisabled}>
                        <option value="Monthly">Monthly</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Daily">Daily</option>
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Sub Name <span className="req">*</span>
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
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Mobile</label>
                      <Field name="mobileNumber" className="form-control" disabled />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Business Agent</label>
                      <Field
                        as="select"
                        name="businessAgentId"
                        className="form-select"
                        disabled={fieldsDisabled}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const agentId = event.target.value;
                          void setFieldValue('businessAgentId', agentId);
                          if (agentId) {
                            void setFieldValue('businessType', 'Agent');
                          }
                        }}
                      >
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentCode} — {agent.agentName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Business Type</label>
                      <Field name="businessType" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Collection Agent</label>
                      <Field as="select" name="collectionAgentId" className="form-select" disabled={fieldsDisabled}>
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentCode} — {agent.agentName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Address Corr</label>
                      <div className="d-flex gap-3 pt-2">
                        <label className="form-check">
                          <Field
                            type="radio"
                            name="addressCorr"
                            value="Home"
                            className="form-check-input"
                            disabled={fieldsDisabled}
                          />
                          <span className="form-check-label">Home</span>
                        </label>
                        <label className="form-check">
                          <Field
                            type="radio"
                            name="addressCorr"
                            value="Office"
                            className="form-check-input"
                            disabled={fieldsDisabled}
                          />
                          <span className="form-check-label">Office</span>
                        </label>
                      </div>
                    </div>
                    <div className="col-md-3 d-flex align-items-end">
                      <label className="form-check">
                        <Field
                          type="checkbox"
                          name="subscriberEligible"
                          className="form-check-input"
                          disabled={fieldsDisabled}
                        />
                        <span className="form-check-label">Subscriber Eligible</span>
                      </label>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Area</label>
                      <Field as="select" name="areaId" className="form-select" disabled={fieldsDisabled}>
                        <option value="">Select area</option>
                        {areas.map((area) => (
                          <option key={area.areaId} value={String(area.areaId)}>
                            {area.areaName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Address</label>
                      <Field
                        as="textarea"
                        name="addressText"
                        className="form-control"
                        rows={2}
                        disabled={fieldsDisabled}
                      />
                    </div>
                    <div className="col-md-3 d-flex align-items-end">
                      <label className="form-check">
                        <Field
                          type="checkbox"
                          name="passBookIssued"
                          className="form-check-input"
                          disabled={fieldsDisabled}
                        />
                        <span className="form-check-label">Pass Book Issued</span>
                      </label>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Pass Book Date</label>
                      <Field
                        type="date"
                        name="passBookDate"
                        className="form-control"
                        disabled={fieldsDisabled || !values.passBookIssued}
                      />
                    </div>
                    <div className="col-md-3 d-flex align-items-end">
                      <label className="form-check">
                        <Field
                          type="checkbox"
                          name="chitAgreementReceived"
                          className="form-check-input"
                          disabled={fieldsDisabled}
                        />
                        <span className="form-check-label">Chit Agreement Received</span>
                      </label>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Agreement Date</label>
                      <Field
                        type="date"
                        name="chitAgreementDate"
                        className="form-control"
                        disabled={fieldsDisabled || !values.chitAgreementReceived}
                      />
                    </div>
                    <div className="col-md-3 d-flex align-items-end">
                      <label className="form-check">
                        <Field
                          type="checkbox"
                          name="intimationCardSend"
                          className="form-check-input"
                          disabled={fieldsDisabled}
                        />
                        <span className="form-check-label">Intimation Card Send</span>
                      </label>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Intimation Mode</label>
                      <Field
                        as="select"
                        name="intimationCardMode"
                        className="form-select"
                        disabled={fieldsDisabled || !values.intimationCardSend}
                      >
                        <option value="Post">Post</option>
                        <option value="Hand">Hand</option>
                        <option value="Courier">Courier</option>
                      </Field>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Subscription Amount</label>
                      <Field
                        type="number"
                        name="subscriptionAmount"
                        className="form-control"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="subscriptionAmount" />
                    </div>
                  </div>
                </section>

                <section className="branch-form-section mt-4">
                  <h6 className="branch-form-section-title">Nominee Information</h6>
                  <FormSectionHint
                    icon={<Users size={18} />}
                    subtitle="Nominee contact and address"
                  />
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Nominee Name</label>
                      <Field name="nomineeName" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-2">
                      <label className="form-label branch-form-label">Age</label>
                      <Field name="nomineeAge" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Relation</label>
                      <Field name="nomineeRelation" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3 d-flex align-items-end">
                      <label className="form-check">
                        <Field
                          type="checkbox"
                          name="nomineeFillSubscriberAddress"
                          className="form-check-input"
                          disabled={fieldsDisabled}
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            void setFieldValue('nomineeFillSubscriberAddress', event.target.checked);
                            if (event.target.checked && values.memberId) {
                              void applyNomineeFromSubscriber(
                                values.memberId,
                                values.addressCorr,
                                setFieldValue
                              );
                            }
                          }}
                        />
                        <span className="form-check-label">Fill Subscriber Address</span>
                      </label>
                    </div>
                    <div className="col-md-2">
                      <label className="form-label branch-form-label">Door No</label>
                      <Field name="nomineeDoorNo" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Street</label>
                      <Field name="nomineeStreet" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Address</label>
                      <Field
                        as="textarea"
                        name="nomineeAddress"
                        className="form-control"
                        rows={2}
                        disabled={fieldsDisabled}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">City</label>
                      <Field name="nomineeCity" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">District</label>
                      <Field name="nomineeDistrict" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">State</label>
                      <Field name="nomineeState" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Country</label>
                      <Field name="nomineeCountry" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Phone</label>
                      <Field name="nomineePhone" className="form-control" disabled={fieldsDisabled} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label branch-form-label">Pin Code</label>
                      <Field name="nomineePin" className="form-control" disabled={fieldsDisabled} />
                    </div>
                  </div>
                </section>

                <div className="d-flex flex-wrap gap-2 mt-4 pt-3 border-top">
                  {!readOnly && !locked ? (
                    <button
                      type="submit"
                      className="btn btn-primary d-inline-flex align-items-center gap-2"
                      disabled={isSubmitting}
                    >
                      <Save size={16} />
                      {isSubmitting ? 'Saving…' : 'Save'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    <X size={16} />
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    <List size={16} />
                    Go To List
                  </button>
                </div>
              </Form>
            );
          }}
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
          ← Back to enrollment list
        </Link>
        <h2 className="h4 mb-0 mt-1 d-flex align-items-center gap-2">
          <UserRound size={22} className="text-primary" />
          {title}
        </h2>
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