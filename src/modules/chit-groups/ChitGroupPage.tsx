import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Layers3,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  branchSettingsApi,
  type AccountOption,
} from '../../services/branchSettingsService';
import {
  chitGroupApi,
  emptyChitGroupForm,
  type ChitGroupDetail,
  type ChitGroupFormValues,
  type ChitGroupListRecord,
  type ChitGroupStatus,
} from '../../services/chitGroupService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  groupName: Yup.string().trim().required('Group name is required'),
  branchId: Yup.string().required('Branch is required'),
  chitType: Yup.string().required('Chit type is required'),
  numberOfMembers: Yup.number().typeError('Enter members').required('Required').min(1),
  groupStartDate: Yup.string().required('Start date is required'),
  chitDurationMonths: Yup.number().typeError('Enter duration').required('Required').min(1),
  monthlySubscriptionAmount: Yup.number().typeError('Enter amount').required('Required').min(1),
  totalChitValue: Yup.number().typeError('Enter value').required('Required').min(1),
  commissionPercentage: Yup.number().typeError('Enter %').required('Required').min(0),
  auctionType: Yup.string().required('Auction type is required'),
  auctionFrequency: Yup.string().required('Auction frequency is required'),
  auctionDay: Yup.string().required('Auction day is required'),
  dividendDistribution: Yup.string().required('Dividend distribution is required'),
  enrollmentStartDate: Yup.string().required('Enrollment start is required'),
  enrollmentEndDate: Yup.string().required('Enrollment end is required'),
  maximumMembers: Yup.number().typeError('Enter max members').required('Required').min(1),
  collectionAccountId: Yup.string().required('Collection account is required'),
  liabilityAccountId: Yup.string().required('Liability account is required'),
  commissionIncomeAccountId: Yup.string().required('Commission account is required'),
  dividendPayableAccountId: Yup.string().required('Dividend account is required'),
  groupStatus: Yup.string().required('Status is required'),
});

type PanelMode = 'create' | 'edit' | 'view';

const addMonths = (dateText: string, months: number) => {
  if (!dateText || !months) return '';
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.getDate();
  date.setMonth(date.getMonth() + months);
  if (date.getDate() < day) date.setDate(0);
  return date.toISOString().slice(0, 10);
};

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

const toForm = (detail: ChitGroupDetail): ChitGroupFormValues => ({
  ...emptyChitGroupForm(),
  groupCode: detail.groupCode,
  groupName: detail.groupName,
  branchId: String(detail.branchId),
  chitType: detail.chitType,
  groupCategory: detail.groupCategory ?? '',
  numberOfMembers: String(detail.numberOfMembers),
  groupStartDate: detail.groupStartDate,
  groupEndDate: detail.groupEndDate,
  groupStatus: detail.groupStatus,
  description: detail.description ?? '',
  totalChitValue: String(detail.financial.totalChitValue ?? ''),
  monthlySubscriptionAmount: String(detail.financial.monthlySubscriptionAmount ?? ''),
  chitDurationMonths: String(detail.financial.chitDurationMonths ?? ''),
  commissionPercentage: String(detail.financial.commissionPercentage ?? ''),
  foremanCommission:
    detail.financial.foremanCommission === null ? '' : String(detail.financial.foremanCommission),
  gstPercentage:
    detail.financial.gstPercentage === null ? '' : String(detail.financial.gstPercentage),
  latePaymentPenalty:
    detail.financial.latePaymentPenalty === null
      ? ''
      : String(detail.financial.latePaymentPenalty),
  latePaymentPenaltyType: detail.financial.latePaymentPenaltyType ?? 'Amount',
  minimumBidPercentage:
    detail.financial.minimumBidPercentage === null
      ? ''
      : String(detail.financial.minimumBidPercentage),
  maximumBidPercentage:
    detail.financial.maximumBidPercentage === null
      ? ''
      : String(detail.financial.maximumBidPercentage),
  auctionType: detail.auction.auctionType ?? 'Open',
  auctionFrequency: detail.auction.auctionFrequency ?? 'Monthly',
  auctionDay: detail.auction.auctionDay ?? 'Sunday',
  auctionTime: detail.auction.auctionTime ?? '',
  auctionLocation: detail.auction.auctionLocation ?? '',
  minimumBid: detail.auction.minimumBid === null ? '' : String(detail.auction.minimumBid),
  maximumBid: detail.auction.maximumBid === null ? '' : String(detail.auction.maximumBid),
  bidIncrementAmount:
    detail.auction.bidIncrementAmount === null
      ? ''
      : String(detail.auction.bidIncrementAmount),
  dividendDistribution: detail.auction.dividendDistribution ?? 'equal',
  enrollmentStartDate: detail.enrollment.enrollmentStartDate ?? '',
  enrollmentEndDate: detail.enrollment.enrollmentEndDate ?? '',
  maximumMembers: String(detail.enrollment.maximumMembers ?? ''),
  allowNewEnrollment: detail.enrollment.allowNewEnrollment,
  requireGuarantor: detail.enrollment.requireGuarantor,
  requireKyc: detail.enrollment.requireKyc,
  allowMemberTransfer: detail.enrollment.allowMemberTransfer,
  collectionAccountId: detail.accounts.collectionAccountId
    ? String(detail.accounts.collectionAccountId)
    : '',
  liabilityAccountId: detail.accounts.liabilityAccountId
    ? String(detail.accounts.liabilityAccountId)
    : '',
  commissionIncomeAccountId: detail.accounts.commissionIncomeAccountId
    ? String(detail.accounts.commissionIncomeAccountId)
    : '',
  penaltyIncomeAccountId: detail.accounts.penaltyIncomeAccountId
    ? String(detail.accounts.penaltyIncomeAccountId)
    : '',
  dividendPayableAccountId: detail.accounts.dividendPayableAccountId
    ? String(detail.accounts.dividendPayableAccountId)
    : '',
});

