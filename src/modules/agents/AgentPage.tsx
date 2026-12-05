import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  agentApi,
  emptyAgentForm,
  type AgentDetail,
  type AgentFormValues,
  type AgentListRecord,
} from '../../services/agentService';
import { areaApi, type AreaRecord } from '../../services/areaService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import { departmentApi, type DepartmentRecord } from '../../services/departmentService';
import { routeApi, type RouteRecord } from '../../services/routeService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const STATES = ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Puducherry'];
const TN_DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Erode',
  'Tirunelveli',
  'Thanjavur',
  'Vellore',
  'Tiruppur',
];

const schema = Yup.object({
  agentName: Yup.string().trim().required('Agent name is required'),
  agentType: Yup.string().required('Agent type is required'),
  mobileNumber: Yup.string().trim().required('Mobile number is required'),
  joiningDate: Yup.string().required('Joining date is required'),
  agentStatus: Yup.string().required('Agent status is required'),
  addressLine1: Yup.string().trim().required('Address line 1 is required'),
  state: Yup.string().required('State is required'),
  district: Yup.string().required('District is required'),
  city: Yup.string().trim().required('City is required'),
  pincode: Yup.string().trim().required('Pincode is required'),
  branchId: Yup.string().required('Branch is required'),
  areaIds: Yup.array().min(1, 'Select at least one area'),
  assignmentStartDate: Yup.string().required('Assignment start date is required'),
  aadhaarNumber: Yup.string()
    .trim()
    .matches(/^(\d{12})?$/, 'Aadhaar must be 12 digits')
    .nullable(),
  kycStatus: Yup.string().required('KYC status is required'),
  accountHolderName: Yup.string().trim().required('Account holder name is required'),
  bankName: Yup.string().trim().required('Bank name is required'),
  accountNumber: Yup.string().nullable(),
  ifscCode: Yup.string().trim().required('IFSC is required'),
  accountType: Yup.string().required('Account type is required'),
  bankVerificationStatus: Yup.string().required('Bank verification status is required'),
  commissionType: Yup.string().required('Commission type is required'),
  collectionCommissionPercent: Yup.number()
    .typeError('Enter commission')
    .required('Collection commission is required')
    .min(0),
  commissionEffectiveDate: Yup.string().required('Commission effective date is required'),
  commissionCalculationBasis: Yup.string().required('Calculation basis is required'),
});

type PanelMode = 'create' | 'edit' | 'view';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const fileNameFromInput = (event: ChangeEvent<HTMLInputElement>) =>
  event.target.files?.[0]?.name ?? '';

