/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the audit logs page for the user access.
 */
import {
  Eye,
  FileDown,
  FileSearch,
  FileSpreadsheet,
  ListFilter,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { auditLogApi, type AuditLogRecord } from '../../services/auditLogService';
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
import { formatDateTime, SecurityModal, SecurityPager, SecuritySearch } from './securityShared';
import '../../styles/employee-list.css';

/*
 * This function is used to define the LookupState type.
*/
type LookupState = {
  users: Array<{ userId: number; name: string }>;
  modules: string[];
  actions: string[];
  branches: Array<{ branchId: number; branchName: string }>;
};

/*
 * This function is used to define the Filters type.
*/
type Filters = {
  userId: string;
  moduleName: string;
  action: string;
  branchId: string;
  dateFrom: string;
  dateTo: string;
  search: string;
};

/*
 * This function is used to define the emptyFilters type.
*/
const emptyFilters = (): Filters => ({
  userId: '',
  moduleName: '',
  action: '',
  branchId: '',
  dateFrom: '',
  dateTo: '',
  search: '',
});

/*
 * This function is used to define the listParams type.
*/
const listParams = (filters: Filters) => ({
  search: filters.search || undefined,
  userId: filters.userId || undefined,
  moduleName: filters.moduleName || undefined,
  action: filters.action || undefined,
  branchId: filters.branchId || undefined,
  dateFrom: filters.dateFrom || undefined,
  dateTo: filters.dateTo || undefined,
});

/*
 * This function is used to define the actionTone type.
*/
const actionTone = (action: string) => {
  const key = action.toLowerCase();
  if (key.includes('delete') || key.includes('remove') || key.includes('cancel')) return 'danger';
  if (key.includes('create') || key.includes('add') || key.includes('insert')) return 'success';
  if (key.includes('update') || key.includes('edit')) return 'info';
  if (key.includes('login') || key.includes('logout')) return 'warning';
  return 'muted';
};

/*
 * This function is used to define the actionPill type.
*/
const actionPill = (action: string) => (
  <span className={`sec-pill sec-pill--${actionTone(action)}`}>{action || '—'}</span>
);

/*
 * This function is used to define the prettyValue type.
*/
const prettyValue = (value: string | null | undefined) => {
  if (!value) return '—';
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
};

/*
 * This function is used to define the AuditLogsPage type.
*/
export default function AuditLogsPage() {
  const [records, setRecords] = useState<AuditLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<Filters>(emptyFilters());
  const [applied, setApplied] = useState<Filters>(emptyFilters());
  const [lookups, setLookups] = useState<LookupState>({
    users: [],
    modules: [],
    actions: [],
    branches: [],
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AuditLogRecord | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const result = (await auditLogApi.lookups()) as LookupState;
        setLookups({
          users: result.users ?? [],
          modules: result.modules ?? [],
          actions: result.actions ?? [],
          branches: result.branches ?? [],
        });
      } catch {
        setLookups({ users: [], modules: [], actions: [], branches: [] });
      }
    })();
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await auditLogApi.list({ page, pageSize, ...listParams(applied) });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load audit logs.'));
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

  const buildExport = (rows: AuditLogRecord[]): ReportExportInput => {
    const userName = lookups.users.find((user) => String(user.userId) === applied.userId)?.name;
    const branchName = lookups.branches.find((branch) => String(branch.branchId) === applied.branchId)?.branchName;
    return {
      title: 'Audit Logs',
      fileName: 'audit-logs',
      orientation: 'landscape',
      meta: [
        ['User', userName ?? 'All users'],
        ['Module', applied.moduleName || 'All modules'],
        ['Action', applied.action || 'All actions'],
        ['Branch', branchName ?? 'All branches'],
        ['Period', `${applied.dateFrom ? formatDate(applied.dateFrom) : 'Start'} to ${applied.dateTo ? formatDate(applied.dateTo) : 'Today'}`],
      ],
      columns: [
        { header: 'S.No', align: 'center' },
        { header: 'Date / Time' },
        { header: 'User' },
        { header: 'Module' },
        { header: 'Page' },
        { header: 'Action' },
        { header: 'Record ID' },
        { header: 'Branch' },
        { header: 'IP Address' },
      ],
      rows: rows.map((row, index) => [
        index + 1,
        formatDateTime(row.dateTime),
        row.userName || '—',
        row.moduleName || '—',
        row.pageName || '—',
        row.action || '—',
        row.recordId || '—',
        row.branchName || '—',
        row.ipAddress || '—',
      ]),
    };
  };

  const runExport = async (kind: 'pdf' | 'excel') => {
    setExporting(kind);
    try {
      const exportPageSize = 100;
      const rows: AuditLogRecord[] = [];
      let current = 1;
      let exportTotal = 0;
      do {
        const result = await auditLogApi.list({ page: current, pageSize: exportPageSize, ...listParams(applied) });
        rows.push(...result.data);
        exportTotal = result.total;
        current += 1;
      } while (rows.length < exportTotal && current <= 50);
      if (!rows.length) {
        showNotification('Export', 'No audit logs to export.', 'warning');
        return;
      }
      const input = buildExport(rows);
      if (kind === 'pdf') exportReportPdf(input);
      else exportReportExcel(input);
    } catch (err: unknown) {
      showNotification('Export failed', getApiMessage(err, 'Unable to export audit logs.'), 'danger');
    } finally {
      setExporting(null);
    }
  };

  const countTone = (tone: string) => records.filter((row) => actionTone(row.action) === tone).length;

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Audit Logs"
        description="Every create, update and delete made in the system — who, what, when and where."
        icon={FileSearch}
        actions={
          <span className="sec-pill sec-pill--muted">
            <Lock size={12} />
            Read only
          </span>
        }
      />

      <ReportCard
        title="Filters"
        subtitle="Audit logs cannot be edited or deleted. Filter and export them for investigation."
        icon={ListFilter}
      >
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
            <label className="form-label" htmlFor="al-user">User</label>
            <select id="al-user" className="form-select" value={filters.userId} onChange={(event) => setFilter('userId', event.target.value)}>
              <option value="">All users</option>
              {lookups.users.map((user) => (
                <option key={user.userId} value={String(user.userId)}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label" htmlFor="al-module">Module</label>
            <select id="al-module" className="form-select" value={filters.moduleName} onChange={(event) => setFilter('moduleName', event.target.value)}>
              <option value="">All modules</option>
              {lookups.modules.map((moduleName) => (
                <option key={moduleName} value={moduleName}>
                  {moduleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label" htmlFor="al-action">Action</label>
            <select id="al-action" className="form-select" value={filters.action} onChange={(event) => setFilter('action', event.target.value)}>
              <option value="">All actions</option>
              {lookups.actions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label" htmlFor="al-branch">Branch</label>
            <select id="al-branch" className="form-select" value={filters.branchId} onChange={(event) => setFilter('branchId', event.target.value)}>
              <option value="">All branches</option>
              {lookups.branches.map((branch) => (
                <option key={branch.branchId} value={String(branch.branchId)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6 col-6">
            <label className="form-label" htmlFor="al-from">Date From</label>
            <input id="al-from" type="date" className="form-control" value={filters.dateFrom} onChange={(event) => setFilter('dateFrom', event.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6 col-6">
            <label className="form-label" htmlFor="al-to">Date To</label>
            <input id="al-to" type="date" className="form-control" value={filters.dateTo} onChange={(event) => setFilter('dateTo', event.target.value)} />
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
        <ReportStat label="Total Entries" value={total} tone="primary" />
        <ReportStat label="Created (page)" value={countTone('success')} tone="success" />
        <ReportStat label="Updated (page)" value={countTone('info')} />
        <ReportStat label="Deleted (page)" value={countTone('danger')} tone="warning" />
      </div>

      <ReportCard
        title="Activity Trail"
        subtitle="Click the eye icon to compare the old and new values."
        icon={ShieldAlert}
      >
        <div className="sec-toolbar">
          <SecuritySearch
            value={filters.search}
            placeholder="Search user, module, page or record ID, then press Enter…"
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
                <th>Date / Time</th>
                <th>User</th>
                <th>Module / Page</th>
                <th className="text-center">Action</th>
                <th>Record ID</th>
                <th>Branch</th>
                <th>IP Address</th>
                <th className="text-center">View</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={9} loading={loading} empty={records.length === 0} emptyText="No audit logs found for these filters." />
              {!loading
                ? records.map((record, index) => (
                    <tr key={record.auditLogId}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>{formatDateTime(record.dateTime)}</td>
                      <td className="fw-semibold">{record.userName || '—'}</td>
                      <td>
                        {record.moduleName || '—'}
                        <span className="sec-sub">{record.pageName || ''}</span>
                      </td>
                      <td className="text-center">{actionPill(record.action)}</td>
                      <td>
                        <span className="sec-code">{record.recordId || '—'}</span>
                      </td>
                      <td>{record.branchName || '—'}</td>
                      <td>
                        <span className="sec-code">{record.ipAddress || '—'}</span>
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-outline-primary sec-icon-btn"
                          title="View details"
                          aria-label={`View audit entry ${record.auditLogId}`}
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
        <SecurityModal title="Audit Entry Details" size="lg" onClose={() => setDetail(null)}>
          <div className="mb-3">{actionPill(detail.action)}</div>
          <ReportDetails
            items={[
              ['User', detail.userName || '—'],
              ['Date / Time', formatDateTime(detail.dateTime)],
              ['Module', detail.moduleName || '—'],
              ['Page', detail.pageName || '—'],
              ['Record ID', detail.recordId || '—'],
              ['Branch', detail.branchName || '—'],
              ['IP Address', detail.ipAddress || '—'],
            ]}
          />
          <div className="sec-diff">
            <div className="sec-diff-old">
              <div className="sec-diff-label">Old Value</div>
              <pre>{prettyValue(detail.oldValue)}</pre>
            </div>
            <div className="sec-diff-new">
              <div className="sec-diff-label">New Value</div>
              <pre>{prettyValue(detail.newValue)}</pre>
            </div>
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
