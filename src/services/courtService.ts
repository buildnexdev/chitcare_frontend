/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the CourtRecord type.
*/
export type CourtRecord = {
  courtId: number;
  courtCode: string;
  courtName: string;
  courtShort: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  cityId: number | null;
  cityName: string | null;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the CourtFormValues type.
*/
export type CourtFormValues = {
  courtCode: string;
  courtName: string;
  courtShort: string;
  branchId: string;
  cityId: string;
  cityName: string;
  status: string;
};

/*
 * This function is used to define the emptyCourtForm type.
*/
export const emptyCourtForm = (): CourtFormValues => ({
  courtCode: '',
  courtName: '',
  courtShort: '',
  branchId: '',
  cityId: '',
  cityName: '',
  status: 'Active',
});

/*
 * This function is used to define the CourtListParams type.
*/
export type CourtListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  cityId?: number;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
};

export const courtApi = {
  list: (params: CourtListParams = {}) =>
    api
      .get('/suite-file/courts', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: CourtRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (courtId: number) =>
    api
      .get(`/suite-file/courts/${courtId}`)
      .then((response) => unwrapApiData<CourtRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/suite-file/courts', payload)
      .then((response) =>
        unwrapApiData<{ courtId: number; courtCode: string }>(response.data)
      ),

  update: (courtId: number, payload: Record<string, unknown>) =>
    api
      .put(`/suite-file/courts/${courtId}`, payload)
      .then((response) => unwrapApiData<{ courtId: number }>(response.data)),

  toggleStatus: (courtId: number) =>
    api
      .patch(`/suite-file/courts/${courtId}/status`)
      .then((response) => unwrapApiData<{ courtId: number; status: string }>(response.data)),

  activate: (courtId: number) => courtApi.toggleStatus(courtId),

  deactivate: (courtId: number) => courtApi.toggleStatus(courtId),

  remove: (courtId: number) =>
    api
      .delete(`/suite-file/courts/${courtId}`)
      .then((response) => unwrapApiData<{ courtId: number }>(response.data)),
};