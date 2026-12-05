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
import { areaApi, type AreaRecord } from '../../services/areaService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import {
  emptyMemberForm,
  memberApi,
  type MemberDetail,
  type MemberFormValues,
  type MemberListRecord,
} from '../../services/memberService';
import { routeApi, type RouteRecord } from '../../services/routeService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const memberSchema = Yup.object({
  memberCode: Yup.string().trim().required('Member code is required').max(30),
  memberName: Yup.string().trim().required('Member name is required').max(150),
  mobileNumber: Yup.string().trim().required('Mobile number is required').max(15),
  branchId: Yup.string().required('Branch is required'),
  email: Yup.string().email('Enter a valid email').nullable(),
  aadhaarNumber: Yup.string()
    .trim()
    .matches(/^(\d{12})?$/, 'Aadhaar must be 12 digits')
    .nullable(),
  status: Yup.string().required('Status is required'),
});

type PanelMode = 'create' | 'edit' | 'view';

const toFormValues = (detail: MemberDetail): MemberFormValues => {
  const current =
    detail.addresses.find((item) => item.addressType === 'Current') ?? detail.addresses[0];
  const bank = detail.bankAccounts[0];
  const nominee = detail.nominees[0];
  return {
    ...emptyMemberForm(),
    memberCode: detail.memberCode ?? '',
    memberType: detail.memberType ?? 'Individual',
    memberName: detail.memberName ?? '',
    fatherHusbandName: detail.fatherHusbandName ?? '',
    gender: detail.gender ?? '',
    dateOfBirth: detail.dateOfBirth ?? '',
    maritalStatus: detail.maritalStatus ?? '',
    occupation: detail.occupation ?? '',
    mobileNumber: detail.mobileNumber ?? '',
    alternateMobile: detail.alternateMobile ?? '',
    email: detail.email ?? '',
    branchId: detail.branchId ? String(detail.branchId) : '',
    areaId: detail.areaId ? String(detail.areaId) : '',
    agentId: detail.agentId ? String(detail.agentId) : '',
    routeId: detail.routeId ? String(detail.routeId) : '',
    registrationDate: detail.registrationDate ?? '',
    status: detail.status ?? 'Active',
    remarks: detail.remarks ?? '',
    currentAddressLine1: current?.addressLine1 ?? '',
    currentAddressLine2: current?.addressLine2 ?? '',
    currentCity: current?.city ?? '',
    currentDistrict: current?.district ?? '',
    currentState: current?.state ?? '',
    currentPincode: current?.pincode ?? '',
    panNumber: '',
    aadhaarNumber: '',
    kycStatus: detail.kyc?.verificationStatus ?? 'Pending',
    accountHolderName: bank?.accountHolderName ?? '',
    bankName: bank?.bankName ?? '',
    bankBranchName: bank?.branchName ?? '',
    ifsc: bank?.ifsc ?? '',
    accountNumber: '',
    accountType: bank?.accountType ?? 'Savings',
    nomineeName: nominee?.nomineeName ?? '',
    nomineeRelationship: nominee?.relationship ?? '',
    nomineeMobile: nominee?.mobile ?? '',
  };
};

