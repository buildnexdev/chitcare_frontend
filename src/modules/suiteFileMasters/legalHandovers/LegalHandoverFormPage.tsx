/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the legal handover form page for the suite file masters legal handovers.
 */
import { Formik, Form, Field } from 'formik';
import { ClipboardCheck, FileText, UserRound, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  HANDOVER_STATUSES,
  legalHandoverApi,
  emptyLegalHandoverForm,
  type FinancePreview,
  type GroupMemberOption,
  type InstallmentRow,
  type LegalHandoverFormValues,
  type LegalHandoverRecord,
} from '../../../services/legalHandoverService';

const LIST_PATH = '/suite-file-masters/legal-handovers';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  chitGroupId: Yup.string().required('Group & chit no is required'),
  groupMemberId: Yup.string().required('Subscriber is required'),
  rateOfInterest: Yup.string().required('Rate of interest is required'),
});

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        maximumFractionDigits: 2,
      });

/*
 * This function is used to define the num type.
*/
const num = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/*
 * This function is used to define the recalcClaim type.
*/
const recalcClaim = (values: LegalHandoverFormValues) =>
  (
    num(values.principalOutstanding) +
    num(values.interestAmount) +
    num(values.penaltyAmount) +
    num(values.otherCharges)
  ).toFixed(2);

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: LegalHandoverRecord): LegalHandoverFormValues => ({
  handoverReference: record.handoverReference ?? '',
  branchId: String(record.branchId),
  chitGroupId: String(record.chitGroupId),
  groupMemberId: String(record.groupMemberId),
  chitNumber: record.chitNumber ?? '',
  subscriberName: record.subscriberName ?? '',
  chitAgreementDate: record.chitAgreementDate
    ? String(record.chitAgreementDate).slice(0, 10)
    : '',
  declarationDate: record.declarationDate ? String(record.declarationDate).slice(0, 10) : '',
  rateOfInterest: String(record.rateOfInterest ?? 0),
  principalOutstanding: String(record.principalOutstanding ?? 0),
  totalDues: String(record.totalDues ?? 0),
  totalPaidAmount: String(record.totalPaidAmount ?? 0),
  interestAmount: String(record.interestAmount ?? 0),
  penaltyAmount: String(record.penaltyAmount ?? 0),
  otherCharges: String(record.otherCharges ?? 0),
  totalClaimAmount: String(record.totalClaimAmount ?? 0),
  handoverDate: record.handoverDate ? String(record.handoverDate).slice(0, 10) : '',
  legalDepartmentId: record.legalDepartmentId ? String(record.legalDepartmentId) : '',
  assignedAdvocateId: record.assignedAdvocateId ? String(record.assignedAdvocateId) : '',
  handoverRemarks: record.handoverRemarks ?? '',
  supportingDocuments: record.supportingDocuments ?? '',
  handoverStatus: record.handoverStatus ?? 'Draft',
});

/*
 * This function is used to define the buildPayload type.
*/
const buildPayload = (values: LegalHandoverFormValues, installmentHistory: InstallmentRow[]) => ({
  handoverReference: values.handoverReference.trim() || null,
  branchId: Number(values.branchId),
  chitGroupId: Number(values.chitGroupId),
  groupMemberId: Number(values.groupMemberId),
  chitNumber: values.chitNumber.trim() || null,
  subscriberName: values.subscriberName.trim() || null,
  chitAgreementDate: values.chitAgreementDate || null,
  declarationDate: values.declarationDate || null,
  rateOfInterest: num(values.rateOfInterest),
  principalOutstanding: num(values.principalOutstanding),
  totalDues: num(values.totalDues),
  totalPaidAmount: num(values.totalPaidAmount),
  interestAmount: num(values.interestAmount),
  penaltyAmount: num(values.penaltyAmount),
  otherCharges: num(values.otherCharges),
  totalClaimAmount: num(values.totalClaimAmount),
  handoverDate: values.handoverDate || null,
  legalDepartmentId: values.legalDepartmentId ? Number(values.legalDepartmentId) : null,
  assignedAdvocateId: values.assignedAdvocateId ? Number(values.assignedAdvocateId) : null,
  handoverRemarks: values.handoverRemarks.trim() || null,
  supportingDocuments: values.supportingDocuments.trim() || null,
  handoverStatus: values.handoverStatus || 'Draft',
  installmentHistory,
});

