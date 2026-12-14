/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the attendance entry page for the hr attendance.
 */
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  ListFilter,
  RotateCcw,
  Save,
  Search,
  Wand2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertBanner, PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  ATTENDANCE_STATUSES,
  attendanceApi,
  type AttendanceStatus,
  type DailyEntry,
  type DailySheet,
} from '../../../services/attendanceService';
import { ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import {
  BranchDepartmentFilters,
  hoursLabel,
  LIST_PATH,
  localToday,
  longDate,
  minutesBetween,
  shiftDate,
  STATUS_META,
  TIMED_STATUSES,
  useAttendanceLookups,
} from './attendanceShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/hr-register.css';
import '../../../styles/attendance.css';

/*
 * This function is used to define the Draft type.
*/
type Draft = Record<number, DailyEntry>;

/*
 * This function is used to define the entryFromSheet type.
*/
const entryFromSheet = (sheet: DailySheet): Draft =>
  Object.fromEntries(
    sheet.data.map((row) => [
      row.userID,
      {
        userID: row.userID,
        status: row.record?.status ?? '',
        inTime: row.record?.inTime ?? '',
        outTime: row.record?.outTime ?? '',
        remarks: row.record?.remarks ?? '',
      },
    ])
  );

/*
 * This function is used to define the sameEntry type.
*/
const sameEntry = (a: DailyEntry | undefined, b: DailyEntry | undefined) =>
  JSON.stringify(a) === JSON.stringify(b);

/*
 * This function is used to define the AttendanceEntryPage type.
*/
export default function AttendanceEntryPage() {
  const navigate = useNavigate();
  const { branches, departments } = useAttendanceLookups();
  const [date, setDate] = useState(localToday());
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [sheet, setSheet] = useState<DailySheet | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [baseline, setBaseline] = useState<Draft>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bulkStatus, setBulkStatus] = useState<AttendanceStatus>('Present');
  const [defaultIn, setDefaultIn] = useState('09:30');
  const [defaultOut, setDefaultOut] = useState('18:30');

  const changedIds = useMemo(
    () => Object.keys(draft).map(Number).filter((id) => !sameEntry(draft[id], baseline[id])),
    [draft, baseline]
  );

  const load = useCallback(
    async (targetDate: string) => {
      setLoading(true);
      setError(null);
      try {
        const next = await attendanceApi.daily(targetDate, { branchId, department });
        const entries = entryFromSheet(next);
        setSheet(next);
        setDraft(entries);
        setBaseline(entries);
      } catch (err: unknown) {
        setError(getApiMessage(err, 'Unable to load the attendance sheet.'));
        setSheet(null);
      } finally {
        setLoading(false);
      }
    },
    [branchId, department]
  );

  useEffect(() => {
    void load(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (nextDate: string) => {
    if (nextDate > localToday()) return;
    if (changedIds.length && !window.confirm('You have unsaved attendance. Discard it and change the date?')) return;
    setDate(nextDate);
    void load(nextDate);
  };

  const applyFilters = () => {
    if (changedIds.length && !window.confirm('You have unsaved attendance. Discard it and reload?')) return;
    void load(date);
  };

  const setEntry = (userID: number, patch: Partial<DailyEntry>) =>
    setDraft((prev) => {
      const current = prev[userID];
      const next = { ...current, ...patch };
      if (patch.status !== undefined) {
        if (TIMED_STATUSES.includes(patch.status as AttendanceStatus)) {
          if (!next.inTime) next.inTime = defaultIn;
          if (!next.outTime && patch.status !== 'Half Day') next.outTime = defaultOut;
        } else {
          next.inTime = '';
          next.outTime = '';
        }
      }
      return { ...prev, [userID]: next };
    });

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = sheet?.data ?? [];
    if (!term) return list;
    return list.filter((row) =>
      [row.fullName, row.employeeCode, row.designation, row.department]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [sheet, search]);

  const counts = useMemo(() => {
    const result = Object.fromEntries(ATTENDANCE_STATUSES.map((status) => [status, 0])) as Record<AttendanceStatus, number>;
    let unmarked = 0;
    for (const entry of Object.values(draft)) {
      if (entry.status) result[entry.status] += 1;
      else unmarked += 1;
    }
    return { ...result, unmarked };
  }, [draft]);

  const markUnmarked = () => {
    const targets = rows.filter((row) => !draft[row.userID]?.status);
    if (!targets.length) {
      showNotification('Attendance', 'Everyone shown is already marked.', 'info');
      return;
    }
    setDraft((prev) => {
      const next = { ...prev };
      for (const row of targets) {
        const status: AttendanceStatus = row.isWeeklyOff ? 'Week Off' : bulkStatus;
        const timed = TIMED_STATUSES.includes(status);
        next[row.userID] = {
          ...next[row.userID],
          status,
          inTime: timed ? defaultIn : '',
          outTime: timed && status !== 'Half Day' ? defaultOut : '',
        };
      }
      return next;
    });
  };

  const save = async () => {
    if (!sheet || !changedIds.length) return;
    for (const id of changedIds) {
      const entry = draft[id];
      const minutes = minutesBetween(entry.inTime, entry.outTime);
      if (entry.inTime && entry.outTime && minutes === null) {
        const name = sheet.data.find((row) => row.userID === id)?.fullName ?? `#${id}`;
        showNotification('Check times', `${name}: out time must be after in time.`, 'warning');
        return;
      }
    }
    setSaving(true);
    try {
      const result = await attendanceApi.saveDaily(
        sheet.date,
        changedIds.map((id) => draft[id])
      );
      showNotification(
        'Attendance saved',
        `${result.saved} marked${result.cleared ? `, ${result.cleared} cleared` : ''} for ${longDate(sheet.date)}.`,
        'success'
      );
      await load(sheet.date);
    } catch (err: unknown) {
      showNotification('Save failed', getApiMessage(err, 'Unable to save attendance.'), 'danger');
    } finally {
      setSaving(false);
    }
  };

  const isToday = date === localToday();

  return (
    <div className="emp-list-page att-page">
      <PageHeader
        title="Attendance Entry"
        description="Mark daily attendance for every employee — status, in/out time and remarks."
        icon={CalendarCheck}
        actions={
          <button type="button" className="btn btn-outline-primary rpt-btn" onClick={() => navigate(LIST_PATH)}>
            <ClipboardCheck size={15} />
            Attendance List
          </button>
        }
      />

      <ReportCard title="Date & Filters" icon={ListFilter}>
        {error ? (
          <AlertBanner tone="danger" title="Unable to load attendance">
            {error}
          </AlertBanner>
        ) : null}
        <div className="row g-3 align-items-end">
          <div className="col-xl-4 col-md-6">
            <label className="form-label" htmlFor="att-date">Attendance Date</label>
            <div className="att-date-nav">
              <button type="button" className="btn btn-light sec-icon-btn" title="Previous day" aria-label="Previous day" onClick={() => goTo(shiftDate(date, -1))}>
                <ChevronLeft size={16} />
              </button>
              <input
                id="att-date"
                type="date"
                className="form-control"
                value={date}
                max={localToday()}
                onChange={(event) => event.target.value && goTo(event.target.value)}
              />
              <button
                type="button"
                className="btn btn-light sec-icon-btn"
                title="Next day"
                aria-label="Next day"
                disabled={isToday}
                onClick={() => goTo(shiftDate(date, 1))}
              >
                <ChevronRight size={16} />
              </button>
              {!isToday ? (
                <button type="button" className="btn btn-link btn-sm" onClick={() => goTo(localToday())}>
                  Today
                </button>
              ) : null}
            </div>
          </div>
          <BranchDepartmentFilters
            branches={branches}
            departments={departments}
            branchId={branchId}
            department={department}
            onBranch={setBranchId}
            onDepartment={setDepartment}
            col="col-xl-3 col-md-6 col-sm-6"
          />
          <div className="col-xl-2 col-md-6">
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary w-100" onClick={applyFilters} disabled={loading}>
              {loading ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Search size={15} />}
              Load
            </button>
          </div>
        </div>
      </ReportCard>

      <div className="rpt-stats">
        <ReportStat label="Employees" value={sheet?.summary.employees ?? 0} tone="primary" />
        <ReportStat label="Present (incl. late / OD)" value={counts.Present + counts.Late + counts['On Duty']} tone="success" />
        <ReportStat label="Half Day" value={counts['Half Day']} />
        <ReportStat label="Absent" value={counts.Absent} tone="warning" />
        <ReportStat label="Leave" value={counts.Leave} />
        <ReportStat label="Week Off / Holiday" value={counts['Week Off'] + counts.Holiday} />
        <ReportStat label="Not Marked" value={counts.unmarked} tone="warning" />
      </div>

      <ReportCard
        title={sheet ? longDate(sheet.date) : 'Attendance'}
        subtitle="Click a status for each employee. In/out times fill automatically and can be changed."
        icon={Clock}
      >
        <div className="att-bulk">
          <div className="att-bulk-group">
            <label htmlFor="att-bulk-status">Mark all not-marked as</label>
            <select id="att-bulk-status" className="form-select form-select-sm" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as AttendanceStatus)}>
              {ATTENDANCE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-outline-primary btn-sm rpt-btn" onClick={markUnmarked} disabled={loading || !rows.length}>
              <Wand2 size={14} />
              Apply
            </button>
          </div>
          <div className="att-bulk-group">
            <label htmlFor="att-default-in">Default in / out</label>
            <input id="att-default-in" type="time" className="form-control form-control-sm" value={defaultIn} onChange={(event) => setDefaultIn(event.target.value)} />
            <input aria-label="Default out time" type="time" className="form-control form-control-sm" value={defaultOut} onChange={(event) => setDefaultOut(event.target.value)} />
          </div>
          <input
            type="search"
            className="form-control form-control-sm att-bulk-search"
            placeholder="Find employee…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Find employee"
          />
        </div>

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle att-entry-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Employee</th>
                <th>Status</th>
                <th>In</th>
                <th>Out</th>
                <th>Hours</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState
                colSpan={7}
                loading={loading}
                empty={rows.length === 0}
                emptyText={
                  sheet?.data.length
                    ? 'No employee matches the search.'
                    : 'No active employees for this date. Register employees under HR Management → Employee Management.'
                }
              />
              {!loading
                ? rows.map((row, index) => {
                    const entry = draft[row.userID];
                    if (!entry) return null;
                    const timed = TIMED_STATUSES.includes(entry.status as AttendanceStatus);
                    const changed = !sameEntry(entry, baseline[row.userID]);
                    return (
                      <tr key={row.userID} className={changed ? 'att-row--changed' : undefined}>
                        <td>{index + 1}</td>
                        <td className="att-employee">
                          <span className="fw-semibold">{row.fullName || '—'}</span>
                          {row.isWeeklyOff ? <span className="sec-pill sec-pill--muted ms-2">Weekly off</span> : null}
                          <span className="sec-sub">
                            <span className="sec-code">{row.employeeCode || `ID-${row.userID}`}</span>
                            {[row.designation, row.department].filter(Boolean).length
                              ? ` · ${[row.designation, row.department].filter(Boolean).join(', ')}`
                              : ''}
                          </span>
                        </td>
                        <td>
                          <div className="att-status-picker" role="radiogroup" aria-label={`Status for ${row.fullName}`}>
                            {ATTENDANCE_STATUSES.map((status) => (
                              <button
                                key={status}
                                type="button"
                                role="radio"
                                aria-checked={entry.status === status}
                                title={status}
                                className={`att-code att-code--${STATUS_META[status].tone}${entry.status === status ? ' is-on' : ''}`}
                                onClick={() => setEntry(row.userID, { status: entry.status === status ? '' : status })}
                              >
                                {STATUS_META[status].code}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td>
                          <input
                            type="time"
                            className="form-control form-control-sm att-time"
                            aria-label="In time"
                            value={entry.inTime}
                            disabled={!timed}
                            onChange={(event) => setEntry(row.userID, { inTime: event.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            type="time"
                            className="form-control form-control-sm att-time"
                            aria-label="Out time"
                            value={entry.outTime}
                            disabled={!timed}
                            onChange={(event) => setEntry(row.userID, { outTime: event.target.value })}
                          />
                        </td>
                        <td className="text-nowrap">{timed ? hoursLabel(minutesBetween(entry.inTime, entry.outTime)) : '—'}</td>
                        <td>
                          <input
                            className="form-control form-control-sm att-remarks"
                            aria-label="Remarks"
                            maxLength={255}
                            value={entry.remarks}
                            placeholder="Optional"
                            onChange={(event) => setEntry(row.userID, { remarks: event.target.value })}
                          />
                        </td>
                      </tr>
                    );
                  })
                : null}
            </tbody>
          </table>
        </div>

        <div className="att-savebar">
          <span className={changedIds.length ? 'text-warning fw-semibold' : 'text-muted'}>
            {changedIds.length ? `${changedIds.length} unsaved change${changedIds.length > 1 ? 's' : ''}` : 'All changes saved'}
          </span>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-light rpt-btn" disabled={!changedIds.length || saving} onClick={() => setDraft(baseline)}>
              <RotateCcw size={15} />
              Discard
            </button>
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={!changedIds.length || saving} onClick={save}>
              {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Save size={15} />}
              Save Attendance
            </button>
          </div>
        </div>
      </ReportCard>
    </div>
  );
}
