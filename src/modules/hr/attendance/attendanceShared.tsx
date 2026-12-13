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

export const localToday = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const shiftDate = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const weekdayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });

export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export const monthLabel = (month: string) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(year, index - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

export const minutesBetween = (inTime: string, outTime: string) => {
  if (!inTime || !outTime) return null;
  const toMin = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const diff = toMin(outTime) - toMin(inTime);
  return diff > 0 ? diff : null;
};

export const hoursLabel = (minutes: number | null | undefined) => {
  if (!minutes) return '—';
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};

export function StatusBadge({ status }: { status: AttendanceStatus | null | undefined }) {
  if (!status) return <span className="att-badge att-badge--none">Not marked</span>;
  return <span className={`att-badge att-badge--${STATUS_META[status].tone}`}>{status}</span>;
}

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

export function BranchDepartmentFilters({
  branches,
  departments,
  branchId,
  department,
  onBranch,
  onDepartment,
  col = 'col-xl-3 col-md-4 col-sm-6',
}: {
  branches: BranchRecord[];
  departments: string[];
  branchId: string;
  department: string;
  onBranch: (value: string) => void;
  onDepartment: (value: string) => void;
  col?: string;
}) {
  return (
    <>
      <div className={col}>
        <label className="form-label" htmlFor="att-branch">Branch</label>
        <select id="att-branch" className="form-select" value={branchId} onChange={(event) => onBranch(event.target.value)}>
          <option value="">All branches</option>
          {branches.map((branch) => (
            <option key={branch.branchID} value={String(branch.branchID)}>
              {branch.branchName}
            </option>
          ))}
        </select>
      </div>
      <div className={col}>
        <label className="form-label" htmlFor="att-department">Department</label>
        <select id="att-department" className="form-select" value={department} onChange={(event) => onDepartment(event.target.value)}>
          <option value="">All departments</option>
          {departments.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
