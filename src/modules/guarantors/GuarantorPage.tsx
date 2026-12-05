import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Link2,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  emptyGuarantorForm,
  emptyMappingForm,
  GUARANTOR_RELATIONSHIPS,
  guarantorApi,
  type GuarantorDetail,
  type GuarantorFormValues,
  type GuarantorListRecord,
  type GuarantorMappingForm,
} from '../../services/guarantorService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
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
  guarantorName: Yup.string().trim().required('Guarantor name is required'),
  guarantorType: Yup.string().required('Guarantor type is required'),
  mobileNumber: Yup.string().trim().required('Mobile number is required').max(15),
  email: Yup.string().email('Enter a valid email').nullable(),
  addressLine1: Yup.string().trim().required('Address line 1 is required'),
  state: Yup.string().required('State is required'),
  district: Yup.string().required('District is required'),
  city: Yup.string().trim().required('City / Village is required'),
  pincode: Yup.string().trim().required('Pincode is required'),
  aadhaarNumber: Yup.string()
    .trim()
    .matches(/^(\d{12})?$/, 'Aadhaar must be 12 digits')
    .nullable(),
  kycStatus: Yup.string().required('KYC status is required'),
  verificationStatus: Yup.string().required('Verification status is required'),
  guarantorStatus: Yup.string().required('Guarantor status is required'),
});

const mappingSchema = Yup.object({
  memberId: Yup.string().required('Member is required'),
  chitGroupId: Yup.string().required('Chit group is required'),
  ticketId: Yup.string().required('Ticket is required'),
  relationship: Yup.string().required('Relationship is required'),
  guaranteeAmount: Yup.number().typeError('Enter amount').required('Required').min(1),
  guaranteeDate: Yup.string().required('Guarantee date is required'),
  mappingStatus: Yup.string().required('Mapping status is required'),
});

type PanelMode = 'create' | 'edit' | 'view';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

const toForm = (detail: GuarantorDetail): GuarantorFormValues => ({
  ...emptyGuarantorForm(),
  guarantorCode: detail.guarantorCode,
  guarantorType: detail.guarantorType || 'Individual',
  guarantorName: detail.guarantorName,
  fatherHusbandName: detail.fatherHusbandName ?? '',
  gender: detail.gender ?? '',
  dateOfBirth: detail.dateOfBirth ?? '',
  maritalStatus: detail.maritalStatus ?? '',
  occupation: detail.occupation ?? '',
  mobileNumber: detail.mobileNumber,
  alternateMobile: detail.alternateMobile ?? '',
  email: detail.email ?? '',
  photoFileName: detail.photoFileName ?? '',
  branchId: detail.branchId ? String(detail.branchId) : '',
  addressLine1: detail.address.addressLine1 ?? '',
  addressLine2: detail.address.addressLine2 ?? '',
  state: detail.address.state || 'Tamil Nadu',
  district: detail.address.district ?? '',
  taluk: detail.address.taluk ?? '',
  city: detail.address.city ?? '',
  pincode: detail.address.pincode ?? '',
  addressProofType: detail.address.addressProofType ?? '',
  addressProofFileName: detail.address.addressProofFileName ?? '',
  panNumber: '',
  aadhaarNumber: '',
  voterId: detail.kyc.voterId ?? '',
  drivingLicence: detail.kyc.drivingLicence ?? '',
  passportNumber: detail.kyc.passportNumber ?? '',
  kycStatus: detail.kyc.kycStatus ?? 'Pending',
  kycRemarks: detail.kyc.verificationRemarks ?? '',
  kycDocumentName: detail.documents.find((d) => d.documentType === 'KYC')?.fileName ?? '',
  employmentType: detail.employment.employmentType ?? '',
  companyName: detail.employment.companyName ?? '',
  designation: detail.employment.designation ?? '',
  monthlyIncome:
    detail.employment.monthlyIncome === null ? '' : String(detail.employment.monthlyIncome),
  annualIncome:
    detail.employment.annualIncome === null ? '' : String(detail.employment.annualIncome),
  incomeProofType: detail.employment.incomeProofType ?? '',
  incomeProofFileName: detail.employment.incomeProofFileName ?? '',
  existingLoanDetails: detail.employment.existingLoanDetails ?? '',
  verificationStatus: detail.verificationStatus ?? 'Pending',
  verifiedBy: detail.verifiedBy ? String(detail.verifiedBy) : '',
  verificationDate: detail.verificationDate ?? '',
  verificationRemarks: detail.verificationRemarks ?? '',
  guarantorStatus: detail.guarantorStatus ?? 'Active',
});

