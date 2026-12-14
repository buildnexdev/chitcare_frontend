/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the area service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AreaStatus type.
*/
export type AreaStatus = 'Active' | 'Inactive';

/*
 * This function is used to define the AreaRecord type.
*/
export type AreaRecord = {
  areaId: number;
  areaCode: string;
  areaName: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  state: string;
  district: string;
  taluk: string | null;
  city: string | null;
  pincode: string | null;
  description: string | null;
  assignedAgentId: number | null;
  assignedAgentName: string | null;
  routeId: number | null;
  routeName: string | null;
  routeCode: string | null;
  status: AreaStatus;
  memberCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

/*
 * This function is used to define the AreaRouteOption type.
*/
export type AreaRouteOption = {
  routeId: number;
  routeCode: string;
  routeName: string;
  branchId: number | null;
};

/*
 * This function is used to define the AreaFormValues type.
*/
export type AreaFormValues = {
  areaCode: string;
  areaName: string;
  branchId: string;
  state: string;
  district: string;
  taluk: string;
  city: string;
  pincode: string;
  description: string;
  assignedAgentId: string;
  routeId: string;
  status: AreaStatus;
};

/*
 * This function is used to define the emptyAreaForm type.
*/
export const emptyAreaForm = (): AreaFormValues => ({
  areaCode: '',
  areaName: '',
  branchId: '',
  state: '',
  district: '',
  taluk: '',
  city: '',
  pincode: '',
  description: '',
  assignedAgentId: '',
  routeId: '',
  status: 'Active',
});

export const areaApi = {
  list: (options: { page?: number; pageSize?: number; search?: string; status?: string } = {}) =>
    api
      .get('/areas', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: AreaRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  routeOptions: (branchId?: number) =>
    api
      .get('/areas/route-options', { params: branchId ? { branchId } : undefined })
      .then((response) => unwrapApiData<{ data: AreaRouteOption[] }>(response.data)),

  get: (areaId: number) =>
    api.get(`/areas/${areaId}`).then((response) => unwrapApiData<AreaRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/areas', payload)
      .then((response) => unwrapApiData<{ areaId: number }>(response.data)),

  update: (areaId: number, payload: Record<string, unknown>) =>
    api
      .put(`/areas/${areaId}`, payload)
      .then((response) => unwrapApiData<{ areaId: number }>(response.data)),

  deactivate: (areaId: number) =>
    api
      .patch(`/areas/${areaId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ areaId: number; status: AreaStatus }>(response.data)
      ),

  remove: (areaId: number) =>
    api.delete(`/areas/${areaId}`).then((response) => unwrapApiData(response.data)),
};