const buildPayload = (values: ChitGroupFormValues) => ({
  groupCode: values.groupCode.trim() || null,
  groupName: values.groupName.trim(),
  branchId: Number(values.branchId),
  chitType: values.chitType,
  groupCategory: values.groupCategory.trim() || null,
  numberOfMembers: Number(values.numberOfMembers),
  groupStartDate: values.groupStartDate,
  groupStatus: values.groupStatus,
  description: values.description.trim() || null,
  financial: {
    totalChitValue: Number(values.totalChitValue),
    monthlySubscriptionAmount: Number(values.monthlySubscriptionAmount),
    chitDurationMonths: Number(values.chitDurationMonths),
    commissionPercentage: Number(values.commissionPercentage),
    foremanCommission: values.foremanCommission ? Number(values.foremanCommission) : null,
    gstPercentage: values.gstPercentage ? Number(values.gstPercentage) : null,
    latePaymentPenalty: values.latePaymentPenalty ? Number(values.latePaymentPenalty) : null,
    latePaymentPenaltyType: values.latePaymentPenaltyType || null,
    minimumBidPercentage: values.minimumBidPercentage
      ? Number(values.minimumBidPercentage)
      : null,
    maximumBidPercentage: values.maximumBidPercentage
      ? Number(values.maximumBidPercentage)
      : null,
  },
  auction: {
    auctionType: values.auctionType,
    auctionFrequency: values.auctionFrequency,
    auctionDay: values.auctionDay,
    auctionTime: values.auctionTime || null,
    auctionLocation: values.auctionLocation.trim() || null,
    minimumBid: values.minimumBid ? Number(values.minimumBid) : null,
    maximumBid: values.maximumBid ? Number(values.maximumBid) : null,
    bidIncrementAmount: values.bidIncrementAmount ? Number(values.bidIncrementAmount) : null,
    dividendDistribution: values.dividendDistribution,
  },
  enrollment: {
    enrollmentStartDate: values.enrollmentStartDate,
    enrollmentEndDate: values.enrollmentEndDate,
    maximumMembers: Number(values.maximumMembers),
    allowNewEnrollment: values.allowNewEnrollment,
    requireGuarantor: values.requireGuarantor,
    requireKyc: values.requireKyc,
    allowMemberTransfer: values.allowMemberTransfer,
  },
  accounts: {
    collectionAccountId: Number(values.collectionAccountId),
    liabilityAccountId: Number(values.liabilityAccountId),
    commissionIncomeAccountId: Number(values.commissionIncomeAccountId),
    penaltyIncomeAccountId: values.penaltyIncomeAccountId
      ? Number(values.penaltyIncomeAccountId)
      : null,
    dividendPayableAccountId: Number(values.dividendPayableAccountId),
  },
});

