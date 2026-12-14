/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr api for the lib.
 */
import api from './api';

export const hrResources = [
  'employees',
  'departments',
  'designations',
  'attendance',
  'shifts',
  'leaves',
  'holidays',
  'payroll',
  'advances',
  'documents',
  'performance',
  'settings',
] as const;

/*
 * This function is used to define the HrResource type.
*/
export type HrResource = (typeof hrResources)[number];

/*
 * This function is used to define the HrRecord type.
*/
export type HrRecord = {
  id: string;
  resource: HrResource;
  status: string | null;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

/*
 * This function is used to define the HrList type.
*/
type HrList = {
  data: HrRecord[];
  page: number;
  pageSize: number;
  total: number;
};

export const hrApi = {
  dashboard: () =>
    api.get('/hr/dashboard').then((response) => response.data as {
      counts: Record<string, Record<string, number>>;
      metrics: Record<string, number>;
      generatedAt: string;
    }),

  list: (
    resource: HrResource,
    options: { page?: number; pageSize?: number; search?: string; status?: string } = {}
  ) =>
    api
      .get(`/hr/${resource}`, { params: options })
      .then((response) => response.data as HrList),

  create: (resource: HrResource, data: Record<string, unknown>) =>
    api.post(`/hr/${resource}`, data).then((response) => response.data as {
      id: string;
      data: Record<string, unknown>;
    }),

  update: (resource: HrResource, id: string, data: Record<string, unknown>) =>
    api.put(`/hr/${resource}/${id}`, data).then((response) => response.data as {
      id: string;
      data: Record<string, unknown>;
    }),

  remove: (resource: HrResource, id: string) =>
    api.delete(`/hr/${resource}/${id}`).then((response) => response.data as { success: boolean }),
};
