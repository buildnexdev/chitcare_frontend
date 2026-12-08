import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FileText, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { advocateApi, type AdvocateRecord } from '../../../services/advocateService';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { courtApi, type CourtRecord } from '../../../services/courtService';
import {
  legalHandoverApi,
  type FinancePreview,
  type GroupMemberOption,
} from '../../../services/legalHandoverService';
import { suitCauseApi, type SuitCauseRecord } from '../../../services/suitCauseService';
import {
  emptySuitFileForm,
  suitFileApi,
  type SuitFileFormValues,
  type SuitFileRecord,
} from '../../../services/suitFileService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/suit-files';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  chitGroupId: Yup.string().required('Group & chit no is required'),
  groupMemberId: Yup.string().required('Subscriber is required'),
  principalAmount: Yup.string().required('Principal amount is required'),
  claimAmount: Yup.string().required('Claim amount is required'),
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

const calcClaim = (values: SuitFileFormValues) =>
  (
    num(values.principalAmount) +
    num(values.legalCostAmount) +
    num(values.incCharges) +
    num(values.miscellaneous) +
    num(values.interestAmount)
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
  incCharges: String(record.incCharges ?? 0),
  miscellaneous: String(record.miscellaneous ?? 0),
  claimAmount: String(record.claimAmount ?? 0),
  dueAmount: String(record.dueAmount ?? 0),
  paidUpTo: record.paidUpTo ? String(record.paidUpTo).slice(0, 10) : '',
  chitAmount: String(record.chitAmount ?? 0),
  lessPaid: String(record.lessPaid ?? 0),
  lessAtCredit: String(record.lessAtCredit ?? 0),
  previousDue: String(record.previousDue ?? 0),
  interestAmount: String(record.interestAmount ?? 0),
  legalNoticeDate: record.legalNoticeDate
    ? String(record.legalNoticeDate).slice(0, 10)
    : '',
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
    incCharges: num(values.incCharges),
    miscellaneous: num(values.miscellaneous),
    claimAmount: num(claim),
    dueAmount: num(due),
    paidUpTo: values.paidUpTo || null,
    chitAmount: num(values.chitAmount),
    lessPaid: num(values.lessPaid),
    lessAtCredit: num(values.lessAtCredit),
    previousDue: num(values.previousDue),
    interestAmount: num(values.interestAmount),
    legalNoticeDate: values.legalNoticeDate || null,
    caseStatus: values.caseStatus || 'Draft',
    documentSuitAgreement: values.documentSuitAgreement.trim() || null,
    documentPaymentStatement: values.documentPaymentStatement.trim() || null,
    documentLegalNotice: values.documentLegalNotice.trim() || null,
    documentCourtFiling: values.documentCourtFiling.trim() || null,
    documentOther: values.documentOther.trim() || null,
    remarks: values.remarks.trim() || null,
  };
};

type DuePanel = {
  memberName: string;
  memberAddress: string;
  dueDate: string;
  paidUpTo: string;
  chitAmount: string;
  lessPaid: string;
  lessAtCr: string;
  prevDue: string;
  principalAmount: string;
  addInterest: string;
  total: string;
};

const emptyDuePanel = (): DuePanel => ({
  memberName: '',
  memberAddress: '',
  dueDate: '',
  paidUpTo: '',
  chitAmount: '',
  lessPaid: '',
  lessAtCr: '',
  prevDue: '',
  principalAmount: '',
  addInterest: '',
  total: '',
});

const panelFromPreview = (
  preview: FinancePreview,
  extras?: { previousDue?: number; claimTotal?: number }
): DuePanel => {
  const principal =
    preview.principalAmount ?? preview.flAmount ?? preview.principalOutstanding ?? 0;
  const interest = preview.interestAmount ?? 0;
  const previousDue = extras?.previousDue ?? 0;
  const total =
    extras?.claimTotal ??
    preview.totalClaimAmount ??
    principal + interest + previousDue;
  return {
    memberName: preview.subscriberName || '',
    memberAddress: preview.memberAddress || '',
    dueDate: preview.dueFrom || '',
    paidUpTo: preview.paidUpTo || '',
    chitAmount: money(preview.totalDues ?? preview.payable),
    lessPaid: money(preview.totalPaidAmount ?? preview.paid),
    lessAtCr: money(0),
    prevDue: money(previousDue),
    principalAmount: money(principal),
    addInterest: money(interest),
    total: money(total),
  };
};

const panelFromValues = (values: SuitFileFormValues, address = ''): DuePanel => ({
  memberName: values.subscriberName || '',
  memberAddress: address,
  dueDate: '',
  paidUpTo: values.paidUpTo || '',
  chitAmount: money(num(values.chitAmount)),
  lessPaid: money(num(values.lessPaid)),
  lessAtCr: money(num(values.lessAtCredit)),
  prevDue: money(num(values.previousDue)),
  principalAmount: money(num(values.principalAmount)),
  addInterest: money(num(values.interestAmount)),
  total: money(num(calcClaim(values))),
});

