import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  FileText,
  Layers3,
  RotateCcw,
  Save,
  Send,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  branchSettingsApi,
  type AccountOption,
} from '../../services/branchSettingsService';
import {
  buildChitGroupPayload,
  chitGroupApi,
  detailToChitGroupForm,
  emptyChitGroupForm,
  type ChitGroupDetail,
  type ChitGroupFormValues,
  type ChitGroupStatus,
} from '../../services/chitGroupService';
import { employeeApi, type EmployeeListItem } from '../../services/employeeService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/chit-group-management';

type FormMode = 'create' | 'edit' | 'view';

type ChitGroupFormPageProps = {
  mode: FormMode;
  groupId?: number;
};

const SECTION_IDS = [
  'section-a',
  'section-b',
  'section-c',
  'section-d',
  'section-e',
  'section-f',
] as const;

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const submitSchema = Yup.object({
  groupName: Yup.string().trim().required('Group name is required'),
  branchId: Yup.string().required('Branch is required'),
  numberOfMembers: Yup.number()
    .typeError('Enter members')
    .required('Required')
    .min(1, 'Members must be greater than 0'),
  totalChitValue: Yup.number()
    .typeError('Enter value')
    .required('Required')
    .min(1, 'Total chit value must be greater than 0'),
  chitDurationMonths: Yup.number()
    .typeError('Enter installments')
    .required('Required')
    .min(1, 'Installments must be greater than 0'),
  groupStartDate: Yup.string().required('Start date is required'),
  commissionPercentage: Yup.number().typeError('Enter %').required('Required').min(0),
  auctionType: Yup.string().required('Auction type is required'),
  auctionFrequency: Yup.string().required('Auction frequency is required'),
  auctionDay: Yup.string().required('Auction day is required'),
  dividendDistribution: Yup.string().required('Dividend distribution is required'),
  enrollmentStartDate: Yup.string().required('Enrollment start is required'),
  enrollmentEndDate: Yup.string().required('Enrollment end is required'),
  maximumMembers: Yup.number()
    .typeError('Enter max members')
    .required('Required')
    .min(1)
    .test(
      'max-vs-members',
      'Maximum members cannot exceed number of members',
      function (value) {
        const members = Number(this.parent.numberOfMembers);
        if (!value || !Number.isFinite(members)) return true;
        return value <= members;
      }
    ),
  minimumBidPercentage: Yup.number()
    .transform((v, o) => (o === '' || o === null || o === undefined ? undefined : v))
    .nullable()
    .notRequired(),
  maximumBidPercentage: Yup.number()
    .transform((v, o) => (o === '' || o === null || o === undefined ? undefined : v))
    .nullable()
    .notRequired()
    .test('min-max-bid', 'Minimum bid % cannot exceed maximum bid %', function (value) {
      const min = this.parent.minimumBidPercentage;
      if (min === '' || min === null || min === undefined) return true;
      if (value === null || value === undefined) return true;
      const minNum = Number(min);
      const maxNum = Number(value);
      if (!Number.isFinite(minNum) || !Number.isFinite(maxNum)) return true;
      return minNum <= maxNum;
    }),
  collectionAccountId: Yup.string().required('Collection account is required'),
  liabilityAccountId: Yup.string().required('Liability account is required'),
  commissionIncomeAccountId: Yup.string().required('Commission income account is required'),
  penaltyIncomeAccountId: Yup.string().required('Penalty income account is required'),
  dividendPayableAccountId: Yup.string().required('Dividend payable account is required'),
  auctionPrizePayableAccountId: Yup.string().required(
    'Auction prize payable account is required'
  ),
});

const toNumber = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
};

const addMonths = (dateText: string, months: number) => {
  if (!dateText || !months) return '';
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.getDate();
  date.setMonth(date.getMonth() + months);
  if (date.getDate() < day) date.setDate(0);
  return date.toISOString().slice(0, 10);
};

