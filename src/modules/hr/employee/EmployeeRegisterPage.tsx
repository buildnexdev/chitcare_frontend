/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee register page for the hr employee.
 */
import {
  BadgeIndianRupee,
  Briefcase,
  Eye,
  FileDown,
  FileSpreadsheet,
  LayoutGrid,
  Pencil,
  Plus,
  Table2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  employeeApi,
  type HrRegisterEmployee,
  type HrRegisterFilters,
  type HrRegisterResult,
} from '../../../services/employeeService';
import { exportReportExcel, exportReportPdf, type ReportExportInput } from '../../reports/enrollments/reportExport';
import {
  formatDate,
  money,
  ReportCard,
  ReportDetails,
  ReportTableState,
} from '../../reports/enrollments/reportShared';
import { SecurityModal, SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import { useListPermissions } from '../../../permissions/useListPermissions';
import '../../../styles/employee-list.css';
import '../../../styles/hr-register.css';

const ADD_PATH = '/masters/staffpage/new';

/*
 * This function is used to define the editPath type.
*/
const editPath = (userID: number) => `/hr/employee-information/${userID}/edit`;
const STATUS_OPTIONS = ['All', 'Active', 'Inactive'] as const;
const VIEW_KEY = 'chitsolution-hr-register-view';

/*
 * This function is used to define the StatusOption type.
*/
type StatusOption = (typeof STATUS_OPTIONS)[number];

/*
 * This function is used to define the FilterState type.
*/
type FilterState = {
  branchId: string;
  department: string;
  designation: string;
  status: StatusOption;
  joiningFrom: string;
  joiningTo: string;
  month: string;
  search: string;
};

/*
 * This function is used to define the currentMonth type.
*/
const currentMonth = () => new Date().toISOString().slice(0, 7);

/*
 * This function is used to define the emptyFilters type.
*/
const emptyFilters = (): FilterState => ({
  branchId: '',
  department: '',
  designation: '',
  status: 'All',
  joiningFrom: '',
  joiningTo: '',
  month: currentMonth(),
  search: '',
});

/*
 * This function is used to define the toRequest type.
*/
const toRequest = (filters: FilterState): HrRegisterFilters => ({
  branchId: filters.branchId,
  department: filters.department,
  designation: filters.designation,
  status: filters.status === 'All' ? '' : filters.status,
  joiningFrom: filters.joiningFrom,
  joiningTo: filters.joiningTo,
  month: filters.month,
  search: filters.search.trim(),
});

/*
 * This function is used to define the tenure type.
*/
const tenure = (months: number | null) => {
  if (months === null) return '—';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!years) return `${rest} mo`;
  return rest ? `${years} yr ${rest} mo` : `${years} yr`;
};

/*
 * This function is used to define the monthLabel type.
*/
const monthLabel = (month: string) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(year, index - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

/*
 * This function is used to define the initials type.
*/
const initials = (name: string | null) => {
  const parts = (name ?? '').replace(/^(Mr\.|Mrs\.|Ms\.|Dr\.)\s+/i, '').split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? 'E') + (parts[1]?.[0] ?? '')).toUpperCase();
};

/*
 * This function is used to define the statusPill type.
*/
const statusPill = (status: string) => (
  <span className={`sec-pill ${status === 'Active' ? 'sec-pill--success' : 'sec-pill--danger'}`}>{status}</span>
);

/*
 * This function is used to define the kycPill type.
*/
const kycPill = (status: HrRegisterEmployee['kycStatus']) => (
  <span
    className={`sec-pill ${
      status === 'Verified' ? 'sec-pill--success' : status === 'Pending' ? 'sec-pill--warning' : 'sec-pill--danger'
    }`}
  >
    {status}
  </span>
);

/*
 * This function is used to define the attendanceChips type.
*/
const attendanceChips = (row: HrRegisterEmployee) =>
  row.attendance.marked === 0 ? (
    <span className="text-muted small">Not marked</span>
  ) : (
    <span className="hr-att">
      <span className="hr-att-chip hr-att-chip--p" title="Present (incl. late)">
        P {row.attendance.present + row.attendance.late}
      </span>
      <span className="hr-att-chip hr-att-chip--a" title="Absent">
        A {row.attendance.absent}
      </span>
      {row.attendance.halfDay ? (
        <span className="hr-att-chip hr-att-chip--h" title="Half day">
          H {row.attendance.halfDay}
        </span>
      ) : null}
      <span className="hr-att-chip hr-att-chip--l" title="Leave">
        L {row.attendance.leave}
      </span>
    </span>
  );

