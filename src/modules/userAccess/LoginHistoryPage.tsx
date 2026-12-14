/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the login history page for the user access.
 */
import {
  Eye,
  FileDown,
  FileSpreadsheet,
  History,
  ListFilter,
  Monitor,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  loginHistoryApi,
  type LoginHistoryRecord,
} from '../../services/loginHistoryService';
import {
  exportReportExcel,
  exportReportPdf,
  type ReportExportInput,
} from '../reports/enrollments/reportExport';
import {
  formatDate,
  ReportCard,
  ReportDetails,
  ReportStat,
  ReportTableState,
} from '../reports/enrollments/reportShared';
import { browserLabel, SecurityModal, SecurityPager, SecuritySearch } from './securityShared';
import '../../styles/employee-list.css';

/*
 * This function is used to define the LookupState type.
*/
type LookupState = {
  users: Array<{ userId: number; name: string }>;
  branches: Array<{ branchId: number; branchName: string }>;
  statuses: string[];
};

/*
 * This function is used to define the Filters type.
*/
type Filters = {
  userId: string;
  branchId: string;
  dateFrom: string;
  dateTo: string;
  status: string;
  search: string;
};

/*
 * This function is used to define the emptyFilters type.
*/
const emptyFilters = (): Filters => ({
  userId: '',
  branchId: '',
  dateFrom: '',
  dateTo: '',
  status: '',
  search: '',
});

/*
 * This function is used to define the listParams type.
*/
const listParams = (filters: Filters) => ({
  search: filters.search || undefined,
  userId: filters.userId || undefined,
  branchId: filters.branchId || undefined,
  status: filters.status || undefined,
  dateFrom: filters.dateFrom || undefined,
  dateTo: filters.dateTo || undefined,
});

/*
 * This function is used to define the statusPill type.
*/
const statusPill = (status: string) => (
  <span className={`sec-pill ${status === 'Success' ? 'sec-pill--success' : 'sec-pill--danger'}`}>
    {status}
  </span>
);