const buildPayload = (values: GuarantorFormValues) => {
  const documents: Array<{ documentType: string; fileName: string }> = [];
  if (values.photoFileName.trim()) {
    documents.push({ documentType: 'Photo', fileName: values.photoFileName.trim() });
  }
  if (values.addressProofFileName.trim()) {
    documents.push({
      documentType: 'Address Proof',
      fileName: values.addressProofFileName.trim(),
    });
  }
  if (values.kycDocumentName.trim()) {
    documents.push({ documentType: 'KYC', fileName: values.kycDocumentName.trim() });
  }
  if (values.incomeProofFileName.trim()) {
    documents.push({
      documentType: 'Income Proof',
      fileName: values.incomeProofFileName.trim(),
    });
  }

  return {
    guarantorType: values.guarantorType,
    guarantorName: values.guarantorName.trim(),
    fatherHusbandName: values.fatherHusbandName.trim() || null,
    gender: values.gender || null,
    dateOfBirth: values.dateOfBirth || null,
    maritalStatus: values.maritalStatus || null,
    occupation: values.occupation.trim() || null,
    mobileNumber: values.mobileNumber.trim(),
    alternateMobile: values.alternateMobile.trim() || null,
    email: values.email.trim() || null,
    photoFileName: values.photoFileName.trim() || null,
    branchId: values.branchId ? Number(values.branchId) : null,
    guarantorStatus: values.guarantorStatus,
    verificationStatus: values.verificationStatus,
    verifiedBy: values.verifiedBy ? Number(values.verifiedBy) : null,
    verificationDate: values.verificationDate || null,
    verificationRemarks: values.verificationRemarks.trim() || null,
    address: {
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2.trim() || null,
      state: values.state,
      district: values.district,
      taluk: values.taluk.trim() || null,
      city: values.city.trim(),
      pincode: values.pincode.trim(),
      addressProofType: values.addressProofType || null,
      addressProofFileName: values.addressProofFileName.trim() || null,
    },
    kyc: {
      panNumber: values.panNumber.trim() || null,
      aadhaarNumber: values.aadhaarNumber.trim() || null,
      voterId: values.voterId.trim() || null,
      drivingLicence: values.drivingLicence.trim() || null,
      passportNumber: values.passportNumber.trim() || null,
      kycStatus: values.kycStatus,
      verificationRemarks: values.kycRemarks.trim() || null,
    },
    employment: {
      employmentType: values.employmentType || null,
      companyName: values.companyName.trim() || null,
      designation: values.designation.trim() || null,
      monthlyIncome: values.monthlyIncome ? Number(values.monthlyIncome) : null,
      annualIncome: values.annualIncome ? Number(values.annualIncome) : null,
      incomeProofType: values.incomeProofType || null,
      incomeProofFileName: values.incomeProofFileName.trim() || null,
      existingLoanDetails: values.existingLoanDetails.trim() || null,
    },
    documents,
  };
};

const fileNameFromInput = (event: ChangeEvent<HTMLInputElement>) =>
  event.target.files?.[0]?.name ?? '';

