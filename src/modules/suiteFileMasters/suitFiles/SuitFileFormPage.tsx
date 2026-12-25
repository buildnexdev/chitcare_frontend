/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file form page for the suite file masters suit files.
*/
import { Formik, Form, Field } from 'formik';
import { Calculator, FolderOpen, Gavel, UserRound, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../../components/ui';
import { advocateApi, type AdvocateRecord } from '../../../services/advocateService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/legal-entry.css';
import '../../../styles/master-crud.css';
import { DateField, EntryError, EntryRow, LegalEntryActions } from '../legalEntry';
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
  CASE_STATUSES,
  emptySuitFileForm,
  suitFileApi,
  type SuitFileFormValues,
  type SuitFileRecord,
} from '../../../services/suitFileService';

const LIST_PATH = '/suite-file-masters/suit-files';

/* Suit file schema */
const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  chitGroupId: Yup.string().required('Group & chit no is required'),
  groupMemberId: Yup.string().required('Subscriber is required'),
  principalAmount: Yup.string().required('Principal amount is required'),
  claimAmount: Yup.string().required('Claim amount is required'),
});

/*
 * This function is used to define the money.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        maximumFractionDigits: 2,
      });

/*
 * This function is used to define the num.
*/
const num = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/*
 * This function is used to define the calcClaim type.
*/
const calcClaim = (values: SuitFileFormValues) =>
  (
    num(values.principalAmount) +
    num(values.legalCostAmount) +
    num(values.incCharges) +
    num(values.miscellaneous) +
    num(values.interestAmount)
  ).toFixed(2);

/*
 * This function is used to define the calcDue.
*/
const calcDue = (values: SuitFileFormValues, claim?: string) =>
  (num(claim ?? values.claimAmount) - num(values.lessPaid) - num(values.lessAtCredit)).toFixed(2);

/*
 * This function is used to define the recordToForm.
*/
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

/*
 * This function is used to define the buildPayload.
*/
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

/*
 * This function is used to define the DuePanel.
*/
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

/*
 * This function is used to define the emptyDuePanel.
*/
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

/*
 * This function is used to define the panelFromPreview.
*/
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

/*
 * This function is used to define the panelFromValues.
*/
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