const toForm = (detail: AgentDetail): AgentFormValues => ({
  ...emptyAgentForm(),
  agentCode: detail.agentCode,
  agentType: detail.agentType || 'Individual',
  agentName: detail.agentName,
  fatherHusbandName: detail.fatherHusbandName ?? '',
  gender: detail.gender ?? '',
  dateOfBirth: detail.dateOfBirth ?? '',
  maritalStatus: detail.maritalStatus ?? '',
  mobileNumber: detail.mobileNumber,
  alternateMobile: detail.alternateMobile ?? '',
  email: detail.email ?? '',
  profilePhotoFileName: detail.profilePhotoFileName ?? '',
  joiningDate: detail.joiningDate ?? '',
  agentStatus: detail.agentStatus,
  addressLine1: detail.address.addressLine1 ?? '',
  addressLine2: detail.address.addressLine2 ?? '',
  state: detail.address.state || 'Tamil Nadu',
  district: detail.address.district ?? '',
  taluk: detail.address.taluk ?? '',
  city: detail.address.city ?? '',
  pincode: detail.address.pincode ?? '',
  addressProofFileName: detail.address.addressProofFileName ?? '',
  branchId: detail.assignment.branchId ? String(detail.assignment.branchId) : '',
  departmentId: detail.assignment.departmentId ? String(detail.assignment.departmentId) : '',
  reportingManagerId: detail.assignment.reportingManagerId
    ? String(detail.assignment.reportingManagerId)
    : '',
  reportingManagerType: detail.assignment.reportingManagerType ?? 'Staff',
  areaIds: detail.assignment.areaIds.map(String),
  routeIds: detail.assignment.routeIds.map(String),
  assignmentStartDate: detail.assignment.assignmentStartDate ?? '',
  assignmentEndDate: detail.assignment.assignmentEndDate ?? '',
  collectionResponsibility: detail.assignment.collectionResponsibility,
  panNumber: '',
  aadhaarNumber: '',
  voterId: detail.kyc.voterId ?? '',
  drivingLicence: detail.kyc.drivingLicence ?? '',
  kycStatus: detail.kyc.kycStatus ?? 'Pending',
  policeVerification: detail.kyc.policeVerification ?? '',
  documentNames: detail.documents.map((d) => d.fileName).filter(Boolean).join(', '),
  kycRemarks: detail.kyc.verificationRemarks ?? '',
  accountHolderName: detail.bank.accountHolderName ?? '',
  bankName: detail.bank.bankName ?? '',
  bankBranchName: detail.bank.branchName ?? '',
  accountNumber: '',
  ifscCode: detail.bank.ifscCode ?? '',
  accountType: detail.bank.accountType ?? 'Savings',
  cancelledChequeFileName: detail.bank.cancelledChequeFileName ?? '',
  bankVerificationStatus: detail.bank.bankVerificationStatus ?? 'Pending',
  commissionType: detail.commission.commissionType ?? 'Percentage',
  collectionCommissionPercent:
    detail.commission.collectionCommissionPercent === null
      ? ''
      : String(detail.commission.collectionCommissionPercent),
  enrollmentCommission:
    detail.commission.enrollmentCommission === null
      ? ''
      : String(detail.commission.enrollmentCommission),
  auctionCommission:
    detail.commission.auctionCommission === null
      ? ''
      : String(detail.commission.auctionCommission),
  commissionEffectiveDate: detail.commission.commissionEffectiveDate ?? '',
  commissionCalculationBasis: detail.commission.commissionCalculationBasis ?? 'Collected Amount',
  minimumCommission:
    detail.commission.minimumCommission === null
      ? ''
      : String(detail.commission.minimumCommission),
  maximumCommission:
    detail.commission.maximumCommission === null
      ? ''
      : String(detail.commission.maximumCommission),
});

const buildPayload = (values: AgentFormValues) => {
  const documents: Array<{ documentType: string; fileName: string }> = [];
  if (values.profilePhotoFileName.trim()) {
    documents.push({ documentType: 'Profile Photo', fileName: values.profilePhotoFileName.trim() });
  }
  if (values.addressProofFileName.trim()) {
    documents.push({ documentType: 'Address Proof', fileName: values.addressProofFileName.trim() });
  }
  if (values.documentNames.trim()) {
    documents.push({ documentType: 'KYC', fileName: values.documentNames.trim() });
  }
  if (values.cancelledChequeFileName.trim()) {
    documents.push({
      documentType: 'Cancelled Cheque',
      fileName: values.cancelledChequeFileName.trim(),
    });
  }

  return {
    agentType: values.agentType,
    agentName: values.agentName.trim(),
    fatherHusbandName: values.fatherHusbandName.trim() || null,
    gender: values.gender || null,
    dateOfBirth: values.dateOfBirth || null,
    maritalStatus: values.maritalStatus || null,
    mobileNumber: values.mobileNumber.trim(),
    alternateMobile: values.alternateMobile.trim() || null,
    email: values.email.trim() || null,
    profilePhotoFileName: values.profilePhotoFileName.trim() || null,
    joiningDate: values.joiningDate,
    agentStatus: values.agentStatus,
    address: {
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2.trim() || null,
      state: values.state,
      district: values.district,
      taluk: values.taluk.trim() || null,
      city: values.city.trim(),
      pincode: values.pincode.trim(),
      addressProofFileName: values.addressProofFileName.trim() || null,
    },
    assignment: {
      branchId: Number(values.branchId),
      departmentId: values.departmentId ? Number(values.departmentId) : null,
      reportingManagerId: values.reportingManagerId ? Number(values.reportingManagerId) : null,
      reportingManagerType: values.reportingManagerType || null,
      areaIds: values.areaIds.map(Number),
      routeIds: values.routeIds.map(Number),
      assignmentStartDate: values.assignmentStartDate,
      assignmentEndDate: values.assignmentEndDate || null,
      collectionResponsibility: values.collectionResponsibility,
    },
    kyc: {
      panNumber: values.panNumber.trim() || null,
      aadhaarNumber: values.aadhaarNumber.trim() || null,
      voterId: values.voterId.trim() || null,
      drivingLicence: values.drivingLicence.trim() || null,
      kycStatus: values.kycStatus,
      policeVerification: values.policeVerification || null,
      verificationRemarks: values.kycRemarks.trim() || null,
    },
    bank: {
      accountHolderName: values.accountHolderName.trim(),
      bankName: values.bankName.trim(),
      branchName: values.bankBranchName.trim() || null,
      accountNumber: values.accountNumber.trim() || null,
      ifscCode: values.ifscCode.trim(),
      accountType: values.accountType,
      cancelledChequeFileName: values.cancelledChequeFileName.trim() || null,
      bankVerificationStatus: values.bankVerificationStatus,
    },
    commission: {
      commissionType: values.commissionType,
      collectionCommissionPercent: Number(values.collectionCommissionPercent),
      enrollmentCommission: values.enrollmentCommission
        ? Number(values.enrollmentCommission)
        : null,
      auctionCommission: values.auctionCommission ? Number(values.auctionCommission) : null,
      commissionEffectiveDate: values.commissionEffectiveDate,
      commissionCalculationBasis: values.commissionCalculationBasis,
      minimumCommission: values.minimumCommission ? Number(values.minimumCommission) : null,
      maximumCommission: values.maximumCommission ? Number(values.maximumCommission) : null,
    },
    documents,
  };
};