const buildPayload = (values: MemberFormValues) => ({
  memberCode: values.memberCode.trim(),
  memberType: values.memberType.trim() || 'Individual',
  memberName: values.memberName.trim(),
  fatherHusbandName: values.fatherHusbandName.trim() || null,
  gender: values.gender.trim() || null,
  dateOfBirth: values.dateOfBirth || null,
  maritalStatus: values.maritalStatus.trim() || null,
  occupation: values.occupation.trim() || null,
  mobileNumber: values.mobileNumber.trim(),
  alternateMobile: values.alternateMobile.trim() || null,
  email: values.email.trim() || null,
  branchId: Number(values.branchId),
  areaId: values.areaId ? Number(values.areaId) : null,
  agentId: values.agentId ? Number(values.agentId) : null,
  routeId: values.routeId ? Number(values.routeId) : null,
  registrationDate: values.registrationDate || null,
  status: values.status,
  remarks: values.remarks.trim() || null,
  currentAddress: {
    addressLine1: values.currentAddressLine1.trim() || null,
    addressLine2: values.currentAddressLine2.trim() || null,
    city: values.currentCity.trim() || null,
    district: values.currentDistrict.trim() || null,
    state: values.currentState.trim() || null,
    pincode: values.currentPincode.trim() || null,
    country: 'India',
  },
  kyc: {
    panNumber: values.panNumber.trim() || null,
    aadhaarNumber: values.aadhaarNumber.trim() || null,
    verificationStatus: values.kycStatus || 'Pending',
  },
  bankAccount: {
    accountHolderName: values.accountHolderName.trim() || null,
    bankName: values.bankName.trim() || null,
    branchName: values.bankBranchName.trim() || null,
    ifsc: values.ifsc.trim() || null,
    accountNumber: values.accountNumber.trim() || null,
    accountType: values.accountType.trim() || null,
  },
  nominee: {
    nomineeName: values.nomineeName.trim() || null,
    relationship: values.nomineeRelationship.trim() || null,
    mobile: values.nomineeMobile.trim() || null,
  },
});

