/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the report footer service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ReportFooterRecord type.
*/
export type ReportFooterRecord = {
  footerId: number;
  column1: string;
  column2: string;
  column3: string;
  column4: string;
  column5: string;
  column6: string;
  status: 'Active' | 'Cancelled';
};

/*
 * This function is used to define the ReportFooterFormValues type.
*/
export type ReportFooterFormValues = {
  column1: string;
  column2: string;
  column3: string;
  column4: string;
  column5: string;
  column6: string;
};

/*
 * This function is used to define the emptyReportFooterForm type.
*/
export const emptyReportFooterForm = (): ReportFooterFormValues => ({
  column1: '',
  column2: '',
  column3: '',
  column4: '',
  column5: '',
  column6: '',
});

export const reportFooterApi = {
  list: (options: { page?: number; pageSize?: number } = {}) =>
    api.get('/report-footers', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: ReportFooterRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  get: (footerId: number) =>
    api
      .get(`/report-footers/${footerId}`)
      .then((response) => unwrapApiData<ReportFooterRecord>(response.data)),

  create: (payload: ReportFooterFormValues) =>
    api
      .post('/report-footers', payload)
      .then((response) => unwrapApiData<{ footerId: number }>(response.data)),

  update: (footerId: number, payload: ReportFooterFormValues) =>
    api
      .put(`/report-footers/${footerId}`, payload)
      .then((response) => unwrapApiData<{ footerId: number }>(response.data)),

  remove: (footerId: number) =>
    api
      .delete(`/report-footers/${footerId}`)
      .then((response) => unwrapApiData<{ footerId: number; status: string }>(response.data)),
};