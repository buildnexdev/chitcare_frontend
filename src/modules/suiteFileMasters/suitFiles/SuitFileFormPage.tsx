import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Building2, Gavel, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { advocateApi, type AdvocateRecord } from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { courtApi, type CourtRecord } from '../../../services/courtService';
import {
  legalHandoverApi,
  type GroupMemberOption,
} from '../../../services/legalHandoverService';
import { suitCauseApi, type SuitCauseRecord } from '../../../services/suitCauseService';
import {
  suitFileApi,
  emptySuitFileForm,
  CASE_STATUSES,
  type SuitFileFormValues,
  type SuitFileRecord,
} from '../../../services/suitFileService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/suit-files';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  chitGroupId: Yup.string().required('Chit group is required'),
  groupMemberId: Yup.string().required('Chit number is required'),
});

const num = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const calcClaim = (values: SuitFileFormValues) =>
  (
    num(values.principalAmount) +
    num(values.interestAmount) +
    num(values.legalCostAmount) +
    num(values.previousDue)
  ).toFixed(2);

const calcDue = (values: SuitFileFormValues, claim?: string) =>
  (num(claim ?? values.claimAmount) - num(values.lessPaid) - num(values.lessAtCredit)).toFixed(2);

const recordToForm = (record: SuitFileRecord): SuitFileFormValues => ({
  suitFileCode: record.suitFileCode ?? '',
  branchId: String(record.branchId),
  chitGroupId: String(record.chitGroupId),
  groupMemberId: String(record.groupMemberId),
  chitNumber: record.chitNumber ?? '',
  subscriberName: record.subscriberName ?? '',
  suitCauseId: record.suitCauseId ? String(record.suitCauseId) : '',
  courtId: record.courtId ? String(record.courtId) : '',
  advocateId: record.advocateId ? String(record.advocateId) : '',
  suitNumber: record.suitNumber ?? '',
  suitFileDate: record.suitFileDate ? String(record.suitFileDate).slice(0, 10) : '',
  principalAmount: String(record.principalAmount ?? 0),
  legalCostAmount: String(record.legalCostAmount ?? 0),
  claimAmount: String(record.claimAmount ?? 0),
  dueAmount: String(record.dueAmount ?? 0),
  paidUpTo: record.paidUpTo ? String(record.paidUpTo).slice(0, 10) : '',
  chitAmount: String(record.chitAmount ?? 0),
  lessPaid: String(record.lessPaid ?? 0),
  lessAtCredit: String(record.lessAtCredit ?? 0),
  previousDue: String(record.previousDue ?? 0),
  interestAmount: String(record.interestAmount ?? 0),
  caseStatus: record.caseStatus ?? 'Draft',
  documentSuitAgreement: record.documentSuitAgreement ?? '',
  documentPaymentStatement: record.documentPaymentStatement ?? '',
  documentLegalNotice: record.documentLegalNotice ?? '',
  documentCourtFiling: record.documentCourtFiling ?? '',
  documentOther: record.documentOther ?? '',
  remarks: record.remarks ?? '',
});

const buildPayload = (values: SuitFileFormValues) => {
  const claim = calcClaim(values);
  const due = calcDue(values, claim);
  return {
    suitFileCode: values.suitFileCode.trim() || null,
    branchId: Number(values.branchId),
    chitGroupId: Number(values.chitGroupId),
    groupMemberId: Number(values.groupMemberId),
    chitNumber: values.chitNumber.trim() || null,
    subscriberName: values.subscriberName.trim() || null,
    suitCauseId: values.suitCauseId ? Number(values.suitCauseId) : null,
    courtId: values.courtId ? Number(values.courtId) : null,
    advocateId: values.advocateId ? Number(values.advocateId) : null,
    suitNumber: values.suitNumber.trim() || null,
    suitFileDate: values.suitFileDate || null,
    principalAmount: num(values.principalAmount),
    legalCostAmount: num(values.legalCostAmount),
    claimAmount: num(claim),
    dueAmount: num(due),
    paidUpTo: values.paidUpTo || null,
    chitAmount: num(values.chitAmount),
    lessPaid: num(values.lessPaid),
    lessAtCredit: num(values.lessAtCredit),
    previousDue: num(values.previousDue),
    interestAmount: num(values.interestAmount),
    caseStatus: values.caseStatus,
    documentSuitAgreement: values.documentSuitAgreement.trim() || null,
    documentPaymentStatement: values.documentPaymentStatement.trim() || null,
    documentLegalNotice: values.documentLegalNotice.trim() || null,
    documentCourtFiling: values.documentCourtFiling.trim() || null,
    documentOther: values.documentOther.trim() || null,
    remarks: values.remarks.trim() || null,
  };
};

