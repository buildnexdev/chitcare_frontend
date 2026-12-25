/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the attendance shared for the hr attendance.
 */
import { useEffect, useState } from 'react';
import { attendanceApi, type AttendanceStatus } from '../../../services/attendanceService';
import { branchApi, type BranchRecord } from '../../../services/branchService';

export const ENTRY_PATH = '/hr/attendance/attendance-entry';
export const LIST_PATH = '/hr/attendance/attendance-list';
export const SUMMARY_PATH = '/hr/attendance/attendance-summary';

export const STATUS_META: Record<AttendanceStatus, { code: string; tone: string }> = {
  Present: { code: 'P', tone: 'present' },
  Late: { code: 'LT', tone: 'late' },
  'Half Day': { code: 'HD', tone: 'half' },
  Absent: { code: 'A', tone: 'absent' },
  Leave: { code: 'LV', tone: 'leave' },
  'On Duty': { code: 'OD', tone: 'duty' },
  'Week Off': { code: 'WO', tone: 'off' },
  Holiday: { code: 'HO', tone: 'holiday' },
};

export const TIMED_STATUSES: AttendanceStatus[] = ['Present', 'Late', 'Half Day', 'On Duty'];

/*
 * This function is used to define the localToday type.
*/
export const localToday = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/*
 * This function is used to define the shiftDate type.
*/
export const shiftDate = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/*
 * This function is used to define the weekdayLabel type.
*/
export const weekdayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });

/*
 * This function is used to define the longDate type.
*/
export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

/*
 * This function is used to define the monthLabel type.
*/
export const monthLabel = (month: string) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(year, index - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

/*
 * This function is used to define the minutesBetween type.
*/
export const minutesBetween = (inTime: string, outTime: string) => {
  if (!inTime || !outTime) return null;
  const toMin = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const diff = toMin(outTime) - toMin(inTime);
  return diff > 0 ? diff : null;
};

/*
 * This function is used to define the hoursLabel type.
*/
export const hoursLabel = (minutes: number | null | undefined) => {
  if (!minutes) return '—';
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};

/*
 * This function is used to define the StatusBadge type.
*/
export function StatusBadge({ status }: { status: AttendanceStatus | null | undefined }) {
  if (!status) return <span className="att-badge att-badge--none">Not marked</span>;
  return <span className={`att-badge att-badge--${STATUS_META[status].tone}`}>{status}</span>;
}

/*
 * This function is used to define the StatusLegend type.
*/
export function StatusLegend() {
  return (
    <div className="att-legend" aria-label="Status codes">
      {(Object.keys(STATUS_META) as AttendanceStatus[]).map((status) => (
        <span key={status} className="att-legend-item">
          <span className={`att-code att-code--${STATUS_META[status].tone}`}>{STATUS_META[status].code}</span>
          {status}
        </span>
      ))}
    </div>
  );
}

/** Branch list and department names for the attendance filters. */
export function useAttendanceLookups() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  useEffect(() => {
    branchApi
      .list({ page: 1, pageSize: 200 })
      .then((response) => setBranches(response.data ?? []))
      .catch(() => setBranches([]));
    attendanceApi
      .lookups()
      .then((response) => setDepartments(response.departments ?? []))
      .catch(() => setDepartments([]));
  }, []);
  return { branches, departments };
}

/*
 * This function is used to define the BranchDepartmentFilters type.
*/
export function BranchDepartmentFilters({
  branches,
  departments,
  branchId,
  department,
  onBranch,
  onDepartment,
  col = 'col-xl-3 col-md-4 col-sm-6',
  compact = false,
}: {
  branches: BranchRecord[];
  departments: string[];
  branchId: string;
  department: string;
  onBranch: (value: string) => void;
  onDepartment: (value: string) => void;
  col?: string;
  compact?: boolean;
}) {
  const branchSelect = (
    <select id="att-branch" className="form-select" value={branchId} onChange={(event) => onBranch(event.target.value)}>
      <option value="">All branches</option>
      {branches.map((branch) => (
        <option key={branch.branchID} value={String(branch.branchID)}>
          {branch.branchName}
        </option>
      ))}
    </select>
  );
  const departmentSelect = (
    <select id="att-department" className="form-select" value={department} onChange={(event) => onDepartment(event.target.value)}>
      <option value="">All departments</option>
      {departments.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );

  if (compact) {
    return (
      <>
        <label>
          <span>Branch</span>
          {branchSelect}
        </label>
        <label>
          <span>Department</span>
          {departmentSelect}
        </label>
      </>
    );
  }

  return (
    <>
      <div className={col}>
        <label className="form-label" htmlFor="att-branch">Branch</label>
        {branchSelect}
      </div>
      <div className={col}>
        <label className="form-label" htmlFor="att-department">Department</label>
        {departmentSelect}
      </div>
    </>
  );
}
