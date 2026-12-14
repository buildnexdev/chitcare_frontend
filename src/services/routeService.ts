/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the route service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the RouteStatus type.
*/
export type RouteStatus = 'Active' | 'Inactive';

/*
 * This function is used to define the RouteAreaItem type.
*/
export type RouteAreaItem = {
  routeAreaId?: number;
  routeId?: number;
  areaId: number;
  sequenceOrder: number;
  areaCode?: string;
  areaName?: string;
  district?: string | null;
  city?: string | null;
};

/*
 * This function is used to define the RouteRecord type.
*/
export type RouteRecord = {
  routeId: number;
  routeCode: string;
  routeName: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  routeType: string | null;
  assignedAgentId: number | null;
  assignedAgentName: string | null;
  startLocation: string | null;
  endLocation: string | null;
  estimatedDistance: number | null;
  estimatedDuration: number | null;
  description: string | null;
  status: RouteStatus;
  totalAreas: number;
  areas?: RouteAreaItem[];
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

/*
 * This function is used to define the RouteFormValues type.
*/
export type RouteFormValues = {
  routeCode: string;
  routeName: string;
  branchId: string;
  routeType: string;
  assignedAgentId: string;
  startLocation: string;
  endLocation: string;
  estimatedDistance: string;
  estimatedDuration: string;
  description: string;
  status: RouteStatus;
  areaIds: string[];
};

/*
 * This function is used to define the emptyRouteForm type.
*/
export const emptyRouteForm = (): RouteFormValues => ({
  routeCode: '',
  routeName: '',
  branchId: '',
  routeType: '',
  assignedAgentId: '',
  startLocation: '',
  endLocation: '',
  estimatedDistance: '',
  estimatedDuration: '',
  description: '',
  status: 'Active',
  areaIds: [],
});

export const routeApi = {
  list: (options: { page?: number; pageSize?: number; search?: string; status?: string } = {}) =>
    api
      .get('/routes', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: RouteRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (routeId: number) =>
    api.get(`/routes/${routeId}`).then((response) => unwrapApiData<RouteRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/routes', payload)
      .then((response) => unwrapApiData<{ routeId: number }>(response.data)),

  update: (routeId: number, payload: Record<string, unknown>) =>
    api
      .put(`/routes/${routeId}`, payload)
      .then((response) => unwrapApiData<{ routeId: number }>(response.data)),

  deactivate: (routeId: number) =>
    api
      .patch(`/routes/${routeId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ routeId: number; status: RouteStatus }>(response.data)
      ),

  remove: (routeId: number) =>
    api.delete(`/routes/${routeId}`).then((response) => unwrapApiData(response.data)),
};
