/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the designation service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the DesignationStatus type.
*/
export type DesignationStatus = 'Active' | 'Inactive';

/*
 * This function is used to define the DesignationRecord type.
*/
export type DesignationRecord = {
  designationId: number;
  designationCode: string;
  designationName: string;
  shortName: string | null;
  departmentId: number;
  departmentName: string | null;
  departmentCode: string | null;
  reportingDesignationId: number | null;
  reportingDesignationName: string | null;
  reportingDesignationCode: string | null;
  jobLevel: string | null;
  description: string | null;
  status: DesignationStatus;
  employeeCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

/*
 * This function is used to define the DesignationFormValues type.
*/
export type DesignationFormValues = {
  designationCode: string;
  designationName: string;
  shortName: string;
  departmentId: string;
  reportingDesignationId: string;
  jobLevel: string;
  description: string;
  status: DesignationStatus;
};

/*
 * This function is used to define the emptyDesignationForm type.
*/
export const emptyDesignationForm = (): DesignationFormValues => ({
  designationCode: '',
  designationName: '',
  shortName: '',
  departmentId: '',
  reportingDesignationId: '',
  jobLevel: '',
  description: '',
  status: 'Active',
});

export const designationApi = {
  list: (options: { page?: number; pageSize?: number; search?: string; status?: string } = {}) =>
    api
      .get('/designations', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: DesignationRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (designationId: number) =>
    api
      .get(`/designations/${designationId}`)
      .then((response) => unwrapApiData<DesignationRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/designations', payload)
      .then((response) => unwrapApiData<{ designationId: number }>(response.data)),

  update: (designationId: number, payload: Record<string, unknown>) =>
    api
      .put(`/designations/${designationId}`, payload)
      .then((response) => unwrapApiData<{ designationId: number }>(response.data)),

  deactivate: (designationId: number) =>
    api
      .patch(`/designations/${designationId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ designationId: number; status: DesignationStatus }>(response.data)
      ),

  remove: (designationId: number) =>
    api
      .delete(`/designations/${designationId}`)
      .then((response) => unwrapApiData(response.data)),
};
