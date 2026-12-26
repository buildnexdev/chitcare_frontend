/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description Attendance list in the compact report register layout.
*/
import {
  CalendarPlus,
  ClipboardList,
  FileDown,
  FileSpreadsheet,
  MessageCircle,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  ATTENDANCE_STATUSES,
  attendanceApi,
  type AttendanceRecord,
  type AttendanceStatus,
  type RecordsResult,
} from '../../../services/attendanceService';
import { exportReportExcel, exportReportPdf, sendReportWhatsApp, type ReportExportInput } from '../../reports/enrollments/reportExport';
import { formatDate, ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecurityModal, SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import { useListPermissions } from '../../../permissions/useListPermissions';
import {
  BranchDepartmentFilters,
  ENTRY_PATH,
  hoursLabel,
  localToday,
  minutesBetween,
  STATUS_META,
  StatusBadge,
  TIMED_STATUSES,
  useAttendanceLookups,
  weekdayLabel,
} from './attendanceShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/report-page.css';
import '../../../styles/attendance.css';

type Filters = { from: string; to: string; branchId: string; department: string; search: string };

const defaultFilters = (): Filters => ({
  from: `${localToday().slice(0, 7)}-01`,
  to: localToday(),
  branchId: '',
  department: '',
  search: '',
});

type EditState = { record: AttendanceRecord; status: AttendanceStatus; inTime: string; outTime: string; remarks: string };

/**
 * @description Attendance list page
 */
export default function AttendanceListPage() {
  const navigate = useNavigate();
  const { canAdd, canEdit, canDelete } = useListPermissions('/hr/attendance/attendance-list', '/hr/attendance/attendance-entry');
  const { branches, departments } = useAttendanceLookups();
  const [filters, setFilters] = useState<Filters>(defaultFilters());
  const [applied, setApplied] = useState<Filters>(defaultFilters());
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [result, setResult] = useState<RecordsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  /**
   * @description Load attendance records
   */
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await attendanceApi.records({ ...applied, status, page, pageSize }));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load attendance records.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [applied, status, page, pageSize]);

  /**
   * @description Effect
   */
  useEffect(() => {
    void load();
  }, [load]);

  /**
   * @description Apply filters
   */
  const apply = (next: Filters = filters) => {
    if (next.from > next.to) {
      setError('"From" date cannot be after "To" date.');
      return;
    }
    setPage(1);
    setApplied({ ...next, search: next.search.trim() });
  };

  /**
   * @description Set filter
   */
  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  /**
   * @description Reset filters
   */
  const resetFilters = () => {
    const fresh = defaultFilters();
    setFilters(fresh);
    setStatus('');
    apply(fresh);
  };

  /**
   * @description Open edit
   */
  const openEdit = (record: AttendanceRecord) =>
    setEdit({
      record,
      status: record.status,
      inTime: record.inTime ?? '',
      outTime: record.outTime ?? '',
      remarks: record.remarks ?? '',
    });

  /**
   * @description Save edit
   */
  const saveEdit = async () => {
    if (!edit) return;
    const timed = TIMED_STATUSES.includes(edit.status);
    if (timed && edit.inTime && edit.outTime && minutesBetween(edit.inTime, edit.outTime) === null) {
      showNotification('Check times', 'Out time must be after in time.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await attendanceApi.updateRecord(edit.record.attendanceID, {
        status: edit.status,
        inTime: timed ? edit.inTime : '',
        outTime: timed ? edit.outTime : '',
        remarks: edit.remarks,
      });
      showNotification('Attendance', 'Record updated.', 'success');
      setEdit(null);
      await load();
    } catch (err: unknown) {
      showNotification('Update failed', getApiMessage(err, 'Unable to update the record.'), 'danger');
    } finally {
      setSaving(false);
    }
  };

  /**
   * @description Remove attendance record
   */
  const remove = async (record: AttendanceRecord) => {
    if (!window.confirm(`Delete attendance of ${record.fullName} on ${formatDate(record.attendanceDate)}?`)) return;
    try {
      await attendanceApi.deleteRecord(record.attendanceID);
      showNotification('Attendance', 'Record deleted.', 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Delete failed', getApiMessage(err, 'Unable to delete the record.'), 'danger');
    }
  };

  /**
   * @description Collect export rows
   */
  const collectExportRows = async () => {
    const all: AttendanceRecord[] = [];
    for (let next = 1; next <= 100; next += 1) {
      const chunk = await attendanceApi.records({ ...applied, status, page: next, pageSize: 100 });
      all.push(...chunk.data);
      if (all.length >= chunk.total || !chunk.data.length) break;
    }
    return all;
  };

  /**
   * @description Build export
   */
  const buildExport = (all: AttendanceRecord[]): ReportExportInput => ({
    title: 'Attendance List',
    fileName: 'attendance-list',
    orientation: 'landscape',
    meta: [
      ['Period', `${formatDate(applied.from)} to ${formatDate(applied.to)}`],
      ['Branch', branches.find((branch) => String(branch.branchID) === applied.branchId)?.branchName ?? 'All branches'],
      ['Department', applied.department || 'All'],
      ['Status', status || 'All'],
    ],
    columns: [
      { header: 'S.No', align: 'center' },
      { header: 'Date' },
      { header: 'Emp Code' },
      { header: 'Employee' },
      { header: 'Department' },
      { header: 'Status', align: 'center' },
      { header: 'In', align: 'center' },
      { header: 'Out', align: 'center' },
      { header: 'Hours', align: 'center' },
      { header: 'Remarks' },
    ],
    rows: all.map((record, index) => [
      index + 1,
      formatDate(record.attendanceDate),
      record.employeeCode ?? '—',
      record.fullName ?? '—',
      record.department ?? '—',
      record.status,
      record.inTime ?? '—',
      record.outTime ?? '—',
      hoursLabel(record.workMinutes),
      record.remarks ?? '',
    ]),
  });

  /**
   * @description Run export
   */
  const runExport = async (kind: 'pdf' | 'excel' | 'whatsapp') => {
    setExporting(true);
    try {
      const all = await collectExportRows();
      if (!all.length) {
        showNotification('Export', 'No records to export.', 'warning');
        return;
      }
      const input = buildExport(all);
      if (kind === 'whatsapp') sendReportWhatsApp(input);
      else if (kind === 'pdf') exportReportPdf(input);
      else exportReportExcel(input);
    } catch (err: unknown) {
      showNotification('Export failed', getApiMessage(err, 'Unable to export.'), 'danger');
    } finally {
      setExporting(false);
    }
  };

  const rows = result?.data ?? [];
  const counts = result?.counts;

  return (
    <div className="emp-list-page rpt-page sec-log-page att-page">
      <PageHeader
        title="Attendance List"
        icon={ClipboardList}
        actions={
          canAdd ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(ENTRY_PATH)}>
            <CalendarPlus size={15} />
            Mark Attendance
          </button>
          ) : null
        }
      />

      <ReportCard className="d-print-none">
        <div className="sec-log-filters">
          <label>
            <span>From</span>
            <input id="att-from" type="date" className="form-control" value={filters.from} max={filters.to || localToday()} onChange={(event) => setFilter('from', event.target.value)} />
          </label>
          <label>
            <span>To</span>
            <input id="att-to" type="date" className="form-control" value={filters.to} min={filters.from} onChange={(event) => setFilter('to', event.target.value)} />
          </label>
          <BranchDepartmentFilters
            compact
            branches={branches}
            departments={departments}
            branchId={filters.branchId}
            department={filters.department}
            onBranch={(value) => setFilter('branchId', value)}
            onDepartment={(value) => setFilter('department', value)}
          />
          <label className="sec-log-search">
            <span>Search</span>
            <SecuritySearch
              value={filters.search}
              placeholder="Search"
              onChange={(value) => setFilter('search', value)}
              onSubmit={() => apply()}
            />
          </label>
        </div>
        <div className="rpt-actions">
          <div className="rpt-actions-nav">
            <button type="button" className="btn btn-light rpt-btn" onClick={resetFilters}>
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
          <div className="rpt-actions-main">
            <button type="button" className="btn btn-outline-success rpt-btn" disabled={!rows.length || exporting} onClick={() => void runExport('excel')}>
              <FileSpreadsheet size={15} />
              Excel
            </button>
            <button type="button" className="btn btn-outline-danger rpt-btn" disabled={!rows.length || exporting} onClick={() => void runExport('pdf')}>
              <FileDown size={15} />
              PDF
            </button>
            <button type="button" className="btn btn-outline-success rpt-btn" disabled={!rows.length || exporting} onClick={() => void runExport('whatsapp')}>
              <MessageCircle size={15} />
              WhatsApp
            </button>
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => apply()} disabled={loading}>
              {loading ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Search size={15} />}
              Search
            </button>
          </div>
        </div>
      </ReportCard>

      <ReportCard>
        <div className="rpt-stats">
          <ReportStat label="Records" value={result?.allTotal ?? 0} tone="primary" />
          <ReportStat label="Present" value={counts?.Present ?? 0} tone="success" />
          <ReportStat label="Late" value={counts?.Late ?? 0} />
          <ReportStat label="Half Day" value={counts?.['Half Day'] ?? 0} />
          <ReportStat label="Absent" value={counts?.Absent ?? 0} tone="warning" />
          <ReportStat label="Leave" value={counts?.Leave ?? 0} />
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="att-chips" role="radiogroup" aria-label="Filter by status">
          <button
            type="button"
            role="radio"
            aria-checked={status === ''}
            className={`att-chip${status === '' ? ' is-on' : ''}`}
            onClick={() => {
              setStatus('');
              setPage(1);
            }}
          >
            All <strong>{result?.allTotal ?? 0}</strong>
          </button>
          {ATTENDANCE_STATUSES.map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={status === item}
              className={`att-chip att-chip--${STATUS_META[item].tone}${status === item ? ' is-on' : ''}`}
              onClick={() => {
                setStatus(item);
                setPage(1);
              }}
            >
              {item} <strong>{counts?.[item] ?? 0}</strong>
            </button>
          ))}
        </div>

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Date</th>
                <th>Employee</th>
                <th>Department</th>
                <th className="text-center">Status</th>
                <th className="text-center">In</th>
                <th className="text-center">Out</th>
                <th className="text-center">Hours</th>
                <th>Remarks</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState
                colSpan={10}
                loading={loading}
                empty={rows.length === 0}
                emptyText="No attendance marked for these filters. Use Mark Attendance to add entries."
              />
              {!loading
                ? rows.map((record, index) => (
                    <tr key={record.attendanceID}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>
                        {formatDate(record.attendanceDate)}
                        <span className="sec-sub">{weekdayLabel(record.attendanceDate)}</span>
                      </td>
                      <td>
                        <span className="fw-semibold">{record.fullName || '—'}</span>
                        <span className="sec-sub">
                          <span className="sec-code">{record.employeeCode || `ID-${record.userID}`}</span>
                        </span>
                      </td>
                      <td>
                        {record.department || '—'}
                        {record.designation ? <span className="sec-sub">{record.designation}</span> : null}
                      </td>
                      <td className="text-center">
                        <StatusBadge status={record.status} />
                      </td>
                      <td className="text-center">{record.inTime || '—'}</td>
                      <td className="text-center">{record.outTime || '—'}</td>
                      <td className="text-center">{hoursLabel(record.workMinutes)}</td>
                      <td className="att-remark-cell" title={record.remarks ?? ''}>
                        {record.remarks || <span className="text-muted">—</span>}
                        {record.markedByName ? <span className="sec-sub">by {record.markedByName}</span> : null}
                      </td>
                      <td className="text-center">
                        <div className="sec-row-actions">
                          {canEdit ? (
                          <button type="button" className="btn btn-outline-primary sec-icon-btn" title="Edit" aria-label={`Edit attendance of ${record.fullName}`} onClick={() => openEdit(record)}>
                            <Pencil size={14} />
                          </button>
                          ) : null}
                          {canDelete ? (
                          <button type="button" className="btn btn-outline-danger sec-icon-btn" title="Delete" aria-label={`Delete attendance of ${record.fullName}`} onClick={() => void remove(record)}>
                            <Trash2 size={14} />
                          </button>
                          ) : null}
                        </div>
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
          total={result?.total ?? 0}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </ReportCard>

      {edit ? (
        <SecurityModal title="Edit Attendance" onClose={() => setEdit(null)}>
          <p className="mb-3">
            <strong>{edit.record.fullName}</strong>
            <span className="text-muted"> · {formatDate(edit.record.attendanceDate)} ({weekdayLabel(edit.record.attendanceDate)})</span>
          </p>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="att-edit-status">Status</label>
              <select
                id="att-edit-status"
                className="form-select"
                value={edit.status}
                onChange={(event) => setEdit({ ...edit, status: event.target.value as AttendanceStatus })}
              >
                {ATTENDANCE_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            {TIMED_STATUSES.includes(edit.status) ? (
              <>
                <div className="col-6">
                  <label className="form-label" htmlFor="att-edit-in">In Time</label>
                  <input id="att-edit-in" type="time" className="form-control" value={edit.inTime} onChange={(event) => setEdit({ ...edit, inTime: event.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label" htmlFor="att-edit-out">Out Time</label>
                  <input id="att-edit-out" type="time" className="form-control" value={edit.outTime} onChange={(event) => setEdit({ ...edit, outTime: event.target.value })} />
                </div>
              </>
            ) : null}
            <div className="col-12">
              <label className="form-label" htmlFor="att-edit-remarks">Remarks</label>
              <input id="att-edit-remarks" className="form-control" maxLength={255} value={edit.remarks} onChange={(event) => setEdit({ ...edit, remarks: event.target.value })} />
            </div>
          </div>
          <div className="sec-form-actions">
            <button type="button" className="btn btn-light rpt-btn" onClick={() => setEdit(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={saveEdit} disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : null}
              Update
            </button>
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
