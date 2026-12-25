/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the staff tr book service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the StaffTRBookEntryRecord type.
*/
export type StaffTRBookEntryRecord = {
  entryId: number;
  bookSeries: string;
  bookNo: number;
  fromNo: number;
  toNo: number;
  status: string;
  isIssued?: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  createdBy?: number | null;
};

/*
 * This function is used to define the StaffTRBookIssueRecord type.
*/
export type StaffTRBookIssueRecord = {
  issueId: number;
  entryId: number;
  bookSeries: string;
  bookNo: number;
  fromNo: number | null;
  toNo: number | null;
  allottedDate: string;
  allottedToUserId: number | null;
  allottedToStaffId: number | null;
  allottedToName: string | null;
  status: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  createdBy?: number | null;
};

/*
 * This function is used to define the StaffTRBookLookupItem type.
*/
export type StaffTRBookLookupItem = {
  entryId: number;
  bookSeries: string;
  bookNo: number;
  fromNo: number;
  toNo: number;
  status: string;
};

/*
 * This function is used to define the StaffTRBookEntryValues type.
*/
export type StaffTRBookEntryValues = {
  bookSeries: string;
  bookNo: string;
  fromNo: string;
  toNo: string;
};

/*
 * This function is used to define the StaffTRBookIssueValues type.
*/
export type StaffTRBookIssueValues = {
  bookSeries: string;
  entryId: string;
  bookNo: string;
  allottedDate: string;
  allottedToUserId: string;
  allottedToStaffId: string;
};

export type StaffTRBookStaffOption = {
  staffId: number;
  staffCode: string;
  namePrefix: string;
  staffName: string;
  userId: number | null;
};

/*
 * This function is used to define the emptyStaffTRBookEntry type.
*/
export const emptyStaffTRBookEntry = (): StaffTRBookEntryValues => ({
  bookSeries: '',
  bookNo: '',
  fromNo: '',
  toNo: '',
});

/*
 * This function is used to define the emptyStaffTRBookIssue type.
*/
export const emptyStaffTRBookIssue = (): StaffTRBookIssueValues => ({
  bookSeries: '',
  entryId: '',
  bookNo: '',
  allottedDate: '',
  allottedToUserId: '',
  allottedToStaffId: '',
});

/*
 * This function is used to define the buildStaffTRBookEntryPayload type.
*/
export const buildStaffTRBookEntryPayload = (values: StaffTRBookEntryValues) => ({
  bookSeries: values.bookSeries.trim(),
  bookNo: Number(values.bookNo),
  fromNo: Number(values.fromNo),
  toNo: Number(values.toNo),
  status: 'Active',
});

/*
 * This function is used to define the buildStaffTRBookIssuePayload type.
*/
export const buildStaffTRBookIssuePayload = (values: StaffTRBookIssueValues) => ({
  entryId: values.entryId ? Number(values.entryId) : undefined,
  bookSeries: values.bookSeries.trim(),
  bookNo: Number(values.bookNo),
  allottedDate: values.allottedDate,
  allottedToUserId: values.allottedToUserId ? Number(values.allottedToUserId) : undefined,
  allottedToStaffId: Number(values.allottedToStaffId),
  status: 'Active',
});

/*
 * This function is used to define the StaffTRBookListFilters type.
*/
export type StaffTRBookListFilters = {
  page?: number;
  pageSize?: number;
  bookSeries?: string;
  search?: string;
  status?: string;
  issue?: string;
};

export const staffTrBookEntryApi = {
  list: (options: StaffTRBookListFilters = {}) =>
    api
      .get('/staff-tr-book-entries', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: StaffTRBookEntryRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (entryId: number) =>
    api
      .get(`/staff-tr-book-entries/${entryId}`)
      .then((response) => unwrapApiData<StaffTRBookEntryRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/staff-tr-book-entries', payload)
      .then((response) => unwrapApiData<{ entryId: number }>(response.data)),

  update: (entryId: number, payload: Record<string, unknown>) =>
    api
      .put(`/staff-tr-book-entries/${entryId}`, payload)
      .then((response) => unwrapApiData<{ entryId: number }>(response.data)),

  remove: (entryId: number) =>
    api.delete(`/staff-tr-book-entries/${entryId}`).then(() => undefined),
};

export const staffTrBookIssueApi = {
  list: (options: StaffTRBookListFilters = {}) =>
    api
      .get('/staff-tr-book-issues', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: StaffTRBookIssueRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (issueId: number) =>
    api
      .get(`/staff-tr-book-issues/${issueId}`)
      .then((response) => unwrapApiData<StaffTRBookIssueRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/staff-tr-book-issues', payload)
      .then((response) => unwrapApiData<{ issueId: number }>(response.data)),

  update: (issueId: number, payload: Record<string, unknown>) =>
    api
      .put(`/staff-tr-book-issues/${issueId}`, payload)
      .then((response) => unwrapApiData<{ issueId: number }>(response.data)),

  remove: (issueId: number) =>
    api.delete(`/staff-tr-book-issues/${issueId}`).then(() => undefined),

  lookupStaff: () =>
    api
      .get('/staff-tr-book-issues/lookups/staff')
      .then((response) => unwrapApiData<{ data: StaffTRBookStaffOption[] }>(response.data))
      .then((data) => data.data ?? []),

  lookupSeries: () =>
    api
      .get('/staff-tr-book-issues/lookups/series')
      .then((response) => unwrapApiData<{ data: string[] }>(response.data))
      .then((data) => data.data ?? []),

  lookupBooks: (bookSeries: string, includeEntryId?: number) =>
    api
      .get('/staff-tr-book-issues/lookups/books', {
        params: {
          bookSeries,
          includeEntryId: includeEntryId || undefined,
        },
      })
      .then((response) =>
        unwrapApiData<{ data: StaffTRBookLookupItem[] }>(response.data)
      )
      .then((data) => data.data ?? []),
};
