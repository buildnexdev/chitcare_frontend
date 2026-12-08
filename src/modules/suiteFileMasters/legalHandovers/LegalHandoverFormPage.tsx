import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FileText, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  legalHandoverApi,
  emptyLegalHandoverForm,
  type FinancePreview,
  type GroupMemberOption,
  type InstallmentRow,
  type LegalHandoverFormValues,
  type LegalHandoverRecord,
} from '../../../services/legalHandoverService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/legal-handovers';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  chitGroupId: Yup.string().required('Group & chit no is required'),
  groupMemberId: Yup.string().required('Subscriber is required'),
  rateOfInterest: Yup.string().required('Rate of interest is required'),
});

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        maximumFractionDigits: 2,
      });

const num = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const recalcClaim = (values: LegalHandoverFormValues) =>
  (
    num(values.principalOutstanding) +
    num(values.interestAmount) +
    num(values.penaltyAmount) +
    num(values.otherCharges)
  ).toFixed(2);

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

export default function LegalHandoverFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly
    ? 'View Legal Handover'
    : isEdit
      ? 'Edit Hand Over To Legal Dept'
      : 'Hand Over To Legal Dept For Suit Preparation Entry';
  const description = readOnly
    ? 'View dues and penalty information handed over for suit preparation.'
    : 'Enter dues and penalty information for a subscriber before legal suit preparation.';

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

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading legal handover...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Legal Handovers List" />
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <PageHeader
        title={title}
        description={description}
        backTo={LIST_PATH}
        backLabel="Back to Legal Handovers List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = buildPayload(
              { ...values, totalClaimAmount: recalcClaim(values) },
              installmentHistory
            );
            if (isEdit && handoverId) {
              await legalHandoverApi.update(handoverId, payload);
              setSuccessMessage('Legal handover updated successfully.');
            } else {
              await legalHandoverApi.create(payload);
              setSuccessMessage('Legal handover saved successfully.');
              helpers.resetForm({ values: emptyLegalHandoverForm() });
              setDuePanel(emptyDuePanel());
              setInstallmentHistory([]);
              setGroupMembers([]);
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save handover.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <FileText size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Hand Over To Legal Department</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Subscriber selection with member and due information preview
                  </p>
                </div>
              </div>

              <div className="row g-4">
                <div className="col-lg-6">
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label">
                        Branch <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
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
                      <ErrorMessage
                        name="branchId"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-8">
                      <label className="form-label">
                        Group & Chit No <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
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
                        <option value="">Select group</option>
                        {groupsForBranch(values.branchId).map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupCode}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage
                        name="chitGroupId"
                        component="div"
                        className="text-danger small"
                      />
                    </div>
                    <div className="col-4">
                      <label className="form-label">Chit No</label>
                      <Field name="chitNumber" className="form-control" disabled />
                    </div>

                    <div className="col-12">
                      <label className="form-label">
                        Subscriber <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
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
                        <option value="">Select subscriber</option>
                        {groupMembers.map((member) => (
                          <option
                            key={member.groupMemberId}
                            value={String(member.groupMemberId)}
                          >
                            {member.chitNumber ?? member.memberCode} — {member.subscriberName}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage
                        name="groupMemberId"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Chit Agmt. Date</label>
                      <Field
                        name="chitAgreementDate"
                        type="date"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Decla. Date</label>
                      <Field
                        name="declarationDate"
                        type="date"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">
                        Rate of Interest <span className="text-danger">*</span>
                      </label>
                      <Field
                        name="rateOfInterest"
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
                      <ErrorMessage
                        name="rateOfInterest"
                        component="div"
                        className="text-danger small"
                      />
                    </div>
                  </div>
                </div>

                <div className="col-lg-6">
                  <div className="border rounded p-3 mb-3 bg-light">
                    <h6 className="text-uppercase fw-bold small mb-3 text-secondary">
                      Member Information
                    </h6>
                    <div className="row g-2 small">
                      <div className="col-4 text-muted">Name</div>
                      <div className="col-8 fw-semibold">
                        {duePanel.memberName || values.subscriberName || '—'}
                      </div>
                      <div className="col-4 text-muted">Address</div>
                      <div className="col-8">{duePanel.memberAddress || '—'}</div>
                    </div>
                  </div>

                  <div className="border rounded p-3 bg-light">
                    <h6 className="text-uppercase fw-bold small mb-3 text-secondary">
                      Due Information
                    </h6>
                    <div className="row g-2 small">
                      <div className="col-5 text-muted">Running Insta.</div>
                      <div className="col-7 text-danger fw-semibold">
                        {duePanel.runningInstallment || '—'}
                      </div>
                      <div className="col-5 text-muted">Paid Up to</div>
                      <div className="col-7 text-danger fw-semibold">
                        {duePanel.paidUpTo || '—'}
                      </div>
                      <div className="col-5 text-muted">Payable</div>
                      <div className="col-7 text-danger fw-semibold">{duePanel.payable || '—'}</div>
                      <div className="col-5 text-muted">Paid</div>
                      <div className="col-7 text-danger fw-semibold">{duePanel.paid || '—'}</div>
                      <div className="col-5 text-muted">Balance</div>
                      <div className="col-7 text-danger fw-semibold">{duePanel.balance || '—'}</div>
                      <div className="col-5 text-muted">F.L. Amount</div>
                      <div className="col-7 text-danger fw-semibold">
                        {duePanel.flAmount || '—'}
                      </div>
                      <div className="col-5 text-muted">Principal Amount</div>
                      <div className="col-7 text-danger fw-semibold">
                        {duePanel.principalAmount || '—'}
                      </div>
                      <div className="col-5 text-muted">Due From</div>
                      <div className="col-7 text-danger fw-semibold">
                        {duePanel.dueFrom || '—'}
                      </div>
                      <div className="col-5 text-muted">Due Days</div>
                      <div className="col-7 text-danger fw-semibold">
                        {duePanel.dueDays || '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {status ? <div className="alert alert-danger py-2 mb-3">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-3">{successMessage}</div>
            ) : null}

            <div className="emp-entry-actions">
              {!readOnly ? (
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                disabled={isSubmitting}
                onClick={() => {
                  if (readOnly) return;
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({ values: isEdit ? initialValues : emptyLegalHandoverForm() });
                  setSuccessMessage(null);
                  if (!isEdit) {
                    setDuePanel(emptyDuePanel());
                    setInstallmentHistory([]);
                    setGroupMembers([]);
                  }
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4"
              >
                <List size={15} />
                Go To List
              </Link>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
