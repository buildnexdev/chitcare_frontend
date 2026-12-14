/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the attendance service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const ATTENDANCE_STATUSES = [
  'Present',
  'Late',
  'Half Day',
  'Absent',
  'Leave',
  'On Duty',
  'Week Off',
  'Holiday',
] as const;

/*
 * This function is used to define the AttendanceStatus type.
*/
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

/*
 * This function is used to define the StatusCounts type.
*/
export type StatusCounts = Record<AttendanceStatus, number>;

/*
 * This function is used to define the AttendanceFilters type.
*/
export type AttendanceFilters = {
  branchId?: string;
  department?: string;
  search?: string;
};

/*
 * This function is used to define the DailyRow type.
*/
export type DailyRow = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  shiftName: string | null;
  weeklyOff: string | null;
  isWeeklyOff: boolean;
  record: {
    attendanceID: number;
    status: AttendanceStatus;
    inTime: string | null;
    outTime: string | null;
    workMinutes: number | null;
    remarks: string | null;
    markedAt: string | null;
  } | null;
};

/*
 * This function is used to define the DailySheet type.
*/
export type DailySheet = {
  date: string;
  isFuture: boolean;
  data: DailyRow[];
  summary: { employees: number; marked: number; counts: StatusCounts };
};

/*
 * This function is used to define the DailyEntry type.
*/
export type DailyEntry = {
  userID: number;
  status: AttendanceStatus | '';
  inTime: string;
  outTime: string;
  remarks: string;
};

/*
 * This function is used to define the AttendanceRecord type.
*/
export type AttendanceRecord = {
  attendanceID: number;
  userID: number;
  attendanceDate: string;
  status: AttendanceStatus;
  inTime: string | null;
  outTime: string | null;
  workMinutes: number | null;
  remarks: string | null;
  markedAt: string | null;
  markedByName: string | null;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
};

/*
 * This function is used to define the RecordsResult type.
*/
export type RecordsResult = {
  from: string;
  to: string;
  page: number;
  pageSize: number;
  total: number;
  allTotal: number;
  counts: StatusCounts;
  data: AttendanceRecord[];
};

/*
 * This function is used to define the SummaryRow type.
*/
export type SummaryRow = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  employeeStatus: string;
  days: Array<AttendanceStatus | null>;
  counts: StatusCounts;
  marked: number;
  unmarked: number;
  payableDays: number;
  workHours: number;
  attendancePercent: number | null;
};

/*
 * This function is used to define the SummaryResult type.
*/
export type SummaryResult = {
  month: string;
  daysInMonth: number;
  lastCountedDay: number;
  weekdays: string[];
  data: SummaryRow[];
  summary: {
    employees: number;
    totals: StatusCounts;
    unmarked: number;
    averageAttendance: number | null;
  };
};

/*
 * This function is used to define the clean type.
*/
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const attendanceApi = {
  lookups: () =>
    api
      .get('/attendance/lookups')
      .then((response) => unwrapApiData<{ statuses: AttendanceStatus[]; departments: string[] }>(response.data)),

  daily: (date: string, filters: AttendanceFilters = {}) =>
    api
      .get('/attendance/daily', { params: clean({ date, ...filters }) })
      .then((response) => unwrapApiData<DailySheet>(response.data)),

  saveDaily: (date: string, entries: DailyEntry[]) =>
    api
      .post('/attendance/daily', { date, entries })
      .then((response) => unwrapApiData<{ date: string; saved: number; cleared: number }>(response.data)),

  records: (params: AttendanceFilters & { from: string; to: string; status?: string; page?: number; pageSize?: number }) =>
    api
      .get('/attendance/records', { params: clean(params) })
      .then((response) => unwrapApiData<RecordsResult>(response.data)),

  updateRecord: (
    attendanceID: number,
    payload: { status: AttendanceStatus; inTime: string; outTime: string; remarks: string }
  ) => api.put(`/attendance/records/${attendanceID}`, payload).then((response) => unwrapApiData(response.data)),

  deleteRecord: (attendanceID: number) =>
    api.delete(`/attendance/records/${attendanceID}`).then((response) => unwrapApiData(response.data)),

  summary: (month: string, filters: AttendanceFilters = {}) =>
    api
      .get('/attendance/summary', { params: clean({ month, ...filters }) })
      .then((response) => unwrapApiData<SummaryResult>(response.data)),
};