const addDays = (dateText: string, days: number) => {
  if (!dateText || !days) return '';
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const calcEndDate = (startDate: string, installments: number, chitType: string) => {
  if (!startDate || !installments || installments <= 0) return '';
  if (chitType === 'Weekly') return addDays(startDate, installments * 7);
  if (chitType === 'Daily') return addDays(startDate, installments);
  return addMonths(startDate, installments);
};

const calcInstallment = (totalChitValue: string, numberOfMembers: string) => {
  const total = toNumber(totalChitValue);
  const members = toNumber(numberOfMembers);
  if (!Number.isFinite(total) || !Number.isFinite(members) || members <= 0 || total <= 0) {
    return '';
  }
  return String(Math.round((total / members) * 100) / 100);
};

const softDraftValid = (values: ChitGroupFormValues) => {
  const errors: string[] = [];
  if (!values.groupName.trim()) errors.push('Group name is required');
  if (!values.branchId) errors.push('Branch is required');
  if (!(toNumber(values.numberOfMembers) > 0)) errors.push('Number of members is required');
  if (!values.groupStartDate) errors.push('Start date is required');
  return errors;
};

const sectionComplete = (id: (typeof SECTION_IDS)[number], values: ChitGroupFormValues) => {
  switch (id) {
    case 'section-a':
      return Boolean(
        values.groupName.trim() &&
        values.branchId &&
        values.chitType &&
        values.groupCategory &&
        toNumber(values.numberOfMembers) > 0 &&
        values.groupStartDate
      );
    case 'section-b':
      return Boolean(
        toNumber(values.totalChitValue) > 0 &&
        toNumber(values.chitDurationMonths) > 0 &&
        toNumber(values.monthlySubscriptionAmount) > 0 &&
        values.commissionPercentage !== ''
      );
    case 'section-c':
      return Boolean(
        values.auctionType &&
        values.auctionFrequency &&
        values.auctionDay &&
        values.dividendDistribution
      );
    case 'section-d':
      return Boolean(
        values.enrollmentStartDate &&
        values.enrollmentEndDate &&
        toNumber(values.maximumMembers) > 0
      );
    case 'section-e':
      return Boolean(
        values.collectionAccountId &&
        values.liabilityAccountId &&
        values.commissionIncomeAccountId &&
        values.penaltyIncomeAccountId &&
        values.dividendPayableAccountId &&
        values.auctionPrizePayableAccountId
      );
    case 'section-f':
      return true;
    default:
      return true;
  }
};

const scrollToSection = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const firstIncompleteSection = (values: ChitGroupFormValues) =>
  SECTION_IDS.find((id) => !sectionComplete(id, values));

const money = (value: string | number) => {
  const n = typeof value === 'number' ? value : toNumber(value);
  if (!Number.isFinite(n)) return '-';
  return n.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  });
};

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

