/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the enrollment form page.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Info, List, Save, Users, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { notifyError, notifySuccess } from '../../components/ui';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { useEntryPermission } from '../../permissions/useEntryPermission';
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
import '../../styles/chit-group-entry.css';
import '../../styles/enrollment-entry.css';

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
    <span className="enrollment-entry-error">
      <ErrorMessage name={name} />
    </span>
  );
}

function EntryRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </label>
  );
}

function CheckRow({
  name,
  label,
  checkText,
  disabled,
  onChange,
}: {
  name: string;
  label: string;
  checkText?: string;
  disabled?: boolean;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="cg-entry-row">
      <span className="cg-entry-label">{label}</span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">
        <label className="cg-entry-check">
          <Field type="checkbox" name={name} disabled={disabled} onChange={onChange} />
          <span className="cg-entry-switch" aria-hidden="true" />
          {checkText ? <span className="cg-entry-check-text">{checkText}</span> : null}
        </label>
      </span>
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
  const { canSave } = useEntryPermission(mode === 'edit');
  const groupMemberId = enrollmentId;

  const [record, setRecord] = useState<GroupSubscriberRecord | null>(null);
  const uniqueCode = useEntryUniqueCode(mode === 'create' ? 'enrollment' : undefined, record?.enrollmentCode);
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
      ? 'VIEW ENROLLMENT'
      : mode === 'edit'
        ? 'EDIT ENROLLMENT'
        : 'ENROLLMENT ENTRY';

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
      <div className="cg-entry-page enrollment-entry-page">
        <p className="mb-0">Loading enrollment…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page enrollment-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  return (
    <div className="cg-entry-page enrollment-entry-page">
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
            notifySuccess('Enrollment saved', 'Enrollment saved successfully.');
            navigate(LIST_PATH, { replace: true });
          } catch (err: unknown) {
            const message = apiErrorMessage(err, 'Unable to save enrollment.');
            helpers.setStatus(message);
            notifyError('Save failed', message);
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
            <Form className="cg-entry-form">
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Users size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode label="Enrollment Code" value={record?.enrollmentCode || uniqueCode.code} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {locked ? (
                <div className="cg-entry-alert cg-entry-alert--warn">
                  This enrollment has been withdrawn and cannot be edited.
                </div>
              ) : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Info size={15} aria-hidden="true" />
                  General Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Enrl Branch" required>
                      <Field
                        as="select"
                        name="enrollBranchId"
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
                    </EntryRow>
                    <EntryRow label="Group" required>
                      <Field
                        as="select"
                        name="groupId"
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
                    </EntryRow>
                    <EntryRow label="Sub Name" required>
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
                      <FieldError name="memberId" />
                    </EntryRow>
                    <EntryRow label="Business Agent">
                      <Field
                        as="select"
                        name="businessAgentId"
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
                    </EntryRow>
                    <EntryRow label="Collection Agent">
                      <Field as="select" name="collectionAgentId" disabled={fieldsDisabled}>
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentCode} — {agent.agentName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <CheckRow
                      name="subscriberEligible"
                      label="Enrollment Status"
                      checkText="Subscriber Eligible"
                      disabled={fieldsDisabled}
                    />
                    <div className="cg-entry-row">
                      <span className="cg-entry-label">Pass Book</span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control enrollment-entry-inline">
                        <label className="cg-entry-check">
                          <Field type="checkbox" name="passBookIssued" disabled={fieldsDisabled} />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">Issued</span>
                        </label>
                        <Field
                          type="date"
                          name="passBookDate"
                          disabled={fieldsDisabled || !values.passBookIssued}
                        />
                      </span>
                    </div>
                    <div className="cg-entry-row">
                      <span className="cg-entry-label">Chit Agreement</span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control enrollment-entry-inline">
                        <label className="cg-entry-check">
                          <Field
                            type="checkbox"
                            name="chitAgreementReceived"
                            disabled={fieldsDisabled}
                          />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">Received</span>
                        </label>
                        <Field
                          type="date"
                          name="chitAgreementDate"
                          disabled={fieldsDisabled || !values.chitAgreementReceived}
                        />
                      </span>
                    </div>
                    <div className="cg-entry-row">
                      <span className="cg-entry-label">Intimation Card</span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control enrollment-entry-inline">
                        <label className="cg-entry-check">
                          <Field
                            type="checkbox"
                            name="intimationCardSend"
                            disabled={fieldsDisabled}
                          />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">Send</span>
                        </label>
                        <Field
                          as="select"
                          name="intimationCardMode"
                          disabled={fieldsDisabled || !values.intimationCardSend}
                        >
                          <option value="Post">Post</option>
                          <option value="Hand">Hand</option>
                          <option value="Courier">Courier</option>
                        </Field>
                      </span>
                    </div>
                  </div>

                  <div className="cg-entry-col">
                    <EntryRow label="Enroll Date" required>
                      <Field type="date" name="enrollmentDate" disabled={fieldsDisabled} />
                      <FieldError name="enrollmentDate" />
                    </EntryRow>
                    <EntryRow label="Ticket" required>
                      <Field as="select" name="ticketNumber" disabled={fieldsDisabled}>
                        <option value="">Select ticket</option>
                        {selectableTickets.map((ticket) => (
                          <option key={ticket} value={ticket}>
                            {ticket}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="ticketNumber" />
                    </EntryRow>
                    <EntryRow label="Mobile">
                      <Field name="mobileNumber" disabled />
                    </EntryRow>
                    <EntryRow label="Payment Mode">
                      <Field as="select" name="paymentMode" disabled={fieldsDisabled}>
                        <option value="Monthly">Monthly</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Daily">Daily</option>
                      </Field>
                    </EntryRow>
                    <EntryRow label="Business Type">
                      <Field name="businessType" disabled={fieldsDisabled} />
                    </EntryRow>
                    <div className="cg-entry-row">
                      <span className="cg-entry-label">Address Corr</span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control">
                        <span className="enrollment-entry-radios">
                          <label>
                            <Field
                              type="radio"
                              name="addressCorr"
                              value="Home"
                              disabled={fieldsDisabled}
                            />
                            Home
                          </label>
                          <label>
                            <Field
                              type="radio"
                              name="addressCorr"
                              value="Office"
                              disabled={fieldsDisabled}
                            />
                            Office
                          </label>
                        </span>
                      </span>
                    </div>
                    <EntryRow label="Area">
                      <Field as="select" name="areaId" disabled={fieldsDisabled}>
                        <option value="">Select area</option>
                        {areas.map((area) => (
                          <option key={area.areaId} value={String(area.areaId)}>
                            {area.areaName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Subscription Amount" required>
                      <Field
                        type="number"
                        name="subscriptionAmount"
                        disabled={fieldsDisabled}
                      />
                      <FieldError name="subscriptionAmount" />
                    </EntryRow>
                    <EntryRow label="Address">
                      <Field as="textarea" name="addressText" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Branch (group)">
                      <Field name="branchName" disabled />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Info size={15} aria-hidden="true" />
                  Nominee Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Name">
                      <Field name="nomineeName" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Relation">
                      <Field name="nomineeRelation" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Door No">
                      <Field name="nomineeDoorNo" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Street Name">
                      <Field name="nomineeStreet" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Address">
                      <Field as="textarea" name="nomineeAddress" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Phone">
                      <Field name="nomineePhone" disabled={fieldsDisabled} />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Age">
                      <Field name="nomineeAge" disabled={fieldsDisabled} />
                    </EntryRow>
                    <CheckRow
                      name="nomineeFillSubscriberAddress"
                      label="Fill Address"
                      checkText="Subscriber Address"
                      disabled={fieldsDisabled}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        void setFieldValue(
                          'nomineeFillSubscriberAddress',
                          event.target.checked
                        );
                        if (event.target.checked && values.memberId) {
                          void applyNomineeFromSubscriber(
                            values.memberId,
                            values.addressCorr,
                            setFieldValue
                          );
                        }
                      }}
                    />
                    <EntryRow label="City">
                      <Field name="nomineeCity" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="District">
                      <Field name="nomineeDistrict" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="State">
                      <Field name="nomineeState" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Country">
                      <Field name="nomineeCountry" disabled={fieldsDisabled} />
                    </EntryRow>
                    <EntryRow label="Pin Code">
                      <Field name="nomineePin" disabled={fieldsDisabled} />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <div className="cg-entry-actions">
                <div className="cg-entry-buttons">
                  {!readOnly && !locked && canSave ? (
                    <button
                      type="submit"
                      className="cg-entry-save"
                      disabled={isSubmitting}
                    >
                      <Save size={14} />
                      {isSubmitting ? 'Saving' : 'Save'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="cg-entry-cancel"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    <X size={14} />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    className="cg-entry-list"
                    onClick={() => navigate(LIST_PATH)}
                  >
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