/*
 * This function is used to define the EmployeeRegisterPage type.
*/
export default function EmployeeRegisterPage() {
  const navigate = useNavigate();
  const { canAdd, canEdit } = useListPermissions('/hr/employee-information');
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [filters, setFilters] = useState<FilterState>(emptyFilters());
  const [applied, setApplied] = useState<FilterState>(emptyFilters());
  const [result, setResult] = useState<HrRegisterResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detail, setDetail] = useState<HrRegisterEmployee | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(() =>
    localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'table'
  );

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, viewMode);
  }, [viewMode]);

  useEffect(() => {
    branchApi
      .list({ page: 1, pageSize: 200 })
      .then((response) => setBranches(response.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await employeeApi.hrRegister(toRequest(applied)));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load the employee register.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    void load();
  }, [load]);

  const setFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const apply = (next: FilterState = filters) => {
    if (next.joiningFrom && next.joiningTo && next.joiningFrom > next.joiningTo) {
      setError('Joining date "From" cannot be after "To".');
      return;
    }
    setPage(1);
    setApplied({ ...next });
  };

  const rows = useMemo(() => result?.data ?? [], [result]);
  const summary = result?.summary;
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const period = monthLabel(applied.month || currentMonth());

  const branchName = branches.find((branch) => String(branch.branchID) === applied.branchId)?.branchName;

  const exportInput = (): ReportExportInput => ({
    title: 'Employee Register',
    fileName: 'employee-register',
    orientation: 'landscape',
    meta: [
      ['Branch', branchName ?? 'All branches'],
      ['Department', applied.department || 'All'],
      ['Status', applied.status],
      ['Attendance month', period],
    ],
    columns: [
      { header: 'S.No', align: 'center' },
      { header: 'Emp Code' },
      { header: 'Employee' },
      { header: 'Department' },
      { header: 'Designation' },
      { header: 'Branch' },
      { header: 'Joined' },
      { header: 'Service' },
      { header: 'Gross', align: 'right' },
      { header: 'Net', align: 'right' },
      { header: 'Present', align: 'center' },
      { header: 'Absent', align: 'center' },
      { header: 'Leave Days', align: 'center' },
      { header: 'KYC', align: 'center' },
      { header: 'Status', align: 'center' },
    ],
    rows: rows.map((row, index) => [
      index + 1,
      row.employeeCode ?? '—',
      row.fullName ?? '—',
      row.department ?? '—',
      row.designation ?? '—',
      row.branchName ?? '—',
      formatDate(row.joiningDate),
      tenure(row.serviceMonths),
      money(row.salary.gross),
      money(row.salary.net),
      row.attendance.present + row.attendance.late,
      row.attendance.absent,
      row.leave.approvedDays,
      row.kycStatus,
      row.employeeStatus,
    ]),
    footer: [
      '',
      '',
      `${rows.length} employees`,
      '',
      '',
      '',
      '',
      '',
      money(summary?.monthlyGross),
      money(summary?.monthlyNet),
      '',
      '',
      '',
      '',
      '',
    ],
  });

  const runExport = (kind: 'pdf' | 'excel') => {
    if (!rows.length) {
      showNotification('Export', 'No employees to export.', 'warning');
      return;
    }
    if (kind === 'pdf') exportReportPdf(exportInput());
    else exportReportExcel(exportInput());
  };

  const rowActions = (row: HrRegisterEmployee) => (
    <div className="sec-row-actions">
      <button
        type="button"
        className="btn btn-outline-primary sec-icon-btn"
        title="View HR profile"
        aria-label={`View HR profile of ${row.fullName}`}
        onClick={() => setDetail(row)}
      >
        <Eye size={14} />
      </button>
      {canEdit ? (
      <button
        type="button"
        className="btn btn-outline-secondary sec-icon-btn"
        title="Edit HR details"
        aria-label={`Edit ${row.fullName}`}
        onClick={() => navigate(editPath(row.userID))}
      >
        <Pencil size={14} />
      </button>
      ) : null}
    </div>
  );

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Employee Management"
        description="HR view of every employee — department, designation, service, salary, KYC and this month's attendance."
        icon={Users}
        actions={
          canAdd ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(ADD_PATH)}>
            <Plus size={15} />
            Add Employee
          </button>
          ) : null
        }
      />

      <ReportCard
        title="Employees"
        subtitle={`Attendance and leave shown for ${period}. Click the eye icon for the full HR profile.`}
        icon={Briefcase}
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="sec-toolbar">
          <SecuritySearch
            value={filters.search}
            placeholder="Search name, code, phone, department… then press Enter"
            onChange={(value) => setFilter('search', value)}
            onSubmit={() => apply()}
          />
          <div className="sec-toolbar-actions">
            <div className="sec-view-toggle" role="group" aria-label="View mode">
              <button type="button" className={viewMode === 'table' ? 'is-active' : ''} onClick={() => setViewMode('table')} aria-pressed={viewMode === 'table'} title="Table view">
                <Table2 size={15} />
              </button>
              <button type="button" className={viewMode === 'grid' ? 'is-active' : ''} onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'} title="Card view">
                <LayoutGrid size={15} />
              </button>
            </div>
            <button type="button" className="btn btn-outline-success rpt-btn" disabled={!rows.length} onClick={() => runExport('excel')}>
              <FileSpreadsheet size={15} />
              Excel
            </button>
            <button type="button" className="btn btn-outline-danger rpt-btn" disabled={!rows.length} onClick={() => runExport('pdf')}>
              <FileDown size={15} />
              PDF
            </button>
          </div>
        </div>

        {viewMode === 'table' || loading || rows.length === 0 ? (
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle text-nowrap">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Employee</th>
                  <th>Department / Designation</th>
                  <th>Branch</th>
                  <th>Joined · Service</th>
                  <th className="text-end">Gross / Net</th>
                  <th>Attendance</th>
                  <th className="text-center">Leave</th>
                  <th className="text-center">KYC</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No employees found. Register employees from Human Resource → Employee Registration."
                />
                {!loading
                  ? pageRows.map((row, index) => (
                      <tr key={row.userID}>
                        <td>{(page - 1) * pageSize + index + 1}</td>
                        <td>
                          <div className="hr-person">
                            <span className="hr-avatar" aria-hidden="true">{initials(row.fullName)}</span>
                            <div>
                              <span className="fw-semibold">{row.fullName || '—'}</span>
                              {row.isNewJoiner ? <span className="sec-pill sec-pill--info ms-2">New</span> : null}
                              <span className="sec-sub">
                                <span className="sec-code">{row.employeeCode || `ID-${row.userID}`}</span>
                                {row.phoneNumber ? ` · ${row.phoneNumber}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          {row.department || <span className="text-muted">Not assigned</span>}
                          <span className="sec-sub">{row.designation || '—'}</span>
                        </td>
                        <td>{row.branchName || '—'}</td>
                        <td>
                          {formatDate(row.joiningDate)}
                          <span className="sec-sub">{tenure(row.serviceMonths)}</span>
                        </td>
                        <td className="text-end">
                          {money(row.salary.gross)}
                          <span className="sec-sub">Net {money(row.salary.net)}</span>
                        </td>
                        <td>{attendanceChips(row)}</td>
                        <td className="text-center">
                          {row.leave.approvedDays}
                          {row.leave.pending ? <span className="sec-sub text-warning">{row.leave.pending} pending</span> : null}
                        </td>
                        <td className="text-center">{kycPill(row.kycStatus)}</td>
                        <td className="text-center">{statusPill(row.employeeStatus)}</td>
                        <td className="text-center">{rowActions(row)}</td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="hr-grid">
            {pageRows.map((row) => (
              <article key={row.userID} className="hr-card">
                <div className="hr-card-top">
                  <span className="hr-avatar hr-avatar--lg" aria-hidden="true">{initials(row.fullName)}</span>
                  <div className="hr-card-id">
                    <h4>{row.fullName || '—'}</h4>
                    <span className="sec-code">{row.employeeCode || `ID-${row.userID}`}</span>
                  </div>
                  {statusPill(row.employeeStatus)}
                </div>
                <dl className="hr-card-facts">
                  <div><dt>Department</dt><dd>{row.department || '—'}</dd></div>
                  <div><dt>Designation</dt><dd>{row.designation || '—'}</dd></div>
                  <div><dt>Joined</dt><dd>{formatDate(row.joiningDate)}</dd></div>
                  <div><dt>Service</dt><dd>{tenure(row.serviceMonths)}</dd></div>
                  <div><dt>Gross</dt><dd>{money(row.salary.gross)}</dd></div>
                  <div><dt>KYC</dt><dd>{kycPill(row.kycStatus)}</dd></div>
                </dl>
                <div className="hr-card-foot">
                  {attendanceChips(row)}
                  {rowActions(row)}
                </div>
              </article>
            ))}
          </div>
        )}

        <SecurityPager
          page={page}
          pageSize={pageSize}
          total={rows.length}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </ReportCard>

      {detail ? (
        <SecurityModal title="Employee HR Profile" size="lg" onClose={() => setDetail(null)}>
          <div className="hr-profile-head">
            <span className="hr-avatar hr-avatar--lg" aria-hidden="true">{initials(detail.fullName)}</span>
            <div className="flex-grow-1">
              <h5 className="mb-0">{detail.fullName || '—'}</h5>
              <span className="sec-code">{detail.employeeCode || `ID-${detail.userID}`}</span>
              <span className="text-muted small"> · {detail.designation || 'No designation'}</span>
            </div>
            {statusPill(detail.employeeStatus)}
          </div>

          <h6 className="rpt-section-title">Employment</h6>
          <ReportDetails
            items={[
              ['Department', detail.department || '—'],
              ['Designation', detail.designation || '—'],
              ['Branch', detail.branchName || '—'],
              ['Role', detail.roleName || '—'],
              ['Employment Type', detail.employmentType || '—'],
              ['Joining Date', formatDate(detail.joiningDate)],
              ['Length of Service', tenure(detail.serviceMonths)],
              ['Confirmation Date', formatDate(detail.confirmationDate)],
              ['Retirement Date', formatDate(detail.retirementDate)],
              ['Shift / Location', [detail.shiftName, detail.workLocation].filter(Boolean).join(' · ') || '—'],
            ]}
          />

          <div className="row g-3">
            <div className="col-md-6">
              <h6 className="rpt-section-title mt-0">
                <BadgeIndianRupee size={15} /> Monthly Salary
              </h6>
              <table className="rpt-kv-table border rounded">
                <tbody>
                  <tr><th>Basic</th><td className="text-end">{money(detail.salary.basic)}</td></tr>
                  <tr><th>HRA</th><td className="text-end">{money(detail.salary.hra)}</td></tr>
                  <tr><th>Allowances</th><td className="text-end">{money(detail.salary.allowances)}</td></tr>
                  <tr><th>Gross</th><td className="text-end fw-bold">{money(detail.salary.gross)}</td></tr>
                  <tr><th>PF / ESI</th><td className="text-end">{money(detail.salary.pf)} / {money(detail.salary.esi)}</td></tr>
                  <tr><th>Other Deductions</th><td className="text-end">{money(detail.salary.otherDeductions)}</td></tr>
                  <tr><th>Net Pay</th><td className="text-end fw-bold text-success">{money(detail.salary.net)}</td></tr>
                  <tr><th>Payment Mode</th><td className="text-end">{detail.salary.paymentMode || '—'}</td></tr>
                </tbody>
              </table>
            </div>
            <div className="col-md-6">
              <h6 className="rpt-section-title mt-0">Statutory &amp; KYC</h6>
              <table className="rpt-kv-table border rounded">
                <tbody>
                  <tr><th>KYC Status</th><td className="text-end">{kycPill(detail.kycStatus)}</td></tr>
                  <tr><th>PAN</th><td className="text-end sec-code">{detail.panMasked || '—'}</td></tr>
                  <tr><th>Aadhaar</th><td className="text-end sec-code">{detail.aadhaarMasked || '—'}</td></tr>
                  <tr><th>PF Number</th><td className="text-end">{detail.pfNumber || '—'}</td></tr>
                  <tr><th>Documents on File</th><td className="text-end">{detail.documents}</td></tr>
                </tbody>
              </table>

              <h6 className="rpt-section-title">Attendance · {period}</h6>
              <table className="rpt-kv-table border rounded">
                <tbody>
                  <tr><th>Present / Late</th><td className="text-end">{detail.attendance.present} / {detail.attendance.late}</td></tr>
                  <tr><th>Absent / Half Day</th><td className="text-end">{detail.attendance.absent} / {detail.attendance.halfDay}</td></tr>
                  <tr><th>Approved Leave Days</th><td className="text-end">{detail.leave.approvedDays}</td></tr>
                  <tr><th>Pending Leave Requests</th><td className="text-end">{detail.leave.pending}</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <ReportDetails
            items={[
              ['Phone', detail.phoneNumber || '—'],
              ['Email', detail.email || '—'],
              ['Gender', detail.gender || '—'],
              ['Date of Birth', formatDate(detail.dateOfBirth)],
            ]}
          />
          <div className="d-flex justify-content-end">
            <button type="button" className="btn btn-outline-primary rpt-btn" onClick={() => navigate(editPath(detail.userID))}>
              <Pencil size={14} />
              Edit HR Details
            </button>
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