export default function ChitGroupFormPage({ mode, groupId }: ChitGroupFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [detail, setDetail] = useState<ChitGroupDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewValues, setPreviewValues] = useState<ChitGroupFormValues | null>(null);
  const [savedGroupId, setSavedGroupId] = useState<number | null>(
    groupId && Number.isFinite(groupId) ? groupId : null
  );

  const financialLocked = Boolean(detail?.hasTransactions);
  const title =
    mode === 'view' ? 'View Chit Group' : mode === 'edit' ? 'Edit Chit Group' : 'Group Creation';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, lookupResult, employeeResult, agentResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        branchSettingsApi.lookups(),
        employeeApi.list({ page: 1, pageSize: 500 }),
        agentApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAccounts((lookupResult.accounts ?? []).filter((a) => a.status === 'Active'));
      setEmployees(employeeResult.data ?? []);
      setAgents(agentResult.data ?? []);
    } catch {
      setBranches([]);
      setAccounts([]);
      setEmployees([]);
      setAgents([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !groupId || Number.isNaN(groupId)) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await chitGroupApi.get(groupId);
        if (cancelled) return;
        setDetail(data);
        setSavedGroupId(data.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(apiErrorMessage(err, 'Unable to load chit group.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [groupId, isEdit]);

  const initialValues = useMemo(
    () => (detail ? detailToChitGroupForm(detail) : emptyChitGroupForm()),
    [detail]
  );

  const persist = async (
    values: ChitGroupFormValues,
    status: ChitGroupStatus,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    const payload = buildChitGroupPayload({ ...values, groupStatus: status });
    if (savedGroupId) {
      await chitGroupApi.update(savedGroupId, payload);
      await setFieldValue('groupStatus', status);
      return savedGroupId;
    }
    const created = await chitGroupApi.create(payload);
    setSavedGroupId(created.groupId);
    await setFieldValue('groupCode', created.groupCode);
    await setFieldValue('groupStatus', status);
    return created.groupId;
  };

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading chit group...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <div className="emp-page-header mb-3">
          <Link to={LIST_PATH} className="text-decoration-none small text-muted">
            ← Back to chit groups
          </Link>
          <h2 className="h4 mb-0 mt-1">{title}</h2>
        </div>
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <div className="emp-page-header mb-3 d-flex justify-content-between align-items-start gap-3">
        <div>
          <Link to={LIST_PATH} className="text-decoration-none small text-muted">
            ← Back to chit groups
          </Link>
          <h2 className="h4 mb-0 mt-1 d-flex align-items-center gap-2">
            <Layers3 size={22} />
            {title}
          </h2>
          <p className="text-muted small mb-0 mt-1">
            Basic, financial, auction, enrollment, accounting, and additional details
          </p>
        </div>
      </div>

      <div className="role-table-wrap p-3">
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validateOnBlur={false}
          validateOnChange={false}
          onSubmit={() => undefined}
        >
          {({ values, setFieldValue, setValues, setErrors, setStatus, isSubmitting, status, setSubmitting }) => {
            const syncInstallment = async (total: string, members: string) => {
              const amount = calcInstallment(total, members);
              if (amount) await setFieldValue('monthlySubscriptionAmount', amount);
            };

            const syncEndDate = async (
              startDate: string,
              installments: string,
              chitType: string
            ) => {
              const count = toNumber(installments);
              if (!startDate || !Number.isFinite(count) || count <= 0) return;
              await setFieldValue('groupEndDate', calcEndDate(startDate, count, chitType));
            };

            const saveDraft = async (thenContinue = false) => {
              if (readOnly) return;
              const softErrors = softDraftValid(values);
              if (softErrors.length) {
                setStatus(softErrors.join('. '));
                scrollToSection('section-a');
                return;
              }
              setStatus(null);
              setSubmitting(true);
              try {
                const id = await persist(values, 'Draft', setFieldValue);
                if (mode === 'create' && !groupId) {
                  navigate(`/masters/chit-group-management/${id}/edit`, { replace: true });
                  return;
                }
                if (thenContinue) {
                  const next = firstIncompleteSection({ ...values, groupStatus: 'Draft' });
                  scrollToSection(next ?? 'section-f');
                }
              } catch (err: unknown) {
                setStatus(apiErrorMessage(err, 'Unable to save draft.'));
              } finally {
                setSubmitting(false);
              }
            };

            const submitForApproval = async () => {
              if (readOnly) return;
              setStatus(null);
              try {
                await submitSchema.validate(values, { abortEarly: false });
                setErrors({});
              } catch (validationError) {
                if (validationError instanceof Yup.ValidationError) {
                  const formErrors: Record<string, string> = {};
                  validationError.inner.forEach((item) => {
                    if (item.path && !formErrors[item.path]) formErrors[item.path] = item.message;
                  });
                  setErrors(formErrors);
                  setStatus('Please fix validation errors before submitting for approval.');
                  const firstKey = Object.keys(formErrors)[0];
                  const section =
                    firstKey?.includes('Account') ||
                      [
                        'collectionAccountId',
                        'liabilityAccountId',
                        'commissionIncomeAccountId',
                        'penaltyIncomeAccountId',
                        'dividendPayableAccountId',
                        'auctionPrizePayableAccountId',
                      ].includes(firstKey)
                      ? 'section-e'
                      : firstKey?.startsWith('enrollment') || firstKey === 'maximumMembers'
                        ? 'section-d'
                        : firstKey?.startsWith('auction') ||
                          firstKey === 'dividendDistribution' ||
                          firstKey === 'minimumBid' ||
                          firstKey === 'maximumBid' ||
                          firstKey === 'bidIncrementAmount'
                          ? 'section-c'
                          : [
                            'totalChitValue',
                            'chitDurationMonths',
                            'monthlySubscriptionAmount',
                            'commissionPercentage',
                            'minimumBidPercentage',
                            'maximumBidPercentage',
                          ].includes(firstKey ?? '')
                            ? 'section-b'
                            : 'section-a';
                  scrollToSection(section);
                  return;
                }
              }

              setSubmitting(true);
              try {
                const id = await persist(values, 'Pending Approval', setFieldValue);
                navigate(
                  mode === 'create'
                    ? `/masters/chit-group-management/${id}/edit`
                    : LIST_PATH
                );
              } catch (err: unknown) {
                setStatus(apiErrorMessage(err, 'Unable to submit for approval.'));
              } finally {
                setSubmitting(false);
              }
            };

            const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                void setFieldValue('supportingDocuments', String(reader.result ?? ''));
              };
              reader.readAsDataURL(file);
            };

            const statusOptions: ChitGroupStatus[] =
              mode === 'create'
                ? ['Draft', 'Pending Approval']
                : detail
                  ? [detail.groupStatus]
                  : ['Draft', 'Pending Approval', 'Active', 'Completed', 'Closed'];

            return (
              <Form>
                {status && <div className="alert alert-danger py-2">{status}</div>}
                {financialLocked && (
                  <div className="alert alert-warning py-2">
                    Financial settings are locked because transactions already exist for this group.
                  </div>
                )}

                <section id="section-a" className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">A. Basic Group Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Group Code</label>
                      <Field
                        name="groupCode"
                        className="form-control"
                        placeholder="Auto on create"
                        disabled
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label branch-form-label">
                        Group Name <span className="req">*</span>
                      </label>
                      <Field name="groupName" className="form-control" disabled={readOnly} />
                      <FieldError name="groupName" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Branch <span className="req">*</span>
                      </label>
                      <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="branchId" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Chit Type <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="chitType"
                        className="form-select"
                        disabled={readOnly}
                        onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                          const nextType = event.target.value;
                          await setFieldValue('chitType', nextType);
                          await syncEndDate(
                            values.groupStartDate,
                            values.chitDurationMonths,
                            nextType
                          );
                        }}
                      >
                        <option value="Monthly">Monthly</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Daily">Daily</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Group Category <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="groupCategory"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="Regular Chit">Regular Chit</option>
                        <option value="Special Chit">Special Chit</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Number of Members <span className="req">*</span>
                      </label>
                      <Field
                        name="numberOfMembers"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                        onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                          const next = event.target.value;
                          await setFieldValue('numberOfMembers', next);
                          if (!values.maximumMembers) {
                            await setFieldValue('maximumMembers', next);
                          }
                          await syncInstallment(values.totalChitValue, next);
                        }}
                      />
                      <FieldError name="numberOfMembers" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Group Start Date <span className="req">*</span>
                      </label>
                      <Field
                        type="date"
                        name="groupStartDate"
                        className="form-control"
                        disabled={readOnly}
                        onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                          const next = event.target.value;
                          await setFieldValue('groupStartDate', next);
                          await syncEndDate(
                            next,
                            values.chitDurationMonths,
                            values.chitType
                          );
                        }}
                      />
                      <FieldError name="groupStartDate" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Group End Date</label>
                      <Field type="date" name="groupEndDate" className="form-control" disabled />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Group Status</label>
                      <Field
                        as="select"
                        name="groupStatus"
                        className="form-select"
                        disabled
                      >
                        {statusOptions.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </Field>
                      <small className="text-muted">
                        Controlled by Save as Draft / Submit for Approval
                      </small>
                    </div>
                    <div className="col-12">
                      <label className="form-label branch-form-label">Description</label>
                      <Field
                        as="textarea"
                        name="description"
                        className="form-control"
                        rows={2}
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                </section>

                <section id="section-b" className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">B. Financial Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Total Chit Value <span className="req">*</span>
                      </label>
                      <Field
                        name="totalChitValue"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                        onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                          const next = event.target.value;
                          await setFieldValue('totalChitValue', next);
                          await syncInstallment(next, values.numberOfMembers);
                        }}
                      />
                      <FieldError name="totalChitValue" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Number of Installments <span className="req">*</span>
                      </label>
                      <Field
                        name="chitDurationMonths"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                        onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                          const next = event.target.value;
                          await setFieldValue('chitDurationMonths', next);
                          await syncEndDate(values.groupStartDate, next, values.chitType);
                        }}
                      />
                      <FieldError name="chitDurationMonths" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Installment Amount</label>
                      <Field
                        name="monthlySubscriptionAmount"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                      />
                      <small className="text-muted">Auto-calculated; editable</small>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Foreman Commission (%) <span className="req">*</span>
                      </label>
                      <Field
                        name="commissionPercentage"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                      />
                      <FieldError name="commissionPercentage" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">GST (%)</label>
                      <Field
                        name="gstPercentage"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Minimum Bid (%)</label>
                      <Field
                        name="minimumBidPercentage"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                      />
                      <FieldError name="minimumBidPercentage" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Maximum Bid (%)</label>
                      <Field
                        name="maximumBidPercentage"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                      />
                      <FieldError name="maximumBidPercentage" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Late Payment Penalty</label>
                      <Field
                        name="latePaymentPenalty"
                        type="number"
                        className="form-control"
                        disabled={readOnly || financialLocked}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Penalty Type</label>
                      <Field
                        as="select"
                        name="latePaymentPenaltyType"
                        className="form-select"
                        disabled={readOnly || financialLocked}
                      >
                        <option value="Fixed">Fixed</option>
                        <option value="Percentage">Percentage</option>
                      </Field>
                    </div>
                  </div>
                </section>

                <section id="section-c" className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">C. Auction Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Auction Type <span className="req">*</span>
                      </label>
                      <Field as="select" name="auctionType" className="form-select" disabled={readOnly}>
                        <option value="Open">Open</option>
                        <option value="Closed">Closed</option>
                        <option value="Online">Online</option>
                      </Field>
                      <FieldError name="auctionType" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Auction Frequency <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="auctionFrequency"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="Monthly">Monthly</option>
                        <option value="Weekly">Weekly</option>
                      </Field>
                      <FieldError name="auctionFrequency" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Auction Day <span className="req">*</span>
                      </label>
                      <Field as="select" name="auctionDay" className="form-select" disabled={readOnly}>
                        {DAYS.map((day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="auctionDay" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Auction Time</label>
                      <Field
                        type="time"
                        name="auctionTime"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label branch-form-label">Auction Location</label>
                      <Field name="auctionLocation" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Minimum Bid</label>
                      <Field
                        type="number"
                        name="minimumBid"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Maximum Bid</label>
                      <Field
                        type="number"
                        name="maximumBid"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Bid Increment</label>
                      <Field
                        type="number"
                        name="bidIncrementAmount"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Dividend Distribution <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="dividendDistribution"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="equal">Equal</option>
                        <option value="proportional">Proportional</option>
                      </Field>
                      <FieldError name="dividendDistribution" />
                    </div>
                  </div>
                </section>

                <section id="section-d" className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">D. Enrollment Settings</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Enrollment Start Date <span className="req">*</span>
                      </label>
                      <Field
                        type="date"
                        name="enrollmentStartDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                      <FieldError name="enrollmentStartDate" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Enrollment End Date <span className="req">*</span>
                      </label>
                      <Field
                        type="date"
                        name="enrollmentEndDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                      <FieldError name="enrollmentEndDate" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Maximum Members <span className="req">*</span>
                      </label>
                      <Field
                        type="number"
                        name="maximumMembers"
                        className="form-control"
                        disabled={readOnly}
                      />
                      <FieldError name="maximumMembers" />
                    </div>
                    {(
                      [
                        ['allowNewEnrollment', 'Allow New Enrollment'],
                        ['requireKyc', 'KYC Required'],
                        ['requireGuarantor', 'Guarantor Required'],
                        ['allowMemberTransfer', 'Allow Member Transfer'],
                      ] as const
                    ).map(([name, label]) => (
                      <div className="col-md-6" key={name}>
                        <label className="branch-status-card form-check form-switch mb-0">
                          <span className="branch-status-copy">
                            <strong>{label}</strong>
                          </span>
                          <input
                            type="checkbox"
                            className="form-check-input m-0"
                            checked={Boolean(values[name])}
                            disabled={readOnly}
                            onChange={(event) => {
                              void setFieldValue(name, event.target.checked);
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </section>

                <section id="section-e" className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">E. Accounting Details</h6>
                  <div className="row g-3">
                    {(
                      [
                        ['collectionAccountId', 'Chit Collection Account'],
                        ['liabilityAccountId', 'Chit Liability Account'],
                        ['commissionIncomeAccountId', 'Commission Income Account'],
                        ['penaltyIncomeAccountId', 'Penalty Income Account'],
                        ['dividendPayableAccountId', 'Dividend Payable Account'],
                        ['auctionPrizePayableAccountId', 'Auction Prize Payable Account'],
                      ] as const
                    ).map(([name, label]) => (
                      <div className="col-md-6" key={name}>
                        <label className="form-label branch-form-label">
                          {label} <span className="req">*</span>
                        </label>
                        <Field as="select" name={name} className="form-select" disabled={readOnly}>
                          <option value="">Select account</option>
                          {accounts.map((account) => (
                            <option key={account.accountId} value={String(account.accountId)}>
                              {account.accountName} ({account.accountCode})
                            </option>
                          ))}
                        </Field>
                        <FieldError name={name} />
                      </div>
                    ))}
                  </div>
                </section>

                <section id="section-f" className="branch-form-section mb-0">
                  <h6 className="branch-form-section-title">F. Additional Details</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Group Manager</label>
                      <Field
                        as="select"
                        name="groupManagerId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select employee</option>
                        {employees.map((employee) => (
                          <option key={employee.userID} value={String(employee.userID)}>
                            {employee.fullName ||
                              [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
                              employee.employeeCode ||
                              `Employee #${employee.userID}`}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Assigned Agent</label>
                      <Field
                        as="select"
                        name="assignedAgentId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.agentId} value={String(agent.agentId)}>
                            {agent.agentName} ({agent.agentCode})
                          </option>
                        ))}
                      </Field>
                    </div>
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
                    <div className="col-md-8">
                      <label className="form-label branch-form-label">Supporting Documents</label>
                      <input
                        type="file"
                        className="form-control"
                        disabled={readOnly}
                        onChange={onFileChange}
                      />
                      {values.supportingDocuments ? (
                        <small className="text-muted d-block mt-1">
                          Document attached
                          {!readOnly && (
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 ms-2"
                              onClick={() => {
                                void setFieldValue('supportingDocuments', '');
                              }}
                            >
                              Clear
                            </button>
                          )}
                        </small>
                      ) : null}
                    </div>
                  </div>
                </section>

                <div className="d-flex flex-wrap justify-content-end gap-2 border-top pt-3 mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    <X size={16} className="me-1" />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  {!readOnly && (
                    <>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={isSubmitting}
                        onClick={() => {
                          setValues(detail ? detailToChitGroupForm(detail) : emptyChitGroupForm());
                          setErrors({});
                          setStatus(null);
                        }}
                      >
                        <RotateCcw size={16} className="me-1" />
                        Reset
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        disabled={isSubmitting}
                        onClick={() => {
                          setPreviewValues(values);
                          setPreviewOpen(true);
                        }}
                      >
                        <Eye size={16} className="me-1" />
                        Preview
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        disabled={isSubmitting}
                        onClick={() => {
                          void saveDraft(false);
                        }}
                      >
                        <Save size={16} className="me-1" />
                        {isSubmitting ? 'Saving...' : 'Save as Draft'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        disabled={isSubmitting}
                        onClick={() => {
                          void saveDraft(true);
                        }}
                      >
                        <FileText size={16} className="me-1" />
                        Save & Continue
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={isSubmitting}
                        onClick={() => {
                          void submitForApproval();
                        }}
                      >
                        <Send size={16} className="me-1" />
                        {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
                      </button>
                    </>
                  )}
                </div>

                {previewOpen && previewValues && (
                  <div
                    className="modal fade show d-block"
                    tabIndex={-1}
                    role="dialog"
                    style={{ background: 'rgba(0,0,0,0.45)' }}
                  >
                    <div className="modal-dialog modal-lg modal-dialog-scrollable">
                      <div className="modal-content">
                        <div className="modal-header">
                          <h5 className="modal-title">Group Preview</h5>
                          <button
                            type="button"
                            className="btn-close"
                            aria-label="Close"
                            onClick={() => setPreviewOpen(false)}
                          />
                        </div>
                        <div className="modal-body">
                          <div className="row g-3">
                            <div className="col-md-6">
                              <div className="text-muted small">Group Name</div>
                              <div className="fw-semibold">{previewValues.groupName || '-'}</div>
                            </div>
                            <div className="col-md-6">
                              <div className="text-muted small">Branch</div>
                              <div className="fw-semibold">
                                {branches.find(
                                  (b) => String(b.branchID) === previewValues.branchId
                                )?.branchName || '-'}
                              </div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Chit Type</div>
                              <div className="fw-semibold">{previewValues.chitType}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Category</div>
                              <div className="fw-semibold">{previewValues.groupCategory}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Status</div>
                              <div className="fw-semibold">{previewValues.groupStatus}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Members</div>
                              <div className="fw-semibold">{previewValues.numberOfMembers || '-'}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Start Date</div>
                              <div className="fw-semibold">{previewValues.groupStartDate || '-'}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">End Date</div>
                              <div className="fw-semibold">{previewValues.groupEndDate || '-'}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Total Chit Value</div>
                              <div className="fw-semibold">{money(previewValues.totalChitValue)}</div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Installments</div>
                              <div className="fw-semibold">
                                {previewValues.chitDurationMonths || '-'}
                              </div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Installment Amount</div>
                              <div className="fw-semibold">
                                {money(previewValues.monthlySubscriptionAmount)}
                              </div>
                            </div>
                            <div className="col-md-4">
                              <div className="text-muted small">Auction</div>
                              <div className="fw-semibold">
                                {previewValues.auctionType} / {previewValues.auctionFrequency} /{' '}
                                {previewValues.auctionDay}
                              </div>
                            </div>
                            <div className="col-md-8">
                              <div className="text-muted small">Enrollment</div>
                              <div className="fw-semibold">
                                {previewValues.enrollmentStartDate || '-'} →{' '}
                                {previewValues.enrollmentEndDate || '-'} (max{' '}
                                {previewValues.maximumMembers || '-'})
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="modal-footer">
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setPreviewOpen(false)}
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Form>
            );
          }}
        </Formik>
      </div>
    </div>
  );
}