export default function GuarantorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<GuarantorListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterKycStatus, setFilterKycStatus] = useState('');
  const [filterVerificationStatus, setFilterVerificationStatus] = useState('');
  const [filterGuarantorStatus, setFilterGuarantorStatus] = useState('');
  const [filterRelationship, setFilterRelationship] = useState('');
  const [filterGuaranteeStatus, setFilterGuaranteeStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    branchId: '',
    kycStatus: '',
    verificationStatus: '',
    guarantorStatus: '',
    relationship: '',
    guaranteeStatus: '',
  });
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [users, setUsers] = useState<BranchManager[]>([]);
  const [members, setMembers] = useState<MemberListRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<Array<{ ticketId: number; ticketNumber: string }>>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<GuarantorDetail | null>(null);
  const [mappingError, setMappingError] = useState('');
  const pageSize = 20;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await guarantorApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        kycStatus: appliedFilters.kycStatus || undefined,
        verificationStatus: appliedFilters.verificationStatus || undefined,
        guarantorStatus: appliedFilters.guarantorStatus || undefined,
        relationship: appliedFilters.relationship || undefined,
        guaranteeStatus: appliedFilters.guaranteeStatus || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
        'Unable to load guarantors.';
      setError(message);
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, userResult, memberResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        branchApi.managers(),
        memberApi.list({ page: 1, pageSize: 100, status: 'Active' }),
        chitGroupApi.list({ page: 1, pageSize: 100 }),
      ]);
      setBranches(branchResult.data);
      setUsers(userResult.data);
      setMembers(memberResult.data);
      setGroups(groupResult.data);
    } catch {
      setBranches([]);
      setUsers([]);
      setMembers([]);
      setGroups([]);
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

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
    setMappingError('');
  };

  const openEdit = async (record: GuarantorListRecord) => {
    try {
      const detail = await guarantorApi.get(record.guarantorId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
      setMappingError('');
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load guarantor.'
      );
    }
  };

  const openView = async (record: GuarantorListRecord) => {
    try {
      const detail = await guarantorApi.get(record.guarantorId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
      setMappingError('');
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load guarantor.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
    setTickets([]);
    setMappingError('');
  };

  const refreshDetail = async (guarantorId: number) => {
    const detail = await guarantorApi.get(guarantorId);
    setEditing(detail);
    await loadRecords();
  };

  const handleDeactivate = async (record: GuarantorListRecord) => {
    if (record.guarantorStatus === 'Inactive') return;
    if (!window.confirm(`Deactivate guarantor "${record.guarantorName}"?`)) return;
    try {
      await guarantorApi.deactivate(record.guarantorId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate guarantor.'
      );
    }
  };

  const loadTickets = async (memberId: string, groupId: string) => {
    if (!memberId || !groupId) {
      setTickets([]);
      return;
    }
    try {
      const rows = await guarantorApi.tickets(Number(memberId), Number(groupId));
      setTickets(rows);
    } catch {
      setTickets([]);
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      branchId: filterBranchId,
      kycStatus: filterKycStatus,
      verificationStatus: filterVerificationStatus,
      guarantorStatus: filterGuarantorStatus,
      relationship: filterRelationship,
      guaranteeStatus: filterGuaranteeStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterBranchId('');
    setFilterKycStatus('');
    setFilterVerificationStatus('');
    setFilterGuarantorStatus('');
    setFilterRelationship('');
    setFilterGuaranteeStatus('');
    setAppliedFilters({
      branchId: '',
      kycStatus: '',
      verificationStatus: '',
      guarantorStatus: '',
      relationship: '',
      guaranteeStatus: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyGuarantorForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Guarantor'
      : panelMode === 'edit'
        ? 'Edit Guarantor'
        : 'Add Guarantor';
  const readOnly = panelMode === 'view';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Guarantor Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Guarantor profiles, KYC, verification, and member mappings
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Guarantor"
            aria-label="Add Guarantor"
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
            <label className="form-label small mb-1">Verification</label>
            <select
              className="form-select"
              value={filterVerificationStatus}
              onChange={(event) => setFilterVerificationStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Pending">Pending</option>
              <option value="Verified">Verified</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterGuarantorStatus}
              onChange={(event) => setFilterGuarantorStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Relationship</label>
            <select
              className="form-select"
              value={filterRelationship}
              onChange={(event) => setFilterRelationship(event.target.value)}
            >
              <option value="">All</option>
              {GUARANTOR_RELATIONSHIPS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Guarantee Status</label>
            <select
              className="form-select"
              value={filterGuaranteeStatus}
              onChange={(event) => setFilterGuaranteeStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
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
                <th>Guarantor Code</th>
                <th>Guarantor Name</th>
                <th>Mobile</th>
                <th>Branch</th>
                <th>PAN</th>
                <th>KYC</th>
                <th>Linked Members</th>
                <th>Active Guarantees</th>
                <th>Total Guarantee</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No guarantors found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.guarantorId}>
                    <td>{record.guarantorCode}</td>
                    <td>{record.guarantorName}</td>
                    <td>{record.mobileNumber}</td>
                    <td>{record.branchName ?? '-'}</td>
                    <td>{record.panMasked ?? '-'}</td>
                    <td>{record.kycStatus}</td>
                    <td>{record.linkedMembers}</td>
                    <td>{record.activeGuarantees}</td>
                    <td>{money(record.totalGuaranteeAmount)}</td>
                    <td>{record.guarantorStatus}</td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => void openView(record)}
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
                          disabled={record.guarantorStatus === 'Inactive'}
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
              <ShieldCheck size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Address, KYC, Employment, Verification, Mapping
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
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await guarantorApi.update(editing.guarantorId, payload);
                  await refreshDetail(editing.guarantorId);
                  setPanelMode('edit');
                } else {
                  const created = await guarantorApi.create(payload);
                  await refreshDetail(created.guarantorId);
                  setPanelMode('edit');
                }
                helpers.setSubmitting(false);
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save guarantor.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => (
              <Form className="branch-form">
                {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">A. Basic Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Guarantor Code</label>
                      <Field
                        name="guarantorCode"
                        className="form-control"
                        disabled
                        placeholder="Auto generated"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Guarantor Type <span className="req">*</span>
                      </label>
                      <Field as="select" name="guarantorType" className="form-select" disabled={readOnly}>
                        <option value="Individual">Individual</option>
                        <option value="Company">Company</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Branch</label>
                      <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
                        <option value="">Select</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={branch.branchID}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Guarantor Name <span className="req">*</span>
                      </label>
                      <Field name="guarantorName" className="form-control" disabled={readOnly} />
                      <ErrorMessage name="guarantorName" component="div" className="text-danger small" />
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
                      <label className="form-label branch-form-label">Occupation</label>
                      <Field name="occupation" className="form-control" disabled={readOnly} />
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
                      <ErrorMessage name="email" component="div" className="text-danger small" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Photo</label>
                      <input
                        type="file"
                        className="form-control"
                        disabled={readOnly}
                        accept="image/*"
                        onChange={(event) => {
                          void setFieldValue('photoFileName', fileNameFromInput(event));
                        }}
                      />
                      {values.photoFileName ? (
                        <small className="text-muted">{values.photoFileName}</small>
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
                      <label className="form-label branch-form-label">Address Proof Type</label>
                      <Field as="select" name="addressProofType" className="form-select" disabled={readOnly}>
                        <option value="">Select</option>
                        <option value="Aadhaar">Aadhaar</option>
                        <option value="Voter ID">Voter ID</option>
                        <option value="Driving Licence">Driving Licence</option>
                        <option value="Passport">Passport</option>
                        <option value="Utility Bill">Utility Bill</option>
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Address Proof Document</label>
                      <input
                        type="file"
                        className="form-control"
                        disabled={readOnly}
                        onChange={(event) => {
                          void setFieldValue('addressProofFileName', fileNameFromInput(event));
                        }}
                      />
                      {values.addressProofFileName ? (
                        <small className="text-muted">{values.addressProofFileName}</small>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">C. KYC & Identity Details</h6>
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
                      <label className="form-label branch-form-label">Passport Number</label>
                      <Field name="passportNumber" className="form-control" disabled={readOnly} />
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
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">KYC Documents</label>
                      <input
                        type="file"
                        className="form-control"
                        disabled={readOnly}
                        multiple
                        onChange={(event) => {
                          const names = Array.from(event.target.files ?? [])
                            .map((file) => file.name)
                            .join(', ');
                          void setFieldValue('kycDocumentName', names);
                        }}
                      />
                      {values.kycDocumentName ? (
                        <small className="text-muted">{values.kycDocumentName}</small>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">D. Employment & Financial Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Employment Type</label>
                      <Field as="select" name="employmentType" className="form-select" disabled={readOnly}>
                        <option value="">Select</option>
                        <option value="Salaried">Salaried</option>
                        <option value="Self Employed">Self Employed</option>
                        <option value="Business">Business</option>
                        <option value="Retired">Retired</option>
                        <option value="Other">Other</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Company / Business Name</label>
                      <Field name="companyName" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Designation</label>
                      <Field name="designation" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Monthly Income</label>
                      <Field name="monthlyIncome" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Annual Income</label>
                      <Field name="annualIncome" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Income Proof Type</label>
                      <Field as="select" name="incomeProofType" className="form-select" disabled={readOnly}>
                        <option value="">Select</option>
                        <option value="Salary Slip">Salary Slip</option>
                        <option value="ITR">ITR</option>
                        <option value="Bank Statement">Bank Statement</option>
                        <option value="Other">Other</option>
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Income Proof Document</label>
                      <input
                        type="file"
                        className="form-control"
                        disabled={readOnly}
                        onChange={(event) => {
                          void setFieldValue('incomeProofFileName', fileNameFromInput(event));
                        }}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Existing Loan Details</label>
                      <Field
                        as="textarea"
                        name="existingLoanDetails"
                        className="form-control"
                        rows={2}
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                </div>

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">E. Guarantor Verification</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Verification Status <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="verificationStatus"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Verified">Verified</option>
                        <option value="Rejected">Rejected</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Verified By</label>
                      <Field as="select" name="verifiedBy" className="form-select" disabled={readOnly}>
                        <option value="">Select</option>
                        {users.map((user) => (
                          <option key={user.userID} value={user.userID}>
                            {user.fullName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Verification Date</label>
                      <Field
                        type="date"
                        name="verificationDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label branch-form-label">Verification Remarks</label>
                      <Field
                        as="textarea"
                        name="verificationRemarks"
                        className="form-control"
                        rows={2}
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Guarantor Status <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="guarantorStatus"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Blocked">Blocked</option>
                      </Field>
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
                      {isSubmitting ? 'Saving...' : 'Save Guarantor'}
                    </button>
                  </div>
                ) : (
                  <div className="d-flex justify-content-end mt-3">
                    <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                      Close
                    </button>
                  </div>
                )}
              </Form>
            )}
          </Formik>

          {editing ? (
            <div className="branch-form-section mt-4">
              <h6 className="branch-form-section-title d-flex align-items-center gap-2">
                <Link2 size={16} />
                Member & Chit Group Mapping
              </h6>
              {mappingError ? <div className="alert alert-danger py-2">{mappingError}</div> : null}

              {panelMode !== 'view' ? (
                <Formik
                  initialValues={emptyMappingForm()}
                  validationSchema={mappingSchema}
                  onSubmit={async (values: GuarantorMappingForm, helpers) => {
                    setMappingError('');
                    try {
                      const ticket = tickets.find((item) => String(item.ticketId) === values.ticketId);
                      await guarantorApi.createMapping(editing.guarantorId, {
                        memberId: Number(values.memberId),
                        chitGroupId: Number(values.chitGroupId),
                        ticketId: Number(values.ticketId),
                        ticketNumber: ticket?.ticketNumber ?? values.ticketNumber,
                        relationship: values.relationship,
                        guaranteeAmount: Number(values.guaranteeAmount),
                        guaranteeDate: values.guaranteeDate,
                        mappingStatus: values.mappingStatus,
                        remarks: values.remarks.trim() || null,
                      });
                      helpers.resetForm({ values: emptyMappingForm() });
                      setTickets([]);
                      await refreshDetail(editing.guarantorId);
                    } catch (err: unknown) {
                      setMappingError(
                        ((err as { response?: { data?: { message?: string } } })?.response?.data
                          ?.message) ?? 'Unable to save mapping.'
                      );
                    } finally {
                      helpers.setSubmitting(false);
                    }
                  }}
                >
                  {({ values, setFieldValue, isSubmitting }) => (
                    <Form className="mb-3">
                      <div className="row g-2 align-items-end">
                        <div className="col-md-4">
                          <label className="form-label small mb-1">Member *</label>
                          <Field
                            as="select"
                            name="memberId"
                            className="form-select"
                            onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                              await setFieldValue('memberId', event.target.value);
                              await setFieldValue('ticketId', '');
                              await loadTickets(event.target.value, values.chitGroupId);
                            }}
                          >
                            <option value="">Select</option>
                            {members.map((member) => (
                              <option key={member.memberId} value={member.memberId}>
                                {member.memberCode} — {member.memberName}
                              </option>
                            ))}
                          </Field>
                          <ErrorMessage name="memberId" component="div" className="text-danger small" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label small mb-1">Chit Group *</label>
                          <Field
                            as="select"
                            name="chitGroupId"
                            className="form-select"
                            onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                              await setFieldValue('chitGroupId', event.target.value);
                              await setFieldValue('ticketId', '');
                              await loadTickets(values.memberId, event.target.value);
                            }}
                          >
                            <option value="">Select</option>
                            {groups.map((group) => (
                              <option key={group.groupId} value={group.groupId}>
                                {group.groupCode} — {group.groupName}
                              </option>
                            ))}
                          </Field>
                          <ErrorMessage name="chitGroupId" component="div" className="text-danger small" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label small mb-1">Ticket Number *</label>
                          <Field as="select" name="ticketId" className="form-select">
                            <option value="">Select</option>
                            {tickets.map((ticket) => (
                              <option key={ticket.ticketId} value={ticket.ticketId}>
                                {ticket.ticketNumber}
                              </option>
                            ))}
                          </Field>
                          <ErrorMessage name="ticketId" component="div" className="text-danger small" />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label small mb-1">Relationship *</label>
                          <Field as="select" name="relationship" className="form-select">
                            <option value="">Select</option>
                            {GUARANTOR_RELATIONSHIPS.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
                          <ErrorMessage
                            name="relationship"
                            component="div"
                            className="text-danger small"
                          />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label small mb-1">Guarantee Amount *</label>
                          <Field name="guaranteeAmount" className="form-control" />
                          <ErrorMessage
                            name="guaranteeAmount"
                            component="div"
                            className="text-danger small"
                          />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label small mb-1">Guarantee Date *</label>
                          <Field type="date" name="guaranteeDate" className="form-control" />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label small mb-1">Mapping Status *</label>
                          <Field as="select" name="mappingStatus" className="form-select">
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                          </Field>
                        </div>
                        <div className="col-md-9">
                          <label className="form-label small mb-1">Approval Remarks</label>
                          <Field name="remarks" className="form-control" />
                        </div>
                        <div className="col-md-3">
                          <button type="submit" className="btn btn-primary w-100" disabled={isSubmitting}>
                            Add Mapping
                          </button>
                        </div>
                      </div>
                    </Form>
                  )}
                </Formik>
              ) : null}

              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Group</th>
                      <th>Ticket</th>
                      <th>Relationship</th>
                      <th>Amount</th>
                      <th>Status</th>
                      {panelMode !== 'view' ? <th /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {editing.mappings.length === 0 ? (
                      <tr>
                        <td colSpan={panelMode === 'view' ? 6 : 7} className="text-muted text-center">
                          No mappings yet
                        </td>
                      </tr>
                    ) : (
                      editing.mappings.map((mapping) => (
                        <tr key={mapping.mappingId}>
                          <td>
                            {mapping.memberCode} — {mapping.memberName}
                          </td>
                          <td>
                            {mapping.groupCode} — {mapping.groupName}
                          </td>
                          <td>{mapping.ticketNumber ?? '-'}</td>
                          <td>{mapping.relationship}</td>
                          <td>{money(mapping.guaranteeAmount)}</td>
                          <td>{mapping.mappingStatus}</td>
                          {panelMode !== 'view' ? (
                            <td className="text-end">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                title="Remove"
                                onClick={() => {
                                  if (!window.confirm('Remove this mapping?')) return;
                                  void guarantorApi
                                    .deleteMapping(editing.guarantorId, mapping.mappingId)
                                    .then(() => refreshDetail(editing.guarantorId))
                                    .catch((err: unknown) => {
                                      setMappingError(
                                        ((err as { response?: { data?: { message?: string } } })
                                          ?.response?.data?.message) ?? 'Unable to remove mapping.'
                                      );
                                    });
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          ) : null}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-muted small mt-3 mb-0">
              Save the guarantor first, then map members and chit groups separately.
            </p>
          )}
        </div>
      </div>
      {panelOpen ? <div className="offcanvas-backdrop fade show" onClick={closePanel} /> : null}
    </div>
  );
}
