/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the enrollment form page.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Banknote,
  Briefcase,
  Building2,
  Calendar,
  Hash,
  Home,
  Layers3,
  List,
  MapPin,
  Phone,
  Save,
  Send,
  Ticket,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { IconField } from '../../components/ui';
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

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the EnrollmentFormPageProps type.
*/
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

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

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
 * This function is used to define the addressLines type.
*/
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

/*
 * This function is used to define the EnrollmentFormPage type.
*/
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
      <div className="emp-page emp-page--flat">
        <div className="emp-form-shell emp-form-shell--single member-form--dense">
          <section className="emp-form-main">
            <div className="emp-form-header emp-form-header--inline">
              <UserRound size={16} className="text-primary" />
              <div className="emp-form-header-copy">
                <h2>{title}</h2>
              </div>
            </div>
            <div className="alert alert-danger">{loadError}</div>
            <Link to={LIST_PATH} className="btn btn-sm btn-outline-primary">
              Go List
            </Link>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="emp-page emp-page--flat">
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
              <div className="emp-form-shell emp-form-shell--single member-form--dense">
                <section className="emp-form-main">
                  <div className="emp-form-header emp-form-header--inline">
                    <UserRound size={16} className="text-primary" />
                    <div className="emp-form-header-copy">
                      <h2>{title}</h2>
                      <p>Branch, group, ticket &amp; nominee in one form.</p>
                    </div>
                  </div>

                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}
                  {locked ? (
                    <div className="alert alert-warning py-2">
                      This enrollment has been withdrawn and cannot be edited.
                    </div>
                  ) : null}

                  <div className="emp-form-body emp-form-body--stacked">
                    <div className="member-panel">
                      <h6 className="member-panel-title">General Information</h6>
                      <div className="row g-1 align-items-end">
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Building2} label="Enrl Branch" required>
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
                          </IconField>
                          <FieldError name="enrollBranchId" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Calendar} label="Enroll Date" required>
                            <Field
                              type="date"
                              name="enrollmentDate"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                          <FieldError name="enrollmentDate" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Building2} label="Branch (group)">
                            <Field name="branchName" className="form-control" disabled />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Layers3} label="Group" required>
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
                          </IconField>
                          <FieldError name="groupId" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Ticket} label="Ticket" required>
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
                          </IconField>
                          <FieldError name="ticketNumber" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Banknote} label="Payment Mode">
                            <Field
                              as="select"
                              name="paymentMode"
                              className="form-select"
                              disabled={fieldsDisabled}
                            >
                              <option value="Monthly">Monthly</option>
                              <option value="Weekly">Weekly</option>
                              <option value="Daily">Daily</option>
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={UserRound} label="Sub Name" required>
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
                          </IconField>
                          <FieldError name="memberId" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Phone} label="Mobile">
                            <Field name="mobileNumber" className="form-control" disabled />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Users} label="Business Agent">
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
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Briefcase} label="Business Type">
                            <Field name="businessType" className="form-control" disabled={fieldsDisabled} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Users} label="Collection Agent">
                            <Field
                              as="select"
                              name="collectionAgentId"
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
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Home} label="Address Corr">
                            <Field
                              as="select"
                              name="addressCorr"
                              className="form-select"
                              disabled={fieldsDisabled}
                            >
                              <option value="Home">Home</option>
                              <option value="Office">Office</option>
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={MapPin} label="Area">
                            <Field as="select" name="areaId" className="form-select" disabled={fieldsDisabled}>
                              <option value="">Select area</option>
                              {areas.map((area) => (
                                <option key={area.areaId} value={String(area.areaId)}>
                                  {area.areaName}
                                </option>
                              ))}
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Banknote} label="Subscription Amount">
                            <Field
                              type="number"
                              name="subscriptionAmount"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                          <FieldError name="subscriptionAmount" />
                        </div>
                        <div className="col-12 col-lg-4">
                          <IconField icon={MapPin} label="Address">
                            <Field
                              as="textarea"
                              name="addressText"
                              className="form-control form-control--inline"
                              rows={1}
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2 d-flex align-items-end pb-1">
                          <label className="form-check mb-0">
                            <Field
                              type="checkbox"
                              name="subscriberEligible"
                              className="form-check-input"
                              disabled={fieldsDisabled}
                            />
                            <span className="form-check-label">Subscriber Eligible</span>
                          </label>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2 d-flex align-items-end pb-1">
                          <label className="form-check mb-0">
                            <Field
                              type="checkbox"
                              name="passBookIssued"
                              className="form-check-input"
                              disabled={fieldsDisabled}
                            />
                            <span className="form-check-label">Pass Book Issued</span>
                          </label>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Calendar} label="Pass Book Date">
                            <Field
                              type="date"
                              name="passBookDate"
                              className="form-control"
                              disabled={fieldsDisabled || !values.passBookIssued}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2 d-flex align-items-end pb-1">
                          <label className="form-check mb-0">
                            <Field
                              type="checkbox"
                              name="chitAgreementReceived"
                              className="form-check-input"
                              disabled={fieldsDisabled}
                            />
                            <span className="form-check-label">Chit Agreement</span>
                          </label>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Calendar} label="Agreement Date">
                            <Field
                              type="date"
                              name="chitAgreementDate"
                              className="form-control"
                              disabled={fieldsDisabled || !values.chitAgreementReceived}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2 d-flex align-items-end pb-1">
                          <label className="form-check mb-0">
                            <Field
                              type="checkbox"
                              name="intimationCardSend"
                              className="form-check-input"
                              disabled={fieldsDisabled}
                            />
                            <span className="form-check-label">Intimation Card</span>
                          </label>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Send} label="Intimation Mode">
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
                          </IconField>
                        </div>
                      </div>
                    </div>

                    <div className="member-panel">
                      <h6 className="member-panel-title">Nominee Information</h6>
                      <div className="row g-1 align-items-end">
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={UserRound} label="Nominee Name">
                            <Field name="nomineeName" className="form-control" disabled={fieldsDisabled} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Hash} label="Age">
                            <Field name="nomineeAge" className="form-control" disabled={fieldsDisabled} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Users} label="Relation">
                            <Field
                              name="nomineeRelation"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2 d-flex align-items-end pb-1">
                          <label className="form-check mb-0">
                            <Field
                              type="checkbox"
                              name="nomineeFillSubscriberAddress"
                              className="form-check-input"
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
                            <span className="form-check-label">Fill Sub Address</span>
                          </label>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Hash} label="Door No">
                            <Field
                              name="nomineeDoorNo"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={MapPin} label="Street">
                            <Field
                              name="nomineeStreet"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-lg-4">
                          <IconField icon={MapPin} label="Address">
                            <Field
                              as="textarea"
                              name="nomineeAddress"
                              className="form-control form-control--inline"
                              rows={1}
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Building2} label="City">
                            <Field name="nomineeCity" className="form-control" disabled={fieldsDisabled} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={MapPin} label="District">
                            <Field
                              name="nomineeDistrict"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={MapPin} label="State">
                            <Field
                              name="nomineeState"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={MapPin} label="Country">
                            <Field
                              name="nomineeCountry"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Phone} label="Phone">
                            <Field
                              name="nomineePhone"
                              className="form-control"
                              disabled={fieldsDisabled}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-2">
                          <IconField icon={Hash} label="Pin Code">
                            <Field name="nomineePin" className="form-control" disabled={fieldsDisabled} />
                          </IconField>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="emp-form-footer">
                    <div className="emp-form-footer-col emp-form-footer-col--start">
                      <Link
                        to={LIST_PATH}
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                      >
                        <List size={13} />
                        Go List
                      </Link>
                    </div>
                    <div className="emp-form-footer-col emp-form-footer-col--center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                        onClick={() => navigate(LIST_PATH)}
                      >
                        <X size={13} />
                        {readOnly ? 'Close' : 'Cancel'}
                      </button>
                    </div>
                    <div className="emp-form-footer-col emp-form-footer-col--end">
                      {!readOnly && !locked ? (
                        <button
                          type="submit"
                          className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                          disabled={isSubmitting}
                        >
                          <Save size={13} />
                          {isSubmitting ? 'Saving…' : 'Save'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </section>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}