const syncFinanceFields = (
  values: SuitFileFormValues,
  setFieldValue: (field: string, value: string) => void
) => {
  const claim = calcClaim(values);
  void setFieldValue('claimAmount', claim);
  void setFieldValue('dueAmount', calcDue(values, claim));
};

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

export default function SuitFileFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const suitFileId = id ? Number(id) : null;
  const isEdit = suitFileId !== null && !Number.isNaN(suitFileId);

  const [record, setRecord] = useState<SuitFileRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [courts, setCourts] = useState<CourtRecord[]>([]);
  const [advocates, setAdvocates] = useState<AdvocateRecord[]>([]);
  const [suitCauses, setSuitCauses] = useState<SuitCauseRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);

  const title = readOnly ? 'View Suit File' : isEdit ? 'Edit Suit File' : 'Add Suit File';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult, causeResult, courtResult, advResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        suitCauseApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        courtApi.list({ page: 1, pageSize: 500, status: 'Active' }),
        advocateApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
      setSuitCauses(causeResult.data);
      setCourts(courtResult.data);
      setAdvocates(advResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
      setSuitCauses([]);
      setCourts([]);
      setAdvocates([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || suitFileId === null) return;
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await suitFileApi.get(suitFileId);
        if (cancelled) return;
        setRecord(data);
        if (data.chitGroupId) {
          const members = await legalHandoverApi.groupMembers(data.chitGroupId);
          if (!cancelled) setGroupMembers(members.data ?? []);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
              'Unable to load suit file.'
          );
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, suitFileId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptySuitFileForm()),
    [record]
  );

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((g) => g.branchId === Number(branchId)) : [];

  const courtsForBranch = (branchId: string) =>
    branchId ? courts.filter((c) => c.branchId === Number(branchId)) : courts;

  const advocatesForBranch = (branchId: string) =>
    branchId ? advocates.filter((a) => a.branchId === Number(branchId)) : advocates;

  const seedFromPreview = async (
    groupMemberId: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    if (!groupMemberId) return;
    try {
      const preview = await legalHandoverApi.financePreview(Number(groupMemberId));
      setFieldValue('chitNumber', preview.chitNumber ?? '');
      setFieldValue('subscriberName', preview.subscriberName ?? '');
      setFieldValue('principalAmount', String(preview.principalOutstanding));
      setFieldValue('chitAmount', String(preview.totalDues));
      setFieldValue('lessPaid', String(preview.totalPaidAmount));
      setFieldValue('interestAmount', String(preview.interestAmount));
    } catch {
      /* manual entry */
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading suit file...</p>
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
              const payload = buildPayload(values);
              if (isEdit && suitFileId) {
                await suitFileApi.update(suitFileId, payload);
              } else {
                await suitFileApi.create(payload);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save suit file.'
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => {
            const onFinanceChange =
              (field: string) => (e: ChangeEvent<HTMLInputElement>) => {
                const next = { ...values, [field]: e.target.value };
                void setFieldValue(field, e.target.value);
                syncFinanceFields(next, (f, v) => void setFieldValue(f, v));
              };

            return (
              <Form>
                {status && <div className="alert alert-danger py-2">{status}</div>}

                <section className="branch-form-section mb-3">
                  <FormSectionHint icon={<Gavel size={18} />} subtitle="A — Case details" />
                  <div className="row g-2">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Suit File Code</label>
                      <Field
                        name="suitFileCode"
                        className="form-control"
                        placeholder="Auto SF###"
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
                            void setFieldValue('courtId', '');
                            void setFieldValue('advocateId', '');
                            setGroupMembers([]);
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
                        Chit Number <span className="req">*</span>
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
                          await seedFromPreview(mid, (f, v) => void setFieldValue(f, v));
                          syncFinanceFields(
                            { ...values, groupMemberId: mid },
                            (f, v) => void setFieldValue(f, v)
                          );
                        }}
                      >
                        <option value="">Select chit</option>
                        {groupMembers.map((m) => (
                          <option key={m.groupMemberId} value={String(m.groupMemberId)}>
                            {m.chitNumber ?? m.memberCode} — {m.subscriberName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="groupMemberId" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Subscriber</label>
                      <Field name="subscriberName" className="form-control" disabled />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Suit Cause</label>
                      <Field as="select" name="suitCauseId" className="form-select" disabled={readOnly}>
                        <option value="">Select cause</option>
                        {suitCauses.map((c) => (
                          <option key={c.suitCauseId} value={String(c.suitCauseId)}>
                            {c.suitCauseName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Court</label>
                      <Field as="select" name="courtId" className="form-select" disabled={readOnly}>
                        <option value="">Select court</option>
                        {courtsForBranch(values.branchId).map((c) => (
                          <option key={c.courtId} value={String(c.courtId)}>
                            {c.courtName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Advocate</label>
                      <Field as="select" name="advocateId" className="form-select" disabled={readOnly}>
                        <option value="">Select advocate</option>
                        {advocatesForBranch(values.branchId).map((a) => (
                          <option key={a.advocateId} value={String(a.advocateId)}>
                            {a.advocateName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Suit Number</label>
                      <Field name="suitNumber" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Suit File Date</label>
                      <Field name="suitFileDate" type="date" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Case Status</label>
                      <Field as="select" name="caseStatus" className="form-select" disabled={readOnly}>
                        {CASE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">B — Amounts</h6>
                  <div className="row g-2">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Principal</label>
                      <Field
                        name="principalAmount"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('principalAmount')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Interest</label>
                      <Field
                        name="interestAmount"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('interestAmount')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Legal Cost</label>
                      <Field
                        name="legalCostAmount"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('legalCostAmount')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Previous Due</label>
                      <Field
                        name="previousDue"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('previousDue')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Claim Amount</label>
                      <Field name="claimAmount" className="form-control fw-semibold" disabled />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Chit Amount</label>
                      <Field
                        name="chitAmount"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('chitAmount')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Less Paid</label>
                      <Field
                        name="lessPaid"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('lessPaid')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Less at Credit</label>
                      <Field
                        name="lessAtCredit"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFinanceChange('lessAtCredit')}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Due Amount</label>
                      <Field name="dueAmount" className="form-control fw-semibold" disabled />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Paid Up To</label>
                      <Field name="paidUpTo" type="date" className="form-control" disabled={readOnly} />
                    </div>
                  </div>
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">C — Documents</h6>
                  <div className="row g-2">
                    {(
                      [
                        ['documentSuitAgreement', 'Suit Agreement'],
                        ['documentPaymentStatement', 'Payment Statement'],
                        ['documentLegalNotice', 'Legal Notice'],
                        ['documentCourtFiling', 'Court Filing'],
                        ['documentOther', 'Other'],
                      ] as const
                    ).map(([name, label]) => (
                      <div className="col-md-6" key={name}>
                        <label className="form-label branch-form-label">{label}</label>
                        <Field
                          name={name}
                          className="form-control"
                          placeholder="File path or name"
                          disabled={readOnly}
                        />
                      </div>
                    ))}
                    <div className="col-12">
                      <label className="form-label branch-form-label">Remarks</label>
                      <Field
                        as="textarea"
                        name="remarks"
                        className="form-control"
                        rows={2}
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
          ← Back to suit files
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