/*
 * This function is used to define the DuePanel type.
*/
type DuePanel = {
  memberName: string;
  memberAddress: string;
  runningInstallment: string;
  paidUpTo: string;
  payable: string;
  paid: string;
  balance: string;
  flAmount: string;
  principalAmount: string;
  dueFrom: string;
  dueDays: string;
};

/*
 * This function is used to define the emptyDuePanel type.
*/
const emptyDuePanel = (): DuePanel => ({
  memberName: '',
  memberAddress: '',
  runningInstallment: '',
  paidUpTo: '',
  payable: '',
  paid: '',
  balance: '',
  flAmount: '',
  principalAmount: '',
  dueFrom: '',
  dueDays: '',
});

/*
 * This function is used to define the panelFromPreview type.
*/
const panelFromPreview = (preview: FinancePreview): DuePanel => ({
  memberName: preview.subscriberName || '',
  memberAddress: preview.memberAddress || '',
  runningInstallment: preview.runningInstallment || '',
  paidUpTo: preview.paidUpTo || '',
  payable: money(preview.payable ?? preview.totalDues),
  paid: money(preview.paid ?? preview.totalPaidAmount),
  balance: money(preview.balance ?? preview.principalOutstanding),
  flAmount: money(preview.flAmount ?? preview.principalOutstanding),
  principalAmount: money(
    preview.principalAmount ?? preview.flAmount ?? preview.principalOutstanding
  ),
  dueFrom: preview.dueFrom || '',
  dueDays:
    preview.dueDays === null || preview.dueDays === undefined ? '' : String(preview.dueDays),
});

/*
 * This function is used to define the DueRow type.
*/
function DueRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="sf-due-row">
      <span>{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  );
}

