import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Building2, FileText, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { advocateApi, type AdvocateRecord } from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { departmentApi, type DepartmentRecord } from '../../../services/departmentService';
import {
  legalHandoverApi,
  emptyLegalHandoverForm,
  HANDOVER_STATUSES,
  type GroupMemberOption,
  type InstallmentRow,
  type LegalHandoverFormValues,
  type LegalHandoverRecord,
} from '../../../services/legalHandoverService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/legal-handovers';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  chitGroupId: Yup.string().required('Chit group is required'),
  groupMemberId: Yup.string().required('Subscriber is required'),
  rateOfInterest: Yup.string().required('Rate of interest is required'),
});

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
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
  chitAgreementDate: record.chitAgreementDate ? String(record.chitAgreementDate).slice(0, 10) : '',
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
  handoverStatus: values.handoverStatus,
  installmentHistory,
});

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

export default function LegalHandoverFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const handoverId = id ? Number(id) : null;
  const isEdit = handoverId !== null && !Number.isNaN(handoverId);

  const [record, setRecord] = useState<LegalHandoverRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [advocates, setAdvocates] = useState<AdvocateRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [installmentHistory, setInstallmentHistory] = useState<InstallmentRow[]>([]);

  const title = readOnly ? 'View Legal Handover' : isEdit ? 'Edit Legal Handover' : 'Add Legal Handover';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult, deptResult, advResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        departmentApi.list({ page: 1, pageSize: 500, status: 'Active' }),
        advocateApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
      setDepartments(deptResult.data);
      setAdvocates(advResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
      setDepartments([]);
      setAdvocates([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || handoverId === null) return;
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await legalHandoverApi.get(handoverId);
        if (cancelled) return;
        setRecord(data);
        setInstallmentHistory(data.installmentHistory ?? []);
        if (data.chitGroupId) {
          const members = await legalHandoverApi.groupMembers(data.chitGroupId);
          if (!cancelled) setGroupMembers(members.data ?? []);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
              'Unable to load legal handover.'
          );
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
    branchId ? allGroups.filter((g) => g.branchId === Number(branchId)) : [];

  const departmentsForBranch = (branchId: string) =>
    branchId ? departments.filter((d) => d.branchId === Number(branchId)) : departments;

  const advocatesForBranch = (branchId: string) =>
    branchId ? advocates.filter((a) => a.branchId === Number(branchId)) : advocates;

  const applyFinancePreview = async (
    groupMemberId: string,
    rateOfInterest: string,
    setFieldValue: (field: string, value: string) => void,
    otherCharges?: string
  ) => {
    if (!groupMemberId) return;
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
    } catch {
      setInstallmentHistory([]);
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading legal handover...</p>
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
            if (readOnly) return;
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
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save handover.'
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => (
            <Form>
              {status && <div className="alert alert-danger py-2">{status}</div>}

              <section className="branch-form-section mb-3">
                <FormSectionHint icon={<FileText size={18} />} subtitle="A — Chit & subscriber" />
                <div className="row g-2">
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Reference</label>
                    <Field
                      name="handoverReference"
                      className="form-control"
                      placeholder="Auto LH###"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Branch <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Building2 size={16} />
                      </span>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select"
                        disabled={readOnly}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('branchId', e.target.value);
                          void setFieldValue('chitGroupId', '');
                          void setFieldValue('groupMemberId', '');
                          setGroupMembers([]);
                          setInstallmentHistory([]);
                        }}
                      >
                        <option value="">Select branch</option>
                        {branches.map((b) => (
                          <option key={b.branchID} value={String(b.branchID)}>
                            {b.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <FieldError name="branchId" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Chit Group <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      name="chitGroupId"
                      className="form-select"
                      disabled={readOnly || !values.branchId}
                      onChange={async (e: ChangeEvent<HTMLSelectElement>) => {
                        const gid = e.target.value;
                        void setFieldValue('chitGroupId', gid);
                        void setFieldValue('groupMemberId', '');
                        setInstallmentHistory([]);
                        if (gid) {
                          const res = await legalHandoverApi.groupMembers(Number(gid));
                          setGroupMembers(res.data ?? []);
                        } else {
                          setGroupMembers([]);
                        }
                      }}
                    >
                      <option value="">Select group</option>
                      {groupsForBranch(values.branchId).map((g) => (
                        <option key={g.groupId} value={String(g.groupId)}>
                          {g.groupCode}
                        </option>
                      ))}
                    </Field>
                    <FieldError name="chitGroupId" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Subscriber <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      name="groupMemberId"
                      className="form-select"
                      disabled={readOnly || !values.chitGroupId}
                      onChange={async (e: ChangeEvent<HTMLSelectElement>) => {
                        const mid = e.target.value;
                        void setFieldValue('groupMemberId', mid);
                        const member = groupMembers.find((m) => String(m.groupMemberId) === mid);
                        if (member) {
                          void setFieldValue('chitNumber', member.chitNumber ?? '');
                          void setFieldValue('subscriberName', member.subscriberName);
                        }
                        await applyFinancePreview(
                          mid,
                          values.rateOfInterest,
                          (f, v) => void setFieldValue(f, v),
                          values.otherCharges
                        );
                      }}
                    >
                      <option value="">Select chit / subscriber</option>
                      {groupMembers.map((m) => (
                        <option key={m.groupMemberId} value={String(m.groupMemberId)}>
                          {m.chitNumber ?? m.memberCode} — {m.subscriberName}
                        </option>
                      ))}
                    </Field>
                    <FieldError name="groupMemberId" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Chit Number</label>
                    <Field name="chitNumber" className="form-control" disabled />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label branch-form-label">Subscriber</label>
                    <Field name="subscriberName" className="form-control" disabled />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Agreement Date</label>
                    <Field
                      name="chitAgreementDate"
                      type="date"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Declaration Date</label>
                    <Field
                      name="declarationDate"
                      type="date"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mb-3">
                <h6 className="branch-form-section-title">B — Finance</h6>
                <div className="row g-2">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Rate of Interest (%) <span className="req">*</span>
                    </label>
                    <Field
                      name="rateOfInterest"
                      className="form-control"
                      disabled={readOnly}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        void setFieldValue('rateOfInterest', e.target.value);
                        void applyFinancePreview(
                          values.groupMemberId,
                          e.target.value,
                          (f, v) => void setFieldValue(f, v),
                          values.otherCharges
                        );
                      }}
                    />
                    <FieldError name="rateOfInterest" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Principal Outstanding</label>
                    <Field name="principalOutstanding" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Total Dues</label>
                    <Field name="totalDues" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Total Paid</label>
                    <Field name="totalPaidAmount" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Interest</label>
                    <Field name="interestAmount" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Penalty</label>
                    <Field name="penaltyAmount" className="form-control" disabled />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Other Charges</label>
                    <Field
                      name="otherCharges"
                      className="form-control"
                      disabled={readOnly}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        void setFieldValue('otherCharges', e.target.value);
                        void setFieldValue(
                          'totalClaimAmount',
                          recalcClaim({ ...values, otherCharges: e.target.value })
                        );
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Total Claim</label>
                    <Field name="totalClaimAmount" className="form-control fw-semibold" disabled />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mb-3">
                <h6 className="branch-form-section-title">C — Installment history</h6>
                <div className="table-responsive">
                  <table className="table table-sm table-bordered mb-0">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th className="text-end">Due</th>
                        <th className="text-end">Paid</th>
                        <th className="text-end">Balance</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {installmentHistory.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-muted text-center py-2">
                            Select subscriber to load installments.
                          </td>
                        </tr>
                      ) : (
                        installmentHistory.map((row) => (
                          <tr key={row.installment}>
                            <td>{row.installment}</td>
                            <td className="text-end">{money(row.dueAmount)}</td>
                            <td className="text-end">{money(row.paidAmount)}</td>
                            <td className="text-end">{money(row.balance)}</td>
                            <td>{row.status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="branch-form-section">
                <h6 className="branch-form-section-title">D — Handover</h6>
                <div className="row g-2">
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Handover Date</label>
                    <Field
                      name="handoverDate"
                      type="date"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Legal Department</label>
                    <Field
                      as="select"
                      name="legalDepartmentId"
                      className="form-select"
                      disabled={readOnly}
                    >
                      <option value="">Select department</option>
                      {departmentsForBranch(values.branchId).map((d) => (
                        <option key={d.departmentId} value={String(d.departmentId)}>
                          {d.departmentName}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Assigned Advocate</label>
                    <Field
                      as="select"
                      name="assignedAdvocateId"
                      className="form-select"
                      disabled={readOnly}
                    >
                      <option value="">Select advocate</option>
                      {advocatesForBranch(values.branchId).map((a) => (
                        <option key={a.advocateId} value={String(a.advocateId)}>
                          {a.advocateName}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Handover Status</label>
                    <Field
                      as="select"
                      name="handoverStatus"
                      className="form-select"
                      disabled={readOnly}
                    >
                      {HANDOVER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Remarks</label>
                    <Field
                      as="textarea"
                      name="handoverRemarks"
                      className="form-control"
                      rows={2}
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Supporting Documents</label>
                    <Field
                      name="supportingDocuments"
                      className="form-control"
                      placeholder="File path or document name"
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </section>

              <div className="d-flex justify-content-end gap-2 border-top pt-3 mt-3">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(LIST_PATH)}
                >
                  {readOnly ? 'Back' : 'Cancel'}
                </button>
                {!readOnly && (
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
          ← Back to legal handovers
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