export default function ChitGroupPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<ChitGroupListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterChitType, setFilterChitType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterStartFrom, setFilterStartFrom] = useState('');
  const [filterStartTo, setFilterStartTo] = useState('');
  const [filterEndFrom, setFilterEndFrom] = useState('');
  const [filterEndTo, setFilterEndTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    chitType: '',
    status: '',
    startFrom: '',
    startTo: '',
    endFrom: '',
    endTo: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<ChitGroupDetail | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';
  const financialLocked = Boolean(editing?.hasTransactions);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await chitGroupApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        chitType: applied.chitType || undefined,
        groupStatus: applied.status || undefined,
        startDateFrom: applied.startFrom || undefined,
        startDateTo: applied.startTo || undefined,
        endDateFrom: applied.endFrom || undefined,
        endDateTo: applied.endTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load chit groups.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query, applied]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, lookupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        branchSettingsApi.lookups(),
      ]);
      setBranches(branchResult.data);
      setAccounts(lookupResult.accounts);
    } catch {
      setBranches([]);
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    const state = location.state as { openCreate?: boolean } | null;
    if (state?.openCreate) {
      navigate('/masters/chit-group-management/add', { replace: true });
    }
  }, [location.state, navigate]);

  const openCreate = () => {
    navigate('/masters/chit-group-management/add');
  };

  const openEdit = (record: ChitGroupListRecord) => {
    navigate(`/masters/chit-group-management/${record.groupId}/edit`);
  };

  const openView = (record: ChitGroupListRecord) => {
    navigate(`/masters/chit-group-management/${record.groupId}/view`);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: ChitGroupListRecord) => {
    if (record.groupStatus === 'Closed') return;
    if (!window.confirm(`Close chit group "${record.groupName}"?`)) return;
    try {
      await chitGroupApi.deactivate(record.groupId);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to close chit group.';
      setError(message);
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      chitType: filterChitType,
      status: filterStatus,
      startFrom: filterStartFrom,
      startTo: filterStartTo,
      endFrom: filterEndFrom,
      endTo: filterEndTo,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterBranchId('');
    setFilterChitType('');
    setFilterStatus('');
    setFilterStartFrom('');
    setFilterStartTo('');
    setFilterEndFrom('');
    setFilterEndTo('');
    setApplied({
      branchId: '',
      chitType: '',
      status: '',
      startFrom: '',
      startTo: '',
      endFrom: '',
      endTo: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyChitGroupForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Chit Group' : panelMode === 'edit' ? 'Edit Chit Group' : 'Add Chit Group';

  const accountOptions = useMemo(() => accounts, [accounts]);

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Chit Group Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Configure groups, financials, auctions, enrollment, and accounts
          </p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn btn-primary page-add-icon-btn" onClick={openCreate}>
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Code or name..."
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">All</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={branch.branchID}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Chit Type</label>
            <select
              className="form-select"
              value={filterChitType}
              onChange={(event) => setFilterChitType(event.target.value)}
            >
              <option value="">All</option>
              <option value="Standard">Standard</option>
              <option value="Special">Special</option>
              <option value="Quick">Quick</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              {(['Draft', 'Pending Approval', 'Active', 'Completed', 'Closed'] as ChitGroupStatus[]).map(
                (status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                )
              )}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Start From</label>
            <input
              type="date"
              className="form-control"
              value={filterStartFrom}
              onChange={(event) => setFilterStartFrom(event.target.value)}
            />
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Start To</label>
            <input
              type="date"
              className="form-control"
              value={filterStartTo}
              onChange={(event) => setFilterStartTo(event.target.value)}
            />
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">End From</label>
            <input
              type="date"
              className="form-control"
              value={filterEndFrom}
              onChange={(event) => setFilterEndFrom(event.target.value)}
            />
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">End To</label>
            <input
              type="date"
              className="form-control"
              value={filterEndTo}
              onChange={(event) => setFilterEndTo(event.target.value)}
            />
          </div>
          <div className="col-md-3 d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
              Apply
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Group Code</th>
                <th>Group Name</th>
                <th>Branch</th>
                <th>Chit Value</th>
                <th>Members</th>
                <th>Monthly Amount</th>
                <th>Duration</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    Loading chit groups...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No chit groups found. Click + to create one.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.groupId}>
                    <td className="fw-semibold">{record.groupCode}</td>
                    <td>{record.groupName}</td>
                    <td>{record.branchName || '-'}</td>
                    <td>{money(record.totalChitValue)}</td>
                    <td>
                      {record.enrolledMembers} / {record.numberOfMembers}
                    </td>
                    <td>{money(record.monthlySubscriptionAmount)}</td>
                    <td>{record.chitDurationMonths ? `${record.chitDurationMonths} mo` : '-'}</td>
                    <td>{record.groupStartDate}</td>
                    <td>{record.groupEndDate}</td>
                    <td>
                      <span className="badge text-bg-secondary">{record.groupStatus}</span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => {
                            void openView(record);
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => {
                            void openEdit(record);
                          }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={record.groupStatus === 'Closed'}
                          onClick={() => {
                            void handleDeactivate(record);
                          }}
                        >
                          <Power size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} groups
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>

      {panelOpen && <div className="offcanvas-backdrop fade show" onClick={closePanel} />}
      <div
        className={`offcanvas offcanvas-end branch-offcanvas${panelOpen ? ' show' : ''}`}
        tabIndex={-1}
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon">
              <Layers3 size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0">{panelTitle}</h5>
              <p className="branch-offcanvas-subtitle mb-0">
                Sections: Basic, Financial, Auction, Enrollment, Accounting
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-light" onClick={closePanel}>
            <X size={16} />
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = buildPayload(values);
              if (editing) {
                await chitGroupApi.update(editing.groupId, payload);
              } else {
                await chitGroupApi.create(payload);
              }
              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save chit group.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => {
            const recalculate = async (
              monthly: string,
              duration: string,
              startDate: string
            ) => {
              const m = Number(monthly);
              const d = Number(duration);
              if (Number.isFinite(m) && Number.isFinite(d) && m > 0 && d > 0) {
                await setFieldValue('totalChitValue', String(m * d));
              }
              if (startDate && Number.isFinite(d) && d > 0) {
                await setFieldValue('groupEndDate', addMonths(startDate, d));
              }
            };

            return (
              <Form className="branch-offcanvas-form">
                <div className="offcanvas-body">
                  {status && <div className="alert alert-danger py-2">{status}</div>}
                  {financialLocked && (
                    <div className="alert alert-warning py-2">
                      Financial settings are locked because transactions already exist.
                    </div>
                  )}

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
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
                        <div className="text-danger small">
                          <ErrorMessage name="groupName" />
                        </div>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Branch <span className="req">*</span>
                        </label>
                        <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={branch.branchID}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <div className="text-danger small">
                          <ErrorMessage name="branchId" />
                        </div>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Chit Type <span className="req">*</span>
                        </label>
                        <Field as="select" name="chitType" className="form-select" disabled={readOnly}>
                          <option value="Standard">Standard</option>
                          <option value="Special">Special</option>
                          <option value="Quick">Quick</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Group Category</label>
                        <Field name="groupCategory" className="form-control" disabled={readOnly} />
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
                            await setFieldValue('numberOfMembers', event.target.value);
                            if (!values.maximumMembers) {
                              await setFieldValue('maximumMembers', event.target.value);
                            }
                          }}
                        />
                        <div className="text-danger small">
                          <ErrorMessage name="numberOfMembers" />
                        </div>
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
                            await setFieldValue('groupStartDate', event.target.value);
                            await recalculate(
                              values.monthlySubscriptionAmount,
                              values.chitDurationMonths,
                              event.target.value
                            );
                          }}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Group End Date</label>
                        <Field type="date" name="groupEndDate" className="form-control" disabled />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Group Status <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="groupStatus"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {(['Draft', 'Pending Approval', 'Active', 'Completed', 'Closed'] as const).map(
                            (item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            )
                          )}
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
                  </section>

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">B. Financial Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Monthly Subscription <span className="req">*</span>
                        </label>
                        <Field
                          name="monthlySubscriptionAmount"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                          onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                            await setFieldValue('monthlySubscriptionAmount', event.target.value);
                            await recalculate(
                              event.target.value,
                              values.chitDurationMonths,
                              values.groupStartDate
                            );
                          }}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Duration (Months) <span className="req">*</span>
                        </label>
                        <Field
                          name="chitDurationMonths"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                          onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                            await setFieldValue('chitDurationMonths', event.target.value);
                            await recalculate(
                              values.monthlySubscriptionAmount,
                              event.target.value,
                              values.groupStartDate
                            );
                          }}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Total Chit Value <span className="req">*</span>
                        </label>
                        <Field
                          name="totalChitValue"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Commission % <span className="req">*</span>
                        </label>
                        <Field
                          name="commissionPercentage"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Foreman Commission</label>
                        <Field
                          name="foremanCommission"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">GST %</label>
                        <Field
                          name="gstPercentage"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                        />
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
                          <option value="Amount">Amount</option>
                          <option value="Percentage">Percentage</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Min Bid %</label>
                        <Field
                          name="minimumBidPercentage"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Max Bid %</label>
                        <Field
                          name="maximumBidPercentage"
                          type="number"
                          className="form-control"
                          disabled={readOnly || financialLocked}
                        />
                      </div>
                    </div>
                  </section>

                  <section className="branch-form-section">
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
                          <option value="Bi-Weekly">Bi-Weekly</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Auction Day <span className="req">*</span>
                        </label>
                        <Field as="select" name="auctionDay" className="form-select" disabled={readOnly}>
                          {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
                            (day) => (
                              <option key={day} value={day}>
                                {day}
                              </option>
                            )
                          )}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Auction Time</label>
                        <Field type="time" name="auctionTime" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">Auction Location</label>
                        <Field name="auctionLocation" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Minimum Bid</label>
                        <Field type="number" name="minimumBid" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Maximum Bid</label>
                        <Field type="number" name="maximumBid" className="form-control" disabled={readOnly} />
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
                      </div>
                    </div>
                  </section>

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Member Enrollment Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Enrollment Start <span className="req">*</span>
                        </label>
                        <Field
                          type="date"
                          name="enrollmentStartDate"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Enrollment End <span className="req">*</span>
                        </label>
                        <Field
                          type="date"
                          name="enrollmentEndDate"
                          className="form-control"
                          disabled={readOnly}
                        />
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
                      </div>
                      {(
                        [
                          ['allowNewEnrollment', 'Allow New Enrollment'],
                          ['requireGuarantor', 'Require Guarantor'],
                          ['requireKyc', 'Require KYC'],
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

                  <section className="branch-form-section mb-0">
                    <h6 className="branch-form-section-title">E. Accounting Settings</h6>
                    <div className="row g-3">
                      {(
                        [
                          ['collectionAccountId', 'Chit Collection Account', true],
                          ['liabilityAccountId', 'Chit Liability Account', true],
                          ['commissionIncomeAccountId', 'Commission Income Account', true],
                          ['penaltyIncomeAccountId', 'Penalty Income Account', false],
                          ['dividendPayableAccountId', 'Dividend Payable Account', true],
                        ] as const
                      ).map(([name, label, required]) => (
                        <div className="col-md-6" key={name}>
                          <label className="form-label branch-form-label">
                            {label}
                            {required ? <span className="req"> *</span> : null}
                          </label>
                          <Field as="select" name={name} className="form-select" disabled={readOnly}>
                            <option value="">Select account</option>
                            {accountOptions.map((account) => (
                              <option key={account.accountId} value={account.accountId}>
                                {account.accountName} ({account.accountCode})
                              </option>
                            ))}
                          </Field>
                          {required && (
                            <div className="text-danger small">
                              <ErrorMessage name={name} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="branch-offcanvas-footer border-top">
                  <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  {!readOnly && (
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      <Save size={16} className="me-1" />
                      {isSubmitting ? 'Saving...' : editing ? 'Update Group' : 'Create Group'}
                    </button>
                  )}
                  {readOnly && editing && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setPanelMode('edit')}
                    >
                      <Pencil size={16} className="me-1" />
                      Edit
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
