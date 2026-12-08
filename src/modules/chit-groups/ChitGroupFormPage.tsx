import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  BadgeIndianRupee,
  BookOpen,
  Building2,
  ClipboardList,
  Gavel,
  Landmark,
  Layers3,
  List,
  Save,
  Send,
  Users,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ComponentType,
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

type TabId =
  | 'general'
  | 'company'
  | 'auction'
  | 'fdr'
  | 'enrollment'
  | 'accounts'
  | 'additional';

type ChitGroupFormPageProps = {
  mode: FormMode;
  groupId?: number;
};

const SECTIONS: {
  id: TabId;
  label: string;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    id: 'general',
    label: 'General Information',
    description: 'Group identity & schedule',
    icon: Building2,
  },
  {
    id: 'company',
    label: 'Company Information',
    description: 'Commission & posting',
    icon: Landmark,
  },
  {
    id: 'auction',
    label: 'Auction Information',
    description: 'Auction rules & bids',
    icon: Gavel,
  },
  {
    id: 'fdr',
    label: 'F.D.R Information',
    description: 'Fixed deposit details',
    icon: BadgeIndianRupee,
  },
  {
    id: 'enrollment',
    label: 'Enrollment',
    description: 'Member enrollment window',
    icon: Users,
  },
  {
    id: 'accounts',
    label: 'Accounting',
    description: 'Ledger account mapping',
    icon: BookOpen,
  },
  {
    id: 'additional',
    label: 'Additional',
    description: 'Manager, agent & files',
    icon: ClipboardList,
  },
];