/*
 * This function is used to define the DueRow.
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
  * This function is used to define the SuitFileFormPage.
*/
export default function SuitFileFormPage() {

  /* Use params */
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1' || location.pathname.endsWith('/view');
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
      <div className="cg-entry-page legal-entry-page">
        <div className="legal-entry-state">
          <LoadingSpinner label="Loading suit file…" size="sm" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page legal-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page">
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          helpers.setStatus(null);
          try {
            const payload = buildPayload(values);
            if (isEdit && suitFileId) {
              await suitFileApi.update(suitFileId, payload);
            } else {
              await suitFileApi.create(payload);
            }
            navigate(LIST_PATH, {
              state: {
                flash: `Suit file for ${values.subscriberName || 'subscriber'} ${
                  isEdit ? 'updated' : 'created'
                } successfully.`,
              },
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save suit file.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status }) => {
          const onFinanceChange =
            (field: keyof SuitFileFormValues) => (event: ChangeEvent<HTMLInputElement>) => {
              const next = { ...values, [field]: event.target.value };
              void setFieldValue(field, event.target.value);
              syncClaim(next, (f, v) => void setFieldValue(f, v));
              setDuePanel(
                panelFromValues({ ...next, claimAmount: calcClaim(next) }, duePanel.memberAddress)
              );
            };

          const amountField = (
            field: keyof SuitFileFormValues,
            label: string,
            required = false
          ) => (
            <EntryRow label={label} required={required}>
              <Field
                name={field}
                type="text"
                inputMode="decimal"
                disabled={readOnly}
                onChange={onFinanceChange(field)}
              />
              <EntryError name={field} />
            </EntryRow>
          );

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <FolderOpen size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity="suitFile"
                  label="Suit File Code"
                  value={record?.suitFileCode}
                  recordId={suitFileId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <UserRound size={15} aria-hidden="true" />
                  Subscriber & Chit
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Branch" required>
                      <Field
                        as="select"
                        name="branchId"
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
                      <EntryError name="branchId" />
                    </EntryRow>
                    <EntryRow label="Chit Group" required>
                      <Field
                        as="select"
                        name="chitGroupId"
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
                        <option value="">
                          {values.branchId ? 'Select group' : 'Select branch first'}
                        </option>
                        {groupsForBranch(values.branchId).map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupCode}
                          </option>
                        ))}
                      </Field>
                      <EntryError name="chitGroupId" />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Subscriber" required>
                      <Field
                        as="select"
                        name="groupMemberId"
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
                        <option value="">
                          {values.chitGroupId ? 'Select subscriber' : 'Select chit group first'}
                        </option>
                        {groupMembers.map((member) => (
                          <option key={member.groupMemberId} value={String(member.groupMemberId)}>
                            {member.chitNumber ?? member.memberCode} — {member.subscriberName}
                          </option>
                        ))}
                      </Field>
                      <EntryError name="groupMemberId" />
                    </EntryRow>
                    <EntryRow label="Chit No">
                      <Field name="chitNumber" type="text" disabled />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Gavel size={15} aria-hidden="true" />
                  Suit Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Court">
                      <Field as="select" name="courtId" disabled={readOnly}>
                        <option value="">Select court</option>
                        {courtsForBranch(values.branchId).map((court) => (
                          <option key={court.courtId} value={String(court.courtId)}>
                            {court.courtName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Advocate">
                      <Field as="select" name="advocateId" disabled={readOnly}>
                        <option value="">Select advocate</option>
                        {advocatesForBranch(values.branchId).map((advocate) => (
                          <option key={advocate.advocateId} value={String(advocate.advocateId)}>
                            {advocate.advocateName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Suit Cause">
                      <Field as="select" name="suitCauseId" disabled={readOnly}>
                        <option value="">Select cause</option>
                        {suitCauses.map((cause) => (
                          <option key={cause.suitCauseId} value={String(cause.suitCauseId)}>
                            {cause.suitCauseName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Remarks">
                      <Field name="remarks" type="text" disabled={readOnly} />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Suit No.">
                      <Field name="suitNumber" type="text" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Suit File Date">
                      <DateField name="suitFileDate" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Legal Notice Date">
                      <DateField name="legalNoticeDate" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Case Status">
                      <Field as="select" name="caseStatus" disabled={readOnly}>
                        {CASE_STATUSES.map((item) => (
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
                  <Calculator size={15} aria-hidden="true" />
                  Suit Valuation
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    {amountField('principalAmount', 'Principal Amount', true)}
                    {amountField('legalCostAmount', 'Legal Cost')}
                    {amountField('incCharges', 'Incidental Charges')}
                  </div>
                  <div className="cg-entry-col">
                    {amountField('miscellaneous', 'Miscellaneous')}
                    {amountField('interestAmount', 'Interest Amount')}
                    <EntryRow label="Claim Amount" required>
                      <Field name="claimAmount" type="text" disabled />
                      <EntryError name="claimAmount" />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Wallet size={15} aria-hidden="true" />
                  Member & Due Information
                </h3>
                <div className="legal-due-wrap">
                  <div className="sf-due-card">
                    <h6 className="sf-due-title">Member</h6>
                    <DueRow label="Name" value={duePanel.memberName || values.subscriberName} />
                    <DueRow label="Address" value={duePanel.memberAddress} />
                  </div>
                  <div className="sf-due-card">
                    <h6 className="sf-due-title">Dues</h6>
                    <div className="sf-due-grid">
                      <DueRow label="Due Date" value={duePanel.dueDate} />
                      <DueRow label="Paid Up To" value={duePanel.paidUpTo || values.paidUpTo} />
                      <DueRow label="Chit Amount" value={duePanel.chitAmount || money(num(values.chitAmount))} />
                      <DueRow label="Less Paid" value={duePanel.lessPaid || money(num(values.lessPaid))} />
                      <DueRow label="Less At Credit" value={duePanel.lessAtCr || money(num(values.lessAtCredit))} />
                      <DueRow label="Previous Due" value={duePanel.prevDue || money(num(values.previousDue))} />
                      <DueRow
                        label="Principal Amount"
                        value={duePanel.principalAmount || money(num(values.principalAmount))}
                      />
                      <DueRow label="Add Interest" value={duePanel.addInterest || money(num(values.interestAmount))} />
                      <DueRow label="Total" value={duePanel.total || money(num(values.claimAmount))} />
                    </div>
                  </div>
                </div>
              </section>

              <LegalEntryActions readOnly={readOnly} submitting={isSubmitting} listPath={LIST_PATH} />
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