export default function AgentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<AgentListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterAreaId, setFilterAreaId] = useState('');
  const [filterRouteId, setFilterRouteId] = useState('');
  const [filterAgentStatus, setFilterAgentStatus] = useState('');
  const [filterKycStatus, setFilterKycStatus] = useState('');
  const [filterJoiningFrom, setFilterJoiningFrom] = useState('');
  const [filterJoiningTo, setFilterJoiningTo] = useState('');
  const [filterPerformance, setFilterPerformance] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    branchId: '',
    areaId: '',
    routeId: '',
    agentStatus: '',
    kycStatus: '',
    joiningFrom: '',
    joiningTo: '',
    performance: '',
  });
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [areas, setAreas] = useState<AreaRecord[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [agentsForManager, setAgentsForManager] = useState<AgentListRecord[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<AgentDetail | null>(null);
  const pageSize = 20;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await agentApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        areaId: appliedFilters.areaId ? Number(appliedFilters.areaId) : undefined,
        routeId: appliedFilters.routeId ? Number(appliedFilters.routeId) : undefined,
        agentStatus: appliedFilters.agentStatus || undefined,
        kycStatus: appliedFilters.kycStatus || undefined,
        joiningDateFrom: appliedFilters.joiningFrom || undefined,
        joiningDateTo: appliedFilters.joiningTo || undefined,
        collectionPerformance: appliedFilters.performance || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load agents.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, areaResult, routeResult, deptResult, managerResult, agentResult] =
        await Promise.all([
          branchApi.list({ page: 1, pageSize: 100 }),
          areaApi.list({ page: 1, pageSize: 100, status: 'Active' }),
          routeApi.list({ page: 1, pageSize: 100, status: 'Active' }),
          departmentApi.list({ page: 1, pageSize: 100, status: 'Active' }),
          branchApi.managers(),
          agentApi.list({ page: 1, pageSize: 100, agentStatus: 'Active' }),
        ]);
      setBranches(branchResult.data);
      setAreas(areaResult.data);
      setRoutes(routeResult.data);
      setDepartments(deptResult.data);
      setManagers(managerResult.data);
      setAgentsForManager(agentResult.data);
    } catch {
      setBranches([]);
      setAreas([]);
      setRoutes([]);
      setDepartments([]);
      setManagers([]);
      setAgentsForManager([]);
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
      setEditing(null);
      setPanelMode('create');
      setPanelOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const filterAreas = useMemo(
    () =>
      filterBranchId
        ? areas.filter((area) => String(area.branchId) === filterBranchId)
        : areas,
    [areas, filterBranchId]
  );

  const filterRoutes = useMemo(
    () =>
      filterBranchId
        ? routes.filter((route) => String(route.branchId) === filterBranchId)
        : routes,
    [routes, filterBranchId]
  );

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: AgentListRecord) => {
    try {
      const detail = await agentApi.get(record.agentId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load agent.'
      );
    }
  };

  const openView = (record: AgentListRecord) => {
    navigate(`/masters/agent-management/${record.agentId}/view`);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: AgentListRecord) => {
    if (record.agentStatus === 'Inactive') return;
    if (!window.confirm(`Deactivate agent "${record.agentName}"?`)) return;
    try {
      await agentApi.deactivate(record.agentId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate agent.'
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      branchId: filterBranchId,
      areaId: filterAreaId,
      routeId: filterRouteId,
      agentStatus: filterAgentStatus,
      kycStatus: filterKycStatus,
      joiningFrom: filterJoiningFrom,
      joiningTo: filterJoiningTo,
      performance: filterPerformance,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterBranchId('');
    setFilterAreaId('');
    setFilterRouteId('');
    setFilterAgentStatus('');
    setFilterKycStatus('');
    setFilterJoiningFrom('');
    setFilterJoiningTo('');
    setFilterPerformance('');
    setAppliedFilters({
      branchId: '',
      areaId: '',
      routeId: '',
      agentStatus: '',
      kycStatus: '',
      joiningFrom: '',
      joiningTo: '',
      performance: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyAgentForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'edit' ? 'Edit Agent' : panelMode === 'view' ? 'View Agent' : 'Add Agent';
  const readOnly = panelMode === 'view';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Agent Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Agents, branch assignments, KYC, bank and commission settings
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Agent"
            aria-label="Add Agent"
          >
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
                placeholder="Code, name, mobile..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterAreaId('');
                setFilterRouteId('');
              }}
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
            <label className="form-label small mb-1">Area</label>
            <select
              className="form-select"
              value={filterAreaId}
              onChange={(event) => setFilterAreaId(event.target.value)}
            >
              <option value="">All</option>
              {filterAreas.map((area) => (
                <option key={area.areaId} value={area.areaId}>
                  {area.areaName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Route</label>
            <select
              className="form-select"
              value={filterRouteId}
              onChange={(event) => setFilterRouteId(event.target.value)}
            >
              <option value="">All</option>
              {filterRoutes.map((route) => (
                <option key={route.routeId} value={route.routeId}>
                  {route.routeName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterAgentStatus}
              onChange={(event) => setFilterAgentStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">KYC</label>
            <select
              className="form-select"
              value={filterKycStatus}
              onChange={(event) => setFilterKycStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Pending">Pending</option>
              <option value="Verified">Verified</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Joining From</label>
            <input
              type="date"
              className="form-control"
              value={filterJoiningFrom}
              onChange={(event) => setFilterJoiningFrom(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Joining To</label>
            <input
              type="date"
              className="form-control"
              value={filterJoiningTo}
              onChange={(event) => setFilterJoiningTo(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Collection</label>
            <select
              className="form-select"
              value={filterPerformance}
              onChange={(event) => setFilterPerformance(event.target.value)}
            >
              <option value="">All</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="col-md-2 d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
              Apply
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Agent Code</th>
                <th>Agent Name</th>
                <th>Mobile</th>
                <th>Branch</th>
                <th>Areas</th>
                <th>Routes</th>
                <th>Members</th>
                <th>Chit Groups</th>
                <th>Collection</th>
                <th>Commission</th>
                <th>KYC</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    No agents found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.agentId}>
                    <td>{record.agentCode}</td>
                    <td>{record.agentName}</td>
                    <td>{record.mobileNumber}</td>
                    <td>{record.branchName ?? '-'}</td>
                    <td>{record.assignedAreas}</td>
                    <td>{record.assignedRoutes}</td>
                    <td>{record.totalMembers}</td>
                    <td>{record.activeChitGroups}</td>
                    <td>{money(record.collectionAmount)}</td>
                    <td>{money(record.commission)}</td>
                    <td>{record.kycStatus}</td>
                    <td>{record.agentStatus}</td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => openView(record)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => void openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Deactivate"
                          disabled={record.agentStatus === 'Inactive'}
                          onClick={() => void handleDeactivate(record)}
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
        <div className="d-flex justify-content-between align-items-center p-3 border-top">
          <span className="text-muted small">
            Page {page} of {totalPages} · {total} total
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Prev
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <div
        className={`offcanvas offcanvas-end branch-offcanvas ${panelOpen ? 'show' : ''}`}
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
        tabIndex={-1}
      >
        <div className="offcanvas-header border-bottom">
          <div>
            <h5 className="offcanvas-title mb-0 d-flex align-items-center gap-2">
              <UserRound size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Address, Assignment, KYC, Bank, Commission
            </small>
          </div>
          <button type="button" className="btn-close" onClick={closePanel} aria-label="Close" />
        </div>

        <div className="offcanvas-body">
          <Formik
            initialValues={initialValues}
            enableReinitialize
            validationSchema={schema}
            onSubmit={async (values, helpers) => {
              if (readOnly) return;
              if (panelMode === 'create' && !values.accountNumber.trim()) {
                helpers.setFieldError('accountNumber', 'Account number is required');
                helpers.setSubmitting(false);
                return;
              }
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await agentApi.update(editing.agentId, payload);
                } else {
                  await agentApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
                await loadLookups();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save agent.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const branchAreas = values.branchId
                ? areas.filter((area) => String(area.branchId) === values.branchId)
                : [];
              const branchRoutes = values.branchId
                ? routes.filter((route) => String(route.branchId) === values.branchId)
                : [];
              const branchDepartments = values.branchId
                ? departments.filter((dept) => String(dept.branchId) === values.branchId)
                : [];

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Agent Code</label>
                        <Field
                          name="agentCode"
                          className="form-control"
                          disabled
                          placeholder="Auto generated"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Agent Type <span className="req">*</span>
                        </label>
                        <Field as="select" name="agentType" className="form-select" disabled={readOnly}>
                          <option value="Individual">Individual</option>
                          <option value="Company">Company</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Agent Status <span className="req">*</span>
                        </label>
                        <Field as="select" name="agentStatus" className="form-select" disabled={readOnly}>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="Blocked">Blocked</option>
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Agent Name <span className="req">*</span>
                        </label>
                        <Field name="agentName" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="agentName" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Father / Husband Name</label>
                        <Field name="fatherHusbandName" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Gender</label>
                        <Field as="select" name="gender" className="form-select" disabled={readOnly}>
                          <option value="">Select</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </Field>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Date of Birth</label>
                        <Field type="date" name="dateOfBirth" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Marital Status</label>
                        <Field as="select" name="maritalStatus" className="form-select" disabled={readOnly}>
                          <option value="">Select</option>
                          <option value="Single">Single</option>
                          <option value="Married">Married</option>
                          <option value="Other">Other</option>
                        </Field>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Joining Date <span className="req">*</span>
                        </label>
                        <Field type="date" name="joiningDate" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="joiningDate" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Mobile Number <span className="req">*</span>
                        </label>
                        <Field name="mobileNumber" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="mobileNumber" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Alternate Mobile</label>
                        <Field name="alternateMobile" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Email</label>
                        <Field name="email" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Profile Photo</label>
                        <input
                          type="file"
                          className="form-control"
                          disabled={readOnly}
                          accept="image/*"
                          onChange={(event) => {
                            void setFieldValue('profilePhotoFileName', fileNameFromInput(event));
                          }}
                        />
                        {values.profilePhotoFileName ? (
                          <small className="text-muted">{values.profilePhotoFileName}</small>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">B. Address Details</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Address Line 1 <span className="req">*</span>
                        </label>
                        <Field name="addressLine1" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="addressLine1" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Address Line 2</label>
                        <Field name="addressLine2" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          State <span className="req">*</span>
                        </label>
                        <Field as="select" name="state" className="form-select" disabled={readOnly}>
                          {STATES.map((state) => (
                            <option key={state} value={state}>
                              {state}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          District <span className="req">*</span>
                        </label>
                        <Field as="select" name="district" className="form-select" disabled={readOnly}>
                          <option value="">Select</option>
                          {TN_DISTRICTS.map((district) => (
                            <option key={district} value={district}>
                              {district}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="district" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Taluk</label>
                        <Field name="taluk" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          City / Village <span className="req">*</span>
                        </label>
                        <Field name="city" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="city" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Pincode <span className="req">*</span>
                        </label>
                        <Field name="pincode" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="pincode" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Address Proof</label>
                        <input
                          type="file"
                          className="form-control"
                          disabled={readOnly}
                          onChange={(event) => {
                            void setFieldValue('addressProofFileName', fileNameFromInput(event));
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Branch & Area Assignment</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Branch <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          disabled={readOnly}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            await setFieldValue('branchId', event.target.value);
                            await setFieldValue('areaIds', []);
                            await setFieldValue('routeIds', []);
                            await setFieldValue('departmentId', '');
                          }}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={branch.branchID}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="branchId" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Department</label>
                        <Field as="select" name="departmentId" className="form-select" disabled={readOnly}>
                          <option value="">Select</option>
                          {branchDepartments.map((dept) => (
                            <option key={dept.departmentId} value={dept.departmentId}>
                              {dept.departmentName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Reporting Manager Type</label>
                        <Field
                          as="select"
                          name="reportingManagerType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="Staff">Staff</option>
                          <option value="Agent">Agent</option>
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Reporting Manager</label>
                        <Field
                          as="select"
                          name="reportingManagerId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          {values.reportingManagerType === 'Agent'
                            ? agentsForManager
                                .filter((agent) => !editing || agent.agentId !== editing.agentId)
                                .map((agent) => (
                                  <option key={agent.agentId} value={agent.agentId}>
                                    {agent.agentCode} — {agent.agentName}
                                  </option>
                                ))
                            : managers.map((manager) => (
                                <option key={manager.userID} value={manager.userID}>
                                  {manager.fullName}
                                </option>
                              ))}
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Assigned Areas <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          multiple
                          name="areaIds"
                          className="form-select"
                          disabled={readOnly || !values.branchId}
                          value={values.areaIds}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('areaIds', selected);
                          }}
                        >
                          {branchAreas.map((area) => (
                            <option key={area.areaId} value={area.areaId}>
                              {area.areaCode} — {area.areaName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="areaIds" component="div" className="text-danger small" />
                        <small className="text-muted">Hold Ctrl/Cmd to multi-select</small>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Assigned Routes</label>
                        <Field
                          as="select"
                          multiple
                          name="routeIds"
                          className="form-select"
                          disabled={readOnly || !values.branchId}
                          value={values.routeIds}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('routeIds', selected);
                          }}
                        >
                          {branchRoutes.map((route) => (
                            <option key={route.routeId} value={route.routeId}>
                              {route.routeCode} — {route.routeName}
                            </option>
                          ))}
                        </Field>
                        <small className="text-muted">Branch-filtered routes only</small>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Assignment Start <span className="req">*</span>
                        </label>
                        <Field
                          type="date"
                          name="assignmentStartDate"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Assignment End</label>
                        <Field
                          type="date"
                          name="assignmentEndDate"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-6 d-flex align-items-end">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="collectionResponsibility"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Collection Responsibility</label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. KYC & Documents</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">PAN Number</label>
                        <Field
                          name="panNumber"
                          className="form-control"
                          disabled={readOnly}
                          placeholder={editing?.kyc.panMasked ?? 'Encrypted on save'}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Aadhaar Number</label>
                        <Field
                          name="aadhaarNumber"
                          className="form-control"
                          disabled={readOnly}
                          placeholder={editing?.kyc.aadhaarMasked ?? 'Masked after save'}
                        />
                        <ErrorMessage name="aadhaarNumber" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          KYC Status <span className="req">*</span>
                        </label>
                        <Field as="select" name="kycStatus" className="form-select" disabled={readOnly}>
                          <option value="Pending">Pending</option>
                          <option value="Verified">Verified</option>
                          <option value="Rejected">Rejected</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Voter ID</label>
                        <Field name="voterId" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Driving Licence</label>
                        <Field name="drivingLicence" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Police Verification</label>
                        <Field
                          as="select"
                          name="policeVerification"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          <option value="Pending">Pending</option>
                          <option value="Cleared">Cleared</option>
                          <option value="Rejected">Rejected</option>
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Document Upload</label>
                        <input
                          type="file"
                          className="form-control"
                          disabled={readOnly}
                          multiple
                          onChange={(event) => {
                            const names = Array.from(event.target.files ?? [])
                              .map((file) => file.name)
                              .join(', ');
                            void setFieldValue('documentNames', names);
                          }}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Verification Remarks</label>
                        <Field
                          as="textarea"
                          name="kycRemarks"
                          className="form-control"
                          rows={2}
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">E. Bank Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Holder Name <span className="req">*</span>
                        </label>
                        <Field name="accountHolderName" className="form-control" disabled={readOnly} />
                        <ErrorMessage
                          name="accountHolderName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Bank Name <span className="req">*</span>
                        </label>
                        <Field name="bankName" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="bankName" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Branch Name</label>
                        <Field name="bankBranchName" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Number <span className="req">*</span>
                        </label>
                        <Field
                          name="accountNumber"
                          className="form-control"
                          disabled={readOnly}
                          placeholder={editing?.bank.accountNumberMasked ?? ''}
                        />
                        <ErrorMessage name="accountNumber" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          IFSC Code <span className="req">*</span>
                        </label>
                        <Field name="ifscCode" className="form-control" disabled={readOnly} />
                        <ErrorMessage name="ifscCode" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Type <span className="req">*</span>
                        </label>
                        <Field as="select" name="accountType" className="form-select" disabled={readOnly}>
                          <option value="Savings">Savings</option>
                          <option value="Current">Current</option>
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Cancelled Cheque</label>
                        <input
                          type="file"
                          className="form-control"
                          disabled={readOnly}
                          onChange={(event) => {
                            void setFieldValue('cancelledChequeFileName', fileNameFromInput(event));
                          }}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Bank Verification Status <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="bankVerificationStatus"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Verified">Verified</option>
                          <option value="Rejected">Rejected</option>
                        </Field>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">F. Commission Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Commission Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="commissionType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="Percentage">Percentage</option>
                          <option value="Fixed">Fixed</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Collection Commission % <span className="req">*</span>
                        </label>
                        <Field
                          name="collectionCommissionPercent"
                          className="form-control"
                          disabled={readOnly}
                        />
                        <ErrorMessage
                          name="collectionCommissionPercent"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Commission Effective Date <span className="req">*</span>
                        </label>
                        <Field
                          type="date"
                          name="commissionEffectiveDate"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Enrollment Commission</label>
                        <Field name="enrollmentCommission" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Auction Commission</label>
                        <Field name="auctionCommission" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Calculation Basis <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="commissionCalculationBasis"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="Collected Amount">Collected Amount</option>
                          <option value="Eligible Amount">Eligible Amount</option>
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Minimum Commission</label>
                        <Field name="minimumCommission" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Maximum Commission</label>
                        <Field name="maximumCommission" className="form-control" disabled={readOnly} />
                      </div>
                    </div>
                  </div>

                  {!readOnly ? (
                    <div className="d-flex justify-content-end gap-2 mt-3">
                      <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                        <X size={16} className="me-1" />
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                        <Save size={16} className="me-1" />
                        {isSubmitting ? 'Saving...' : 'Save Agent'}
                      </button>
                    </div>
                  ) : null}
                </Form>
              );
            }}
          </Formik>
        </div>
      </div>
      {panelOpen ? <div className="offcanvas-backdrop fade show" onClick={closePanel} /> : null}
    </div>
  );
}