const ACCOUNT_FIELD_NAMES = [
  'collectionAccountId',
  'liabilityAccountId',
  'commissionIncomeAccountId',
  'penaltyIncomeAccountId',
  'dividendPayableAccountId',
  'auctionPrizePayableAccountId',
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

const sectionComplete = (id: TabId, values: ChitGroupFormValues) => {
  switch (id) {
    case 'general':
      return Boolean(
        values.groupName.trim() &&
          values.branchId &&
          values.chitType &&
          values.groupCategory &&
          toNumber(values.numberOfMembers) > 0 &&
          toNumber(values.totalChitValue) > 0 &&
          toNumber(values.chitDurationMonths) > 0 &&
          values.groupStartDate
      );
    case 'company':
      return Boolean(
        values.commissionPercentage !== '' &&
          (toNumber(values.monthlySubscriptionAmount) > 0 ||
            calcInstallment(values.totalChitValue, values.numberOfMembers) !== '')
      );
    case 'auction':
      return Boolean(
        values.auctionType &&
          values.auctionFrequency &&
          values.auctionDay &&
          values.dividendDistribution
      );
    case 'fdr':
      return true;
    case 'enrollment':
      return Boolean(
        values.enrollmentStartDate &&
          values.enrollmentEndDate &&
          toNumber(values.maximumMembers) > 0
      );
    case 'accounts':
      return Boolean(
        values.collectionAccountId &&
          values.liabilityAccountId &&
          values.commissionIncomeAccountId &&
          values.penaltyIncomeAccountId &&
          values.dividendPayableAccountId &&
          values.auctionPrizePayableAccountId
      );
    case 'additional':
      return true;
    default:
      return true;
  }
};

const tabForField = (fieldKey: string): TabId => {
  if (
    fieldKey.includes('Account') ||
    (ACCOUNT_FIELD_NAMES as readonly string[]).includes(fieldKey)
  ) {
    return 'accounts';
  }
  if (fieldKey.startsWith('enrollment') || fieldKey === 'maximumMembers') return 'enrollment';
  if (
    fieldKey.startsWith('auction') ||
    fieldKey === 'dividendDistribution' ||
    fieldKey === 'minimumBid' ||
    fieldKey === 'maximumBid' ||
    fieldKey === 'bidIncrementAmount'
  ) {
    return 'auction';
  }
  if (
    fieldKey === 'commissionPercentage' ||
    fieldKey === 'maxCeilingPercent' ||
    fieldKey === 'monthlySubscriptionAmount' ||
    fieldKey === 'minimumBidPercentage' ||
    fieldKey === 'maximumBidPercentage' ||
    fieldKey.startsWith('penalty') ||
    fieldKey.startsWith('accountPosting') ||
    fieldKey === 'companyChitNo' ||
    fieldKey === 'noAuctionInstalment' ||
    fieldKey === 'roundDividend'
  ) {
    return 'company';
  }
  if (fieldKey.startsWith('fdr') || fieldKey === 'sendSms') return 'fdr';
  return 'general';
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

function ToggleRow({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="col-md-6">
      <label className="branch-status-card form-check form-switch mb-0">
        <span className="branch-status-copy">
          <strong>{label}</strong>
        </span>
        <input
          type="checkbox"
          className="form-check-input m-0"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
      </label>
    </div>
  );
}

export default function ChitGroupFormPage({ mode, groupId }: ChitGroupFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [activeTab, setActiveTab] = useState<TabId>('general');
  const [detail, setDetail] = useState<ChitGroupDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedGroupId, setSavedGroupId] = useState<number | null>(
    groupId && Number.isFinite(groupId) ? groupId : null
  );

  const financialLocked = Boolean(detail?.hasTransactions);
  const title =
    mode === 'view'
      ? 'View Chit Group'
      : mode === 'edit'
        ? 'Edit Chit Group'
        : 'Chit Group Entry';

  const activeSectionIndex = SECTIONS.findIndex((section) => section.id === activeTab);
  const ActiveSectionIcon = SECTIONS[activeSectionIndex]?.icon ?? Building2;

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
      <div className="emp-page-header">
        <div>
          <Link to={LIST_PATH} className="text-decoration-none small text-muted">
            ← Back to chit groups
          </Link>
          <h2 className="h4 mb-0 mt-1 d-flex align-items-center gap-2">
            <Layers3 size={22} />
            {title}
          </h2>
          <p className="text-muted small mb-0 mt-1">
            Enter group, company, auction, F.D.R, enrollment, and accounting details
          </p>
        </div>
      </div>

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          setFieldValue,
          setValues,
          setErrors,
          setStatus,
          isSubmitting,
          status,
          setSubmitting,
        }) => {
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

          const saveDraft = async (options?: { navigateOnCreate?: boolean; stayWithToast?: boolean }) => {
            if (readOnly) return;
            const softErrors = softDraftValid(values);
            if (softErrors.length) {
              setSuccessMessage(null);
              setStatus(softErrors.join('. '));
              setActiveTab('general');
              return;
            }
            setStatus(null);
            setSuccessMessage(null);
            setSubmitting(true);
            try {
              const id = await persist(values, 'Draft', setFieldValue);
              if (options?.stayWithToast) {
                setSuccessMessage('Chit group saved as draft.');
                return;
              }
              if (mode === 'create' && !groupId && options?.navigateOnCreate) {
                navigate(`/masters/chit-group-management/${id}/edit`, { replace: true });
                return;
              }
              setSuccessMessage('Chit group saved as draft.');
            } catch (err: unknown) {
              setSuccessMessage(null);
              setStatus(apiErrorMessage(err, 'Unable to save draft.'));
            } finally {
              setSubmitting(false);
            }
          };

          const submitForApproval = async () => {
            if (readOnly) return;
            setStatus(null);
            setSuccessMessage(null);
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
                if (firstKey) setActiveTab(tabForField(firstKey));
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

          const handleCancel = () => {
            if (!readOnly && mode === 'edit' && detail) {
              setValues(detailToChitGroupForm(detail));
              setErrors({});
              setStatus(null);
              setSuccessMessage(null);
            }
            navigate(LIST_PATH);
          };

          const statusOptions: ChitGroupStatus[] =
            mode === 'create'
              ? ['Draft', 'Pending Approval']
              : detail
                ? [detail.groupStatus]
                : ['Draft', 'Pending Approval', 'Active', 'Completed', 'Closed'];

          const locked = readOnly || financialLocked;

          return (
            <Form>
              <div className="emp-form-shell">
                <aside className="emp-form-aside">
                  <div className="emp-form-aside-title">
                    <span>
                      <Building2 size={16} />
                    </span>
                    Group Information
                  </div>
                  <div className="emp-tab-list">
                    {SECTIONS.map((section, index) => {
                      const Icon = section.icon;
                      const complete = sectionComplete(section.id, values);
                      return (
                        <button
                          key={section.id}
                          type="button"
                          className={`emp-tab-btn${activeTab === section.id ? ' active' : ''}`}
                          onClick={() => setActiveTab(section.id)}
                        >
                          <span className="emp-tab-index">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="emp-tab-meta">
                            <span className="emp-tab-meta-label">
                              <Icon size={15} />
                              <span>{section.label}</span>
                            </span>
                            <small>
                              {complete ? 'Complete' : 'In progress'} · {section.description}
                            </small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                <section className="emp-form-main">
                  <div className="emp-form-header">
                    <ActiveSectionIcon size={18} className="text-primary" />
                    <h2>{SECTIONS[activeSectionIndex]?.label ?? 'Section'}</h2>
                  </div>

                  <div className="emp-stepper">
                    {SECTIONS.map((section, index) => (
                      <div
                        key={section.id}
                        className={`emp-step${activeSectionIndex === index ? ' active' : ''}${
                          activeSectionIndex > index ? ' done' : ''
                        }`}
                      >
                        <div className="emp-step-circle">{index + 1}</div>
                        {index < SECTIONS.length - 1 && <div className="emp-step-line" />}
                      </div>
                    ))}
                  </div>

                  {successMessage && (
                    <div className="alert alert-success py-2">{successMessage}</div>
                  )}
                  {status && <div className="alert alert-danger py-2">{status}</div>}
                  {financialLocked && (
                    <div className="alert alert-warning py-2">
                      Financial settings are locked because transactions already exist for this
                      group.
                    </div>
                  )}

                  <div className="emp-form-body">
                    {activeTab === 'general' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Group Name <span className="req">*</span>
                          </label>
                          <Field name="groupName" className="form-control" disabled={readOnly} />
                          <FieldError name="groupName" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Branch <span className="req">*</span>
                          </label>
                          <Field
                            as="select"
                            name="branchId"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="">Select branch</option>
                            {branches.map((branch) => (
                              <option key={branch.branchID} value={String(branch.branchID)}>
                                {branch.branchName}
                              </option>
                            ))}
                          </Field>
                          <FieldError name="branchId" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Chit Amount <span className="req">*</span>
                          </label>
                          <Field
                            name="totalChitValue"
                            type="number"
                            className="form-control"
                            disabled={locked}
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const next = event.target.value;
                              await setFieldValue('totalChitValue', next);
                              await syncInstallment(next, values.numberOfMembers);
                            }}
                          />
                          <FieldError name="totalChitValue" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            No. Of Instalments <span className="req">*</span>
                          </label>
                          <Field
                            name="chitDurationMonths"
                            type="number"
                            className="form-control"
                            disabled={locked}
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const next = event.target.value;
                              await setFieldValue('chitDurationMonths', next);
                              await syncEndDate(
                                values.groupStartDate,
                                next,
                                values.chitType
                              );
                            }}
                          />
                          <FieldError name="chitDurationMonths" />
                        </div>
                        <div className="col-md-6">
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
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Auction Type</label>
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
                          <small className="text-muted">Chit frequency (Monthly default)</small>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Group Code</label>
                          <Field
                            name="groupCode"
                            className="form-control"
                            placeholder="Auto on create"
                            disabled
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Reg. Number</label>
                          <Field name="regNumber" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Reg. Date</label>
                          <Field
                            type="date"
                            name="regDate"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Commencing Date <span className="req">*</span>
                          </label>
                          <Field
                            type="date"
                            name="groupStartDate"
                            className="form-control"
                            disabled={readOnly}
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const next = event.target.value;
                              await setFieldValue('groupStartDate', next);
                              await syncEndDate(next, values.chitDurationMonths, values.chitType);
                            }}
                          />
                          <FieldError name="groupStartDate" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Termination Date</label>
                          <Field type="date" name="groupEndDate" className="form-control" disabled />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Chit Series</label>
                          <Field name="chitSeries" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Chit No.</label>
                          <Field name="chitNo" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">PSO Number</label>
                          <Field name="psoNumber" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">PSO Date</label>
                          <Field
                            type="date"
                            name="psoDate"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Group Category</label>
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
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Group Status</label>
                          <Field as="select" name="groupStatus" className="form-select" disabled>
                            {statusOptions.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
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
                    )}

                    {activeTab === 'company' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Company Chit No.</label>
                          <Field name="companyChitNo" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            No Auction Instalment
                          </label>
                          <Field
                            name="noAuctionInstalment"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Company Commission % <span className="req">*</span>
                          </label>
                          <Field
                            name="commissionPercentage"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                          <FieldError name="commissionPercentage" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Max Ceiling %</label>
                          <Field
                            name="maxCeilingPercent"
                            type="number"
                            className="form-control"
                            disabled={locked}
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const next = event.target.value;
                              await setFieldValue('maxCeilingPercent', next);
                              await setFieldValue('maximumBidPercentage', next);
                            }}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Penalty NPS %</label>
                          <Field
                            name="penaltyNpsPercent"
                            type="number"
                            className="form-control"
                            disabled={locked}
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const next = event.target.value;
                              await setFieldValue('penaltyNpsPercent', next);
                              await setFieldValue('latePaymentPenalty', next);
                            }}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Penalty PS %</label>
                          <Field
                            name="penaltyPsPercent"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Inst. Amount</label>
                          <Field
                            name="monthlySubscriptionAmount"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                          <small className="text-muted">Auto-calculated; editable</small>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">GST (%)</label>
                          <Field
                            name="gstPercentage"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                        </div>
                        <ToggleRow
                          label="Round Dividend"
                          checked={Boolean(values.roundDividend)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('roundDividend', next);
                          }}
                        />
                        <ToggleRow
                          label="Account Posting — All"
                          checked={Boolean(values.accountPostingAll)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('accountPostingAll', next);
                          }}
                        />
                        <ToggleRow
                          label="Account Posting — Auction"
                          checked={Boolean(values.accountPostingAuction)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('accountPostingAuction', next);
                          }}
                        />
                        <ToggleRow
                          label="Account Posting — Payments"
                          checked={Boolean(values.accountPostingPayments)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('accountPostingPayments', next);
                          }}
                        />
                        <ToggleRow
                          label="Account Posting — Receipts"
                          checked={Boolean(values.accountPostingReceipts)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('accountPostingReceipts', next);
                          }}
                        />
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Minimum Bid (%)</label>
                          <Field
                            name="minimumBidPercentage"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                          <FieldError name="minimumBidPercentage" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Maximum Bid (%)</label>
                          <Field
                            name="maximumBidPercentage"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                          <FieldError name="maximumBidPercentage" />
                        </div>
                      </div>
                    )}

                    {activeTab === 'auction' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Auctions Per Month</label>
                          <Field
                            name="auctionsPerMonth"
                            type="number"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Inst. Amount</label>
                          <Field
                            name="monthlySubscriptionAmount"
                            type="number"
                            className="form-control"
                            disabled={locked}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Auction Day <span className="req">*</span>
                          </label>
                          <Field
                            as="select"
                            name="auctionDay"
                            className="form-select"
                            disabled={readOnly}
                          >
                            {DAYS.map((day) => (
                              <option key={day} value={day}>
                                {day}
                              </option>
                            ))}
                          </Field>
                          <FieldError name="auctionDay" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Auction Week No.</label>
                          <Field
                            as="select"
                            name="auctionWeekNo"
                            className="form-select"
                            disabled={readOnly}
                          >
                            {[1, 2, 3, 4, 5].map((week) => (
                              <option key={week} value={String(week)}>
                                Week {week}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Auction Time From</label>
                          <Field
                            type="time"
                            name="auctionTime"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Auction Time To</label>
                          <Field
                            type="time"
                            name="auctionTimeTo"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">
                            Auction Type <span className="req">*</span>
                          </label>
                          <Field
                            as="select"
                            name="auctionType"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="Open">Open</option>
                            <option value="Closed">Closed</option>
                            <option value="Online">Online</option>
                          </Field>
                          <FieldError name="auctionType" />
                        </div>
                        <div className="col-md-6">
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
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Auction Location</label>
                          <Field
                            name="auctionLocation"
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
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Minimum Bid</label>
                          <Field
                            type="number"
                            name="minimumBid"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Maximum Bid</label>
                          <Field
                            type="number"
                            name="maximumBid"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Bid Increment</label>
                          <Field
                            type="number"
                            name="bidIncrementAmount"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                      </div>
                    )}

                    {activeTab === 'fdr' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">F.D.R Number</label>
                          <Field name="fdrNumber" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">F.D.R Date</label>
                          <Field
                            type="date"
                            name="fdrDate"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">F.D.R Amount</label>
                          <Field
                            name="fdrAmount"
                            type="number"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Maturity Amount</label>
                          <Field
                            name="fdrMaturityAmount"
                            type="number"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Maturity Date</label>
                          <Field
                            type="date"
                            name="fdrMaturityDate"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Interest Period</label>
                          <Field
                            as="select"
                            name="fdrInterestPeriod"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="Monthly">Monthly</option>
                            <option value="Quarterly">Quarterly</option>
                            <option value="Half-Yearly">Half-Yearly</option>
                            <option value="Yearly">Yearly</option>
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Rate of Interest %</label>
                          <Field
                            name="fdrRateOfInterest"
                            type="number"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Bank Name</label>
                          <Field name="fdrBankName" className="form-control" disabled={readOnly} />
                        </div>
                        <ToggleRow
                          label="Send SMS"
                          checked={Boolean(values.sendSms)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('sendSms', next);
                          }}
                        />
                      </div>
                    )}

                    {activeTab === 'enrollment' && (
                      <div className="row g-3">
                        <div className="col-md-6">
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
                        <div className="col-md-6">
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
                        <div className="col-md-6">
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
                        <ToggleRow
                          label="Allow New Enrollment"
                          checked={Boolean(values.allowNewEnrollment)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('allowNewEnrollment', next);
                          }}
                        />
                        <ToggleRow
                          label="Guarantor Required"
                          checked={Boolean(values.requireGuarantor)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('requireGuarantor', next);
                          }}
                        />
                        <ToggleRow
                          label="KYC Required"
                          checked={Boolean(values.requireKyc)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('requireKyc', next);
                          }}
                        />
                        <ToggleRow
                          label="Allow Member Transfer"
                          checked={Boolean(values.allowMemberTransfer)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('allowMemberTransfer', next);
                          }}
                        />
                      </div>
                    )}

                    {activeTab === 'accounts' && (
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
                            <Field
                              as="select"
                              name={name}
                              className="form-select"
                              disabled={readOnly}
                            >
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
                    )}

                    {activeTab === 'additional' && (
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
                                  [employee.firstName, employee.lastName]
                                    .filter(Boolean)
                                    .join(' ') ||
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
                          <small className="text-muted">User notes only (meta stored separately)</small>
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
                    )}
                  </div>

                  <div className="emp-form-actions">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => handleCancel()}
                    >
                      <X size={16} className="me-1" />
                      {readOnly ? 'Close' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => navigate(LIST_PATH)}
                    >
                      <List size={16} className="me-1" />
                      Go To List
                    </button>
                    {!readOnly && (
                      <>
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          disabled={isSubmitting}
                          onClick={() => {
                            void saveDraft({ navigateOnCreate: true });
                          }}
                        >
                          <Save size={16} className="me-1" />
                          {isSubmitting ? 'Saving...' : 'Save as Draft'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isSubmitting}
                          onClick={() => {
                            void saveDraft({ stayWithToast: true });
                          }}
                        >
                          <Save size={16} className="me-1" />
                          {isSubmitting ? 'Saving...' : 'Save'}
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
                </section>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}