export default function MemberPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<MemberListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [areas, setAreas] = useState<AreaRecord[]>([]);
  const [agents, setAgents] = useState<BranchManager[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterAreaId, setFilterAreaId] = useState('');
  const [filterAgentId, setFilterAgentId] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [filterKycStatus, setFilterKycStatus] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    branchId: '',
    areaId: '',
    agentId: '',
    dateFrom: '',
    dateTo: '',
    kycStatus: '',
    status: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<MemberDetail | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await memberApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        areaId: appliedFilters.areaId ? Number(appliedFilters.areaId) : undefined,
        agentId: appliedFilters.agentId ? Number(appliedFilters.agentId) : undefined,
        registrationDateFrom: appliedFilters.dateFrom || undefined,
        registrationDateTo: appliedFilters.dateTo || undefined,
        kycStatus: appliedFilters.kycStatus || undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load members.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async (branchId?: number) => {
    try {
      const [branchResult, agentResult, areaResult, routeResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        branchApi.managers(),
        areaApi.list({ page: 1, pageSize: 100, status: 'Active' }),
        routeApi.list({ page: 1, pageSize: 100, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAgents(agentResult.data);
      setAreas(
        branchId
          ? areaResult.data.filter((area) => area.branchId === branchId)
          : areaResult.data
      );
      setRoutes(
        branchId
          ? routeResult.data.filter((route) => route.branchId === branchId)
          : routeResult.data
      );
    } catch {
      setBranches([]);
      setAgents([]);
      setAreas([]);
      setRoutes([]);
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

  const filteredAreasForFilter = useMemo(
    () =>
      filterBranchId
        ? areas.filter((area) => String(area.branchId) === filterBranchId)
        : areas,
    [areas, filterBranchId]
  );

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: MemberListRecord) => {
    try {
      const detail = await memberApi.get(record.memberId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
      void loadLookups(detail.branchId);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load member.';
      setError(message);
    }
  };

  const openView = async (record: MemberListRecord) => {
    try {
      const detail = await memberApi.get(record.memberId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
      void loadLookups(detail.branchId);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load member.';
      setError(message);
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: MemberListRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate member "${record.memberName}"?`)) return;
    try {
      await memberApi.deactivate(record.memberId);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to deactivate member.';
      setError(message);
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      branchId: filterBranchId,
      areaId: filterAreaId,
      agentId: filterAgentId,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo,
      kycStatus: filterKycStatus,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterBranchId('');
    setFilterAreaId('');
    setFilterAgentId('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setFilterKycStatus('');
    setFilterStatus('');
    setAppliedFilters({
      branchId: '',
      areaId: '',
      agentId: '',
      dateFrom: '',
      dateTo: '',
      kycStatus: '',
      status: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toFormValues(editing) : emptyMemberForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Member' : panelMode === 'edit' ? 'Edit Member' : 'Add Member';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Member Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage members, KYC status, and branch assignments
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Member"
            aria-label="Add Member"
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
              {filteredAreasForFilter.map((area) => (
                <option key={area.areaId} value={area.areaId}>
                  {area.areaName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Agent</label>
            <select
              className="form-select"
              value={filterAgentId}
              onChange={(event) => setFilterAgentId(event.target.value)}
            >
              <option value="">All</option>
              {agents.map((agent) => (
                <option key={agent.userID} value={agent.userID}>
                  {agent.fullName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">From</label>
            <input
              type="date"
              className="form-control"
              value={filterDateFrom}
              onChange={(event) => setFilterDateFrom(event.target.value)}
            />
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">To</label>
            <input
              type="date"
              className="form-control"
              value={filterDateTo}
              onChange={(event) => setFilterDateTo(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">KYC Status</label>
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
            <label className="form-label small mb-1">Member Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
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
                <th>Member Code</th>
                <th>Member Name</th>
                <th>Mobile Number</th>
                <th>Branch</th>
                <th>Area</th>
                <th>Agent</th>
                <th>Registration Date</th>
                <th>KYC Status</th>
                <th>Chit Groups</th>
                <th>Member Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    Loading members...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No members found. Click Add Member to create one.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.memberId}>
                    <td className="fw-semibold">{record.memberCode}</td>
                    <td>{record.memberName}</td>
                    <td>{record.mobileNumber}</td>
                    <td>{record.branchName || '-'}</td>
                    <td>{record.areaName || '-'}</td>
                    <td>{record.agentName || '-'}</td>
                    <td>{record.registrationDate || '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.kycStatus === 'Verified'
                            ? 'text-bg-success'
                            : record.kycStatus === 'Rejected'
                              ? 'text-bg-danger'
                              : 'text-bg-warning'
                        }`}
                      >
                        {record.kycStatus}
                      </span>
                    </td>
                    <td>{record.chitGroups}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.status === 'Active' ? 'text-bg-success' : 'text-bg-secondary'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => {
                            void openView(record);
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => {
                            void openEdit(record);
                          }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Deactivate"
                          disabled={record.status === 'Inactive'}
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
          Showing {records.length} of {total} members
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
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <UserRound size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0">{panelTitle}</h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {panelMode === 'view'
                  ? 'Review member profile and masked KYC details'
                  : 'Enter member, address, KYC, and bank details'}
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-light" onClick={closePanel}>
            <X size={16} />
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={memberSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = buildPayload(values);
              if (editing) {
                await memberApi.update(editing.memberId, payload);
              } else {
                await memberApi.create(payload);
              }
              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save member.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ setFieldValue, isSubmitting, status }) => (
            <Form className="branch-offcanvas-form">
              <div className="offcanvas-body">
                {status && <div className="alert alert-danger py-2">{status}</div>}
                {panelMode === 'view' && editing?.kyc && (
                  <div className="alert alert-info py-2">
                    KYC: {editing.kyc.verificationStatus} · PAN {editing.kyc.panMasked || '-'} ·
                    Aadhaar {editing.kyc.aadhaarMasked || '-'}
                  </div>
                )}

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Basic Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Member Code <span className="req">*</span>
                      </label>
                      <Field name="memberCode" className="form-control" disabled={readOnly} />
                      <div className="text-danger small">
                        <ErrorMessage name="memberCode" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Member Name <span className="req">*</span>
                      </label>
                      <Field name="memberName" className="form-control" disabled={readOnly} />
                      <div className="text-danger small">
                        <ErrorMessage name="memberName" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Member Type</label>
                      <Field as="select" name="memberType" className="form-select" disabled={readOnly}>
                        <option value="Individual">Individual</option>
                        <option value="Joint">Joint</option>
                        <option value="Institution">Institution</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Mobile Number <span className="req">*</span>
                      </label>
                      <Field name="mobileNumber" className="form-control" disabled={readOnly} />
                      <div className="text-danger small">
                        <ErrorMessage name="mobileNumber" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Alternate Mobile</label>
                      <Field name="alternateMobile" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Email</label>
                      <Field name="email" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Branch <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select"
                        disabled={readOnly}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const next = event.target.value;
                          void setFieldValue('branchId', next);
                          void setFieldValue('areaId', '');
                          void setFieldValue('routeId', '');
                          void loadLookups(next ? Number(next) : undefined);
                        }}
                      >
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
                      <label className="form-label branch-form-label">Area</label>
                      <Field as="select" name="areaId" className="form-select" disabled={readOnly}>
                        <option value="">Select area</option>
                        {areas.map((area) => (
                          <option key={area.areaId} value={area.areaId}>
                            {area.areaName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Agent</label>
                      <Field as="select" name="agentId" className="form-select" disabled={readOnly}>
                        <option value="">Select agent</option>
                        {agents.map((agent) => (
                          <option key={agent.userID} value={agent.userID}>
                            {agent.fullName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Route</label>
                      <Field as="select" name="routeId" className="form-select" disabled={readOnly}>
                        <option value="">Select route</option>
                        {routes.map((route) => (
                          <option key={route.routeId} value={route.routeId}>
                            {route.routeName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Registration Date</label>
                      <Field
                        type="date"
                        name="registrationDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Status</label>
                      <Field as="select" name="status" className="form-select" disabled={readOnly}>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Current Address</h6>
                  <div className="row g-3">
                    <div className="col-12">
                      <Field
                        name="currentAddressLine1"
                        className="form-control"
                        placeholder="Address line 1"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-12">
                      <Field
                        name="currentAddressLine2"
                        className="form-control"
                        placeholder="Address line 2"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field name="currentCity" className="form-control" placeholder="City" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="currentDistrict"
                        className="form-control"
                        placeholder="District"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="currentState"
                        className="form-control"
                        placeholder="State"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="currentPincode"
                        className="form-control"
                        placeholder="Pincode"
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">KYC (Encrypted)</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">PAN</label>
                      <Field
                        name="panNumber"
                        className="form-control"
                        placeholder={editing?.kyc?.panMasked || 'Enter PAN'}
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Aadhaar</label>
                      <Field
                        name="aadhaarNumber"
                        className="form-control"
                        placeholder={editing?.kyc?.aadhaarMasked || '12-digit Aadhaar'}
                        disabled={readOnly}
                      />
                      <div className="text-danger small">
                        <ErrorMessage name="aadhaarNumber" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">KYC Status</label>
                      <Field as="select" name="kycStatus" className="form-select" disabled={readOnly}>
                        <option value="Pending">Pending</option>
                        <option value="Verified">Verified</option>
                        <option value="Rejected">Rejected</option>
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Bank Account (Encrypted)</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <Field
                        name="accountHolderName"
                        className="form-control"
                        placeholder="Account holder"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <Field
                        name="bankName"
                        className="form-control"
                        placeholder="Bank name"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="ifsc"
                        className="form-control"
                        placeholder="IFSC"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="accountNumber"
                        className="form-control"
                        placeholder={
                          editing?.bankAccounts?.[0]?.accountNumberMasked || 'Account number'
                        }
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field as="select" name="accountType" className="form-select" disabled={readOnly}>
                        <option value="Savings">Savings</option>
                        <option value="Current">Current</option>
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section mb-0">
                  <h6 className="branch-form-section-title">Nominee</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <Field
                        name="nomineeName"
                        className="form-control"
                        placeholder="Nominee name"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="nomineeRelationship"
                        className="form-control"
                        placeholder="Relationship"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <Field
                        name="nomineeMobile"
                        className="form-control"
                        placeholder="Mobile"
                        disabled={readOnly}
                      />
                    </div>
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
                    {isSubmitting ? 'Saving...' : editing ? 'Update Member' : 'Create Member'}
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
          )}
        </Formik>
      </div>
    </div>
  );
}