/*
 * This function is used to define the LoginHistoryPage type.
*/
export default function LoginHistoryPage() {
  const [records, setRecords] = useState<LoginHistoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<Filters>(emptyFilters());
  const [applied, setApplied] = useState<Filters>(emptyFilters());
  const [lookups, setLookups] = useState<LookupState>({
    users: [],
    branches: [],
    statuses: ['Success', 'Failed'],
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<LoginHistoryRecord | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const result = (await loginHistoryApi.lookups()) as LookupState;
        setLookups({
          users: result.users ?? [],
          branches: result.branches ?? [],
          statuses: result.statuses?.length ? result.statuses : ['Success', 'Failed'],
        });
      } catch {
        setLookups({ users: [], branches: [], statuses: ['Success', 'Failed'] });
      }
    })();
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loginHistoryApi.list({ page, pageSize, ...listParams(applied) });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load login history.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const setFilter = (key: keyof Filters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const applySearch = () => {
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
      setError('Date From cannot be after Date To.');
      return;
    }
    setPage(1);
    setApplied({ ...filters, search: filters.search.trim() });
  };

  const resetFilters = () => {
    setFilters(emptyFilters());
    setApplied(emptyFilters());
    setPage(1);
  };

  const buildExport = (rows: LoginHistoryRecord[]): ReportExportInput => {
    const userName = lookups.users.find((user) => String(user.userId) === applied.userId)?.name;
    const branchName = lookups.branches.find((branch) => String(branch.branchId) === applied.branchId)?.branchName;
    return {
      title: 'Login History',
      fileName: 'login-history',
      orientation: 'landscape',
      meta: [
        ['User', userName ?? 'All users'],
        ['Branch', branchName ?? 'All branches'],
        ['Status', applied.status || 'All'],
        ['Period', `${applied.dateFrom ? formatDate(applied.dateFrom) : 'Start'} to ${applied.dateTo ? formatDate(applied.dateTo) : 'Today'}`],
      ],
      columns: [
        { header: 'S.No', align: 'center' },
        { header: 'User' },
        { header: 'Employee ID' },
        { header: 'Branch' },
        { header: 'Login Date' },
        { header: 'Login Time' },
        { header: 'Logout Time' },
        { header: 'IP Address' },
        { header: 'Browser' },
        { header: 'Device' },
        { header: 'Status', align: 'center' },
        { header: 'Failure Reason' },
      ],
      rows: rows.map((row, index) => [
        index + 1,
        row.userName || '—',
        row.employeeId || '—',
        row.branchName || '—',
        formatDate(row.loginDate),
        row.loginTime || '—',
        row.logoutTime || '—',
        row.ipAddress || '—',
        browserLabel(row.browser),
        row.device || '—',
        row.loginStatus,
        row.failureReason || '—',
      ]),
    };
  };

  const runExport = async (kind: 'pdf' | 'excel') => {
    setExporting(kind);
    try {
      const exportPageSize = 100;
      const rows: LoginHistoryRecord[] = [];
      let current = 1;
      let exportTotal = 0;
      do {
        const result = await loginHistoryApi.list({ page: current, pageSize: exportPageSize, ...listParams(applied) });
        rows.push(...result.data);
        exportTotal = result.total;
        current += 1;
      } while (rows.length < exportTotal && current <= 50);
      if (!rows.length) {
        showNotification('Export', 'No login history to export.', 'warning');
        return;
      }
      const input = buildExport(rows);
      if (kind === 'pdf') exportReportPdf(input);
      else exportReportExcel(input);
    } catch (err: unknown) {
      showNotification('Export failed', getApiMessage(err, 'Unable to export login history.'), 'danger');
    } finally {
      setExporting(null);
    }
  };

  const failedOnPage = records.filter((row) => row.loginStatus !== 'Success').length;
  const activeSessions = records.filter((row) => row.loginStatus === 'Success' && !row.logoutTime).length;

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Login History"
        description="Who signed in, when, from where — including failed attempts. Read only."
        icon={History}
      />

      <ReportCard
        title="Filters"
        subtitle="Narrow the history by user, branch, date range or status."
        icon={ListFilter}
      >
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
            <label className="form-label" htmlFor="lh-user">User</label>
            <select id="lh-user" className="form-select" value={filters.userId} onChange={(event) => setFilter('userId', event.target.value)}>
              <option value="">All users</option>
              {lookups.users.map((user) => (
                <option key={user.userId} value={String(user.userId)}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label" htmlFor="lh-branch">Branch</label>
            <select id="lh-branch" className="form-select" value={filters.branchId} onChange={(event) => setFilter('branchId', event.target.value)}>
              <option value="">All branches</option>
              {lookups.branches.map((branch) => (
                <option key={branch.branchId} value={String(branch.branchId)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-2 col-md-4 col-6">
            <label className="form-label" htmlFor="lh-from">Date From</label>
            <input id="lh-from" type="date" className="form-control" value={filters.dateFrom} onChange={(event) => setFilter('dateFrom', event.target.value)} />
          </div>
          <div className="col-lg-2 col-md-4 col-6">
            <label className="form-label" htmlFor="lh-to">Date To</label>
            <input id="lh-to" type="date" className="form-control" value={filters.dateTo} onChange={(event) => setFilter('dateTo', event.target.value)} />
          </div>
          <div className="col-lg-2 col-md-4">
            <label className="form-label" htmlFor="lh-status">Status</label>
            <select id="lh-status" className="form-select" value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
              <option value="">All</option>
              {lookups.statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="sec-filter-actions">
          <button type="button" className="btn btn-light rpt-btn" onClick={resetFilters}>
            <RotateCcw size={15} />
            Reset
          </button>
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={applySearch}>
            <Search size={15} />
            Search
          </button>
        </div>
      </ReportCard>

      <div className="rpt-stats">
        <ReportStat label="Total Records" value={total} tone="primary" />
        <ReportStat label="Successful (page)" value={records.length - failedOnPage} tone="success" />
        <ReportStat label="Failed (page)" value={failedOnPage} tone="warning" />
        <ReportStat label="Not Logged Out (page)" value={activeSessions} />
      </div>

      <ReportCard
        title="Login Activity"
        subtitle="Click the eye icon for full details of a login."
        icon={Monitor}
      >
        <div className="sec-toolbar">
          <SecuritySearch
            value={filters.search}
            placeholder="Search user, employee ID or IP, then press Enter…"
            onChange={(value) => setFilter('search', value)}
            onSubmit={applySearch}
          />
          <div className="sec-toolbar-actions">
            <button type="button" className="btn btn-outline-success rpt-btn" disabled={exporting !== null || total === 0} onClick={() => void runExport('excel')}>
              {exporting === 'excel' ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <FileSpreadsheet size={15} />}
              Excel
            </button>
            <button type="button" className="btn btn-outline-danger rpt-btn" disabled={exporting !== null || total === 0} onClick={() => void runExport('pdf')}>
              {exporting === 'pdf' ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <FileDown size={15} />}
              PDF
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>User</th>
                <th>Branch</th>
                <th>Login</th>
                <th>Logout</th>
                <th>IP Address</th>
                <th>Browser / Device</th>
                <th className="text-center">Status</th>
                <th className="text-center">View</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={9} loading={loading} empty={records.length === 0} emptyText="No login history found for these filters." />
              {!loading
                ? records.map((record, index) => (
                    <tr key={record.loginHistoryId}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>
                        <span className="fw-semibold">{record.userName || '—'}</span>
                        <span className="sec-sub">{record.employeeId || '—'}</span>
                      </td>
                      <td>{record.branchName || '—'}</td>
                      <td>
                        {formatDate(record.loginDate)}
                        <span className="sec-sub">{record.loginTime || ''}</span>
                      </td>
                      <td>
                        {record.logoutTime ? (
                          record.logoutTime
                        ) : record.loginStatus === 'Success' ? (
                          <span className="sec-pill sec-pill--info">Open</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <span className="sec-code">{record.ipAddress || '—'}</span>
                      </td>
                      <td title={record.browser || undefined}>
                        {browserLabel(record.browser)}
                        <span className="sec-sub">{record.device || ''}</span>
                      </td>
                      <td className="text-center">{statusPill(record.loginStatus)}</td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-outline-primary sec-icon-btn"
                          title="View details"
                          aria-label={`View login details for ${record.userName}`}
                          onClick={() => setDetail(record)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>

        <SecurityPager
          page={page}
          pageSize={pageSize}
          total={total}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </ReportCard>

      {detail ? (
        <SecurityModal title="Login Details" onClose={() => setDetail(null)}>
          <div className="mb-3">{statusPill(detail.loginStatus)}</div>
          <ReportDetails
            items={[
              ['User', detail.userName || '—'],
              ['Employee ID', detail.employeeId || '—'],
              ['Branch', detail.branchName || '—'],
              ['Login', `${formatDate(detail.loginDate)} ${detail.loginTime || ''}`.trim()],
              ['Logout', detail.logoutTime || '—'],
              ['IP Address', detail.ipAddress || '—'],
              ['Browser', browserLabel(detail.browser)],
              ['Device', detail.device || '—'],
              ...(detail.loginStatus === 'Success'
                ? []
                : ([['Failure Reason', detail.failureReason || '—']] as [string, string][])),
            ]}
          />
          {detail.browser ? (
            <>
              <div className="sec-diff-label">User Agent</div>
              <pre className="sec-code mb-0 p-2 border rounded bg-light text-wrap text-break">{detail.browser}</pre>
            </>
          ) : null}
        </SecurityModal>
      ) : null}
    </div>
  );
}