/*
 * This function is used to define the LegalHandoverFormPage type.
*/
export default function LegalHandoverFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1' || location.pathname.endsWith('/view');
  const handoverId = id ? Number(id) : null;
  const isEdit = handoverId !== null && !Number.isNaN(handoverId);

  const [record, setRecord] = useState<LegalHandoverRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [installmentHistory, setInstallmentHistory] = useState<InstallmentRow[]>([]);
  const [duePanel, setDuePanel] = useState<DuePanel>(emptyDuePanel());

  const title = readOnly
    ? 'View Legal Handover'
    : isEdit
      ? 'Edit Legal Handover'
      : 'Hand Over To Legal Department';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || handoverId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await legalHandoverApi.get(handoverId);
        if (cancelled) return;
        setRecord(data);
        setInstallmentHistory((data.installmentHistory as InstallmentRow[]) ?? []);
        setDuePanel({
          memberName: data.subscriberName || '',
          memberAddress: '',
          runningInstallment: '',
          paidUpTo: '',
          payable: money(data.totalDues),
          paid: money(data.totalPaidAmount),
          balance: money(data.principalOutstanding),
          flAmount: money(data.principalOutstanding),
          principalAmount: money(data.principalOutstanding),
          dueFrom: '',
          dueDays: '',
        });
        if (data.chitGroupId) {
          const members = await legalHandoverApi.groupMembers(data.chitGroupId);
          if (!cancelled) setGroupMembers(members.data ?? []);
        }
        try {
          const preview = await legalHandoverApi.financePreview(
            data.groupMemberId,
            Number(data.rateOfInterest)
          );
          if (!cancelled) setDuePanel(panelFromPreview(preview));
        } catch {
          // keep snapshot panel values
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(getApiMessage(err, 'Unable to load legal handover.'));
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, handoverId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyLegalHandoverForm()),
    [record]
  );

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : [];

  const applyFinancePreview = async (
    groupMemberId: string,
    rateOfInterest: string,
    setFieldValue: (field: string, value: string) => void,
    otherCharges?: string
  ) => {
    if (!groupMemberId) {
      setDuePanel(emptyDuePanel());
      setInstallmentHistory([]);
      return;
    }
    try {
      const preview = await legalHandoverApi.financePreview(
        Number(groupMemberId),
        num(rateOfInterest)
      );
      setFieldValue('chitNumber', preview.chitNumber ?? '');
      setFieldValue('subscriberName', preview.subscriberName ?? '');
      setFieldValue(
        'chitAgreementDate',
        preview.chitAgreementDate ? String(preview.chitAgreementDate).slice(0, 10) : ''
      );
      setFieldValue('principalOutstanding', String(preview.principalOutstanding));
      setFieldValue('totalDues', String(preview.totalDues));
      setFieldValue('totalPaidAmount', String(preview.totalPaidAmount));
      setFieldValue('interestAmount', String(preview.interestAmount));
      setFieldValue('penaltyAmount', String(preview.penaltyAmount));
      const other = otherCharges ?? '0';
      setFieldValue('otherCharges', other);
      setFieldValue(
        'totalClaimAmount',
        (
          preview.principalOutstanding +
          preview.interestAmount +
          preview.penaltyAmount +
          num(other)
        ).toFixed(2)
      );
      setFieldValue('rateOfInterest', String(preview.rateOfInterest));
      setInstallmentHistory(preview.installmentHistory ?? []);
      setDuePanel(panelFromPreview(preview));
    } catch {
      setInstallmentHistory([]);
      setDuePanel(emptyDuePanel());
    }
  };

  return (
    <MasterFormShell
      icon={<FileText size={18} />}
      title={title}
      subtitle="Subscriber dues and penalty details handed over for suit preparation."
      listPath={LIST_PATH}
      listLabel="Legal Handovers"
    >
      <MasterFormState loading={isEdit && loadingRecord} error={loadError} />
      {!(isEdit && loadingRecord) && !loadError ? (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const payload = buildPayload(
                { ...values, totalClaimAmount: recalcClaim(values) },
                installmentHistory
              );
              if (isEdit && handoverId) {
                await legalHandoverApi.update(handoverId, payload);
              } else {
                await legalHandoverApi.create(payload);
              }
              navigate(LIST_PATH, {
                state: {
                  flash: `Legal handover ${isEdit ? 'updated' : 'created'} successfully.`,
                },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save handover.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => (
            <Form noValidate>
              <MasterSection icon={<UserRound size={15} />} title="Subscriber & Chit">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="branchId">
                      Branch
                    </ReqLabel>
                    <Field
                      as="select"
                      id="branchId"
                      name="branchId"
                      className="form-select"
                      disabled={readOnly}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('branchId', event.target.value);
                        void setFieldValue('chitGroupId', '');
                        void setFieldValue('groupMemberId', '');
                        void setFieldValue('chitNumber', '');
                        void setFieldValue('subscriberName', '');
                        setGroupMembers([]);
                        setInstallmentHistory([]);
                        setDuePanel(emptyDuePanel());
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
                  <div className="col-8 col-md-4 col-lg-3">
                    <ReqLabel required htmlFor="chitGroupId">
                      Chit Group
                    </ReqLabel>
                    <Field
                      as="select"
                      id="chitGroupId"
                      name="chitGroupId"
                      className="form-select"
                      disabled={readOnly || !values.branchId}
                      onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                        const groupId = event.target.value;
                        void setFieldValue('chitGroupId', groupId);
                        void setFieldValue('groupMemberId', '');
                        void setFieldValue('chitNumber', '');
                        void setFieldValue('subscriberName', '');
                        setInstallmentHistory([]);
                        setDuePanel(emptyDuePanel());
                        if (groupId) {
                          const result = await legalHandoverApi.groupMembers(Number(groupId));
                          setGroupMembers(result.data ?? []);
                        } else {
                          setGroupMembers([]);
                        }
                      }}
                    >
                      <option value="">{values.branchId ? 'Select group' : 'Select branch first'}</option>
                      {groupsForBranch(values.branchId).map((group) => (
                        <option key={group.groupId} value={String(group.groupId)}>
                          {group.groupCode}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="chitGroupId" />
                  </div>
                  <div className="col-4 col-md-2 col-lg-1">
                    <ReqLabel htmlFor="chitNumber">Chit No</ReqLabel>
                    <Field id="chitNumber" name="chitNumber" className="form-control" disabled />
                  </div>
                  <div className="col-12 col-lg-4">
                    <ReqLabel required htmlFor="groupMemberId">
                      Subscriber
                    </ReqLabel>
                    <Field
                      as="select"
                      id="groupMemberId"
                      name="groupMemberId"
                      className="form-select"
                      disabled={readOnly || !values.chitGroupId}
                      onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                        const memberId = event.target.value;
                        void setFieldValue('groupMemberId', memberId);
                        const member = groupMembers.find(
                          (item) => String(item.groupMemberId) === memberId
                        );
                        if (member) {
                          void setFieldValue('chitNumber', member.chitNumber ?? '');
                          void setFieldValue('subscriberName', member.subscriberName);
                        }
                        await applyFinancePreview(
                          memberId,
                          values.rateOfInterest,
                          (field, value) => void setFieldValue(field, value),
                          values.otherCharges
                        );
                      }}
                    >
                      <option value="">
                        {values.chitGroupId ? 'Select subscriber' : 'Select chit group first'}
                      </option>
                      {groupMembers.map((member) => (
                        <option key={member.groupMemberId} value={String(member.groupMemberId)}>
                          {member.chitNumber ?? member.memberCode} — {member.subscriberName}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="groupMemberId" />
                  </div>
                  <div className="col-12 col-md-4">
                    <ReqLabel htmlFor="chitAgreementDate">Chit Agreement Date</ReqLabel>
                    <Field
                      id="chitAgreementDate"
                      name="chitAgreementDate"
                      type="date"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <ReqLabel htmlFor="declarationDate">Declaration Date</ReqLabel>
                    <Field
                      id="declarationDate"
                      name="declarationDate"
                      type="date"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <ReqLabel required htmlFor="rateOfInterest">
                      Rate of Interest (%)
                    </ReqLabel>
                    <Field
                      id="rateOfInterest"
                      name="rateOfInterest"
                      inputMode="decimal"
                      className="form-control"
                      disabled={readOnly}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        void setFieldValue('rateOfInterest', event.target.value);
                        void applyFinancePreview(
                          values.groupMemberId,
                          event.target.value,
                          (field, value) => void setFieldValue(field, value),
                          values.otherCharges
                        );
                      }}
                    />
                    <MasterFieldError name="rateOfInterest" />
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<ClipboardCheck size={15} />} title="Handover Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel htmlFor="handoverDate">Handover Date</ReqLabel>
                    <Field
                      id="handoverDate"
                      name="handoverDate"
                      type="date"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel htmlFor="handoverStatus">Status</ReqLabel>
                    <Field
                      as="select"
                      id="handoverStatus"
                      name="handoverStatus"
                      className="form-select"
                      disabled={readOnly}
                    >
                      {HANDOVER_STATUSES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel htmlFor="otherCharges">Other Charges</ReqLabel>
                    <Field
                      id="otherCharges"
                      name="otherCharges"
                      inputMode="decimal"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel htmlFor="totalClaim">Total Claim Amount</ReqLabel>
                    <input
                      id="totalClaim"
                      className="form-control fw-semibold"
                      value={money(Number(recalcClaim(values)))}
                      disabled
                    />
                  </div>
                  <div className="col-12">
                    <ReqLabel htmlFor="handoverRemarks">Remarks</ReqLabel>
                    <Field
                      as="textarea"
                      id="handoverRemarks"
                      name="handoverRemarks"
                      rows={2}
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<Wallet size={15} />} title="Member & Due Information">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-lg-5">
                    <div className="sf-due-card">
                      <h6 className="sf-due-title">Member</h6>
                      <DueRow
                        label="Name"
                        value={duePanel.memberName || values.subscriberName}
                      />
                      <DueRow label="Address" value={duePanel.memberAddress} />
                    </div>
                  </div>
                  <div className="col-12 col-lg-7">
                    <div className="sf-due-card">
                      <h6 className="sf-due-title">Dues</h6>
                      <div className="sf-due-grid">
                        <DueRow label="Running Instalment" value={duePanel.runningInstallment} />
                        <DueRow label="Paid Up To" value={duePanel.paidUpTo} />
                        <DueRow label="Payable" value={duePanel.payable} />
                        <DueRow label="Paid" value={duePanel.paid} />
                        <DueRow label="Balance" value={duePanel.balance} />
                        <DueRow label="F.L. Amount" value={duePanel.flAmount} />
                        <DueRow label="Principal Amount" value={duePanel.principalAmount} />
                        <DueRow label="Due From" value={duePanel.dueFrom} />
                        <DueRow label="Due Days" value={duePanel.dueDays} />
                      </div>
                    </div>
                  </div>
                </div>
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Handover' : 'Save Handover'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