export default function SuitFileFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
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
  const [duePanel, setDuePanel] = useState<DuePanel>(emptyDuePanel());
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly
    ? 'View Suit File Information'
    : isEdit
      ? 'Edit Suit File Information'
      : 'Suit File Information Entry';
  const description = readOnly
    ? 'View suit file details for a prized subscriber.'
    : 'Enter suit filed information on prized subscribers.';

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
    if (!isEdit || suitFileId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await suitFileApi.get(suitFileId);
        if (cancelled) return;
        setRecord(data);
        setDuePanel(
          panelFromValues(recordToForm(data), '')
        );
        if (data.chitGroupId) {
          const members = await legalHandoverApi.groupMembers(data.chitGroupId);
          if (!cancelled) setGroupMembers(members.data ?? []);
        }
        try {
          const preview = await legalHandoverApi.financePreview(data.groupMemberId);
          if (!cancelled) {
            setDuePanel(
              panelFromPreview(preview, {
                previousDue: data.previousDue,
                claimTotal: data.claimAmount,
              })
            );
          }
        } catch {
          // keep snapshot panel values
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(getApiMessage(err, 'Unable to load suit file.'));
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
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : [];

  const courtsForBranch = (branchId: string) =>
    branchId ? courts.filter((court) => court.branchId === Number(branchId)) : courts;

  const advocatesForBranch = (branchId: string) =>
    branchId
      ? advocates.filter((advocate) => advocate.branchId === Number(branchId))
      : advocates;

  const syncClaim = (
    values: SuitFileFormValues,
    setFieldValue: (field: string, value: string) => void
  ) => {
    const claim = calcClaim(values);
    void setFieldValue('claimAmount', claim);
    void setFieldValue('dueAmount', calcDue(values, claim));
  };

  const applyFinancePreview = async (
    groupMemberId: string,
    setFieldValue: (field: string, value: string) => void,
    current: SuitFileFormValues
  ) => {
    if (!groupMemberId) {
      setDuePanel(emptyDuePanel());
      return;
    }
    try {
      const preview = await legalHandoverApi.financePreview(Number(groupMemberId));
      const principal = String(
        preview.principalAmount ?? preview.flAmount ?? preview.principalOutstanding ?? 0
      );
      const interest = String(preview.interestAmount ?? 0);
      const chitAmount = String(preview.totalDues ?? 0);
      const lessPaid = String(preview.totalPaidAmount ?? 0);
      void setFieldValue('chitNumber', preview.chitNumber ?? '');
      void setFieldValue('subscriberName', preview.subscriberName ?? '');
      void setFieldValue('principalAmount', principal);
      void setFieldValue('interestAmount', interest);
      void setFieldValue('chitAmount', chitAmount);
      void setFieldValue('lessPaid', lessPaid);
      void setFieldValue('lessAtCredit', '0');
      void setFieldValue('previousDue', current.previousDue || '0');
      const next: SuitFileFormValues = {
        ...current,
        chitNumber: preview.chitNumber ?? '',
        subscriberName: preview.subscriberName ?? '',
        principalAmount: principal,
        interestAmount: interest,
        chitAmount,
        lessPaid,
        lessAtCredit: '0',
      };
      const claim = calcClaim(next);
      void setFieldValue('claimAmount', claim);
      void setFieldValue('dueAmount', calcDue(next, claim));
      setDuePanel(
        panelFromPreview(preview, {
          previousDue: num(next.previousDue),
          claimTotal: num(claim),
        })
      );
    } catch {
      setDuePanel(emptyDuePanel());
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading suit file...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Suit Files List" />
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
        backLabel="Back to Suit Files List"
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
            const payload = buildPayload(values);
            if (isEdit && suitFileId) {
              await suitFileApi.update(suitFileId, payload);
              setSuccessMessage(
                `${values.subscriberName || 'Suit file'} information updated successfully.`
              );
            } else {
              await suitFileApi.create(payload);
              setSuccessMessage(
                `${values.subscriberName || 'Suit file'} Suit File Information have been Inserted Successfully`
              );
              helpers.resetForm({ values: emptySuitFileForm() });
              setDuePanel(emptyDuePanel());
              setGroupMembers([]);
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save suit file.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty }) => {
          const onFinanceChange =
            (field: keyof SuitFileFormValues) => (event: ChangeEvent<HTMLInputElement>) => {
              const next = { ...values, [field]: event.target.value };
              void setFieldValue(field, event.target.value);
              syncClaim(next, (f, v) => void setFieldValue(f, v));
              setDuePanel(panelFromValues({ ...next, claimAmount: calcClaim(next) }, duePanel.memberAddress));
            };

          return (
            <Form className="emp-entry-form">
              <div className="emp-entry-card">
                <div className="emp-entry-card-head">
                  <span className="emp-entry-card-icon">
                    <FileText size={16} />
                  </span>
                  <div>
                    <h3 className="emp-entry-card-title">SF Information Entry</h3>
                    <p className="emp-entry-card-sub mb-0">
                      Suit file and valuation with member due preview
                    </p>
                  </div>
                </div>

                <div className="row g-4">
                  <div className="col-lg-6">
                    <h6 className="text-uppercase fw-bold small mb-3 text-secondary">
                      Suit File Information
                    </h6>
                    <div className="row g-3 mb-4">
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
                            void setFieldValue('courtId', '');
                            void setFieldValue('advocateId', '');
                            setGroupMembers([]);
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
                              (field, value) => void setFieldValue(field, value),
                              values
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
                        <label className="form-label">Court Name</label>
                        <Field
                          as="select"
                          name="courtId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select court</option>
                          {courtsForBranch(values.branchId).map((court) => (
                            <option key={court.courtId} value={String(court.courtId)}>
                              {court.courtName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Advocate Name</label>
                        <Field
                          as="select"
                          name="advocateId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select advocate</option>
                          {advocatesForBranch(values.branchId).map((advocate) => (
                            <option key={advocate.advocateId} value={String(advocate.advocateId)}>
                              {advocate.advocateName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Suit Cause</label>
                        <Field
                          as="select"
                          name="suitCauseId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select cause</option>
                          {suitCauses.map((cause) => (
                            <option key={cause.suitCauseId} value={String(cause.suitCauseId)}>
                              {cause.suitCauseName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Suit No.</label>
                        <Field name="suitNumber" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Suit File Date</label>
                        <Field
                          name="suitFileDate"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                    </div>

                    <h6 className="text-uppercase fw-bold small mb-3 text-secondary">
                      Suit Valuation
                    </h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label">
                          Principal Amt <span className="text-danger">*</span>
                        </label>
                        <Field
                          name="principalAmount"
                          className="form-control"
                          disabled={readOnly}
                          onChange={onFinanceChange('principalAmount')}
                        />
                        <ErrorMessage
                          name="principalAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Cost of Legal Amt</label>
                        <Field
                          name="legalCostAmount"
                          className="form-control"
                          disabled={readOnly}
                          onChange={onFinanceChange('legalCostAmount')}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Inc. Charges</label>
                        <Field
                          name="incCharges"
                          className="form-control"
                          disabled={readOnly}
                          onChange={onFinanceChange('incCharges')}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Miscellaneous</label>
                        <Field
                          name="miscellaneous"
                          className="form-control"
                          disabled={readOnly}
                          onChange={onFinanceChange('miscellaneous')}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Interest Amt</label>
                        <Field
                          name="interestAmount"
                          className="form-control"
                          disabled={readOnly}
                          onChange={onFinanceChange('interestAmount')}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">
                          Claim Amt <span className="text-danger">*</span>
                        </label>
                        <Field
                          name="claimAmount"
                          className="form-control fw-semibold"
                          disabled
                        />
                        <ErrorMessage
                          name="claimAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Legal Notice Dt</label>
                        <Field
                          name="legalNoticeDate"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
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
                        <div className="col-5 text-muted">Due Date</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.dueDate || '—'}
                        </div>
                        <div className="col-5 text-muted">Paid UpTo</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.paidUpTo || values.paidUpTo || '—'}
                        </div>
                        <div className="col-5 text-muted">Chit Amount</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.chitAmount || money(num(values.chitAmount))}
                        </div>
                        <div className="col-5 text-muted">Less Paid</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.lessPaid || money(num(values.lessPaid))}
                        </div>
                        <div className="col-5 text-muted">Less At Cr</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.lessAtCr || money(num(values.lessAtCredit))}
                        </div>
                        <div className="col-5 text-muted">Prev. Due</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.prevDue || money(num(values.previousDue))}
                        </div>
                        <div className="col-5 text-muted">Principal Amount</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.principalAmount || money(num(values.principalAmount))}
                        </div>
                        <div className="col-5 text-muted">Add Interest</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.addInterest || money(num(values.interestAmount))}
                        </div>
                        <div className="col-5 text-muted">Total</div>
                        <div className="col-7 text-danger fw-semibold">
                          {duePanel.total || money(num(values.claimAmount))}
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
                    resetForm({ values: isEdit ? initialValues : emptySuitFileForm() });
                    setSuccessMessage(null);
                    if (!isEdit) {
                      setDuePanel(emptyDuePanel());
                      setGroupMembers([]);
                    } else {
                      setDuePanel(panelFromValues(initialValues, duePanel.memberAddress));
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
          );
        }}
      </Formik>
    </div>
  );
}
