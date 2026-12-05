import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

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

export type HrResource = (typeof hrResources)[number];

export type HrRecord = {
  id: string;
  resource: HrResource;
  status: string | null;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

type HrList = {
  data: HrRecord[];
  page: number;
  pageSize: number;
  total: number;
};

export const hrApi = {
  dashboard: () =>
    api.get('/hr/dashboard').then(
      (response) =>
        unwrapApiData<{
          counts: Record<string, Record<string, number>>;
          metrics: Record<string, number>;
          generatedAt: string;
        }>(response.data)
    ),

  list: (
    resource: HrResource,
    options: { page?: number; pageSize?: number; search?: string; status?: string } = {}
  ) =>
    api
      .get(`/hr/${resource}`, { params: options })
      .then((response) => unwrapApiData<HrList>(response.data)),

  create: (resource: HrResource, data: Record<string, unknown>) =>
    api
      .post(`/hr/${resource}`, data)
      .then((response) => unwrapApiData<{ id: string; data: Record<string, unknown> }>(response.data)),

  update: (resource: HrResource, id: string, data: Record<string, unknown>) =>
    api
      .put(`/hr/${resource}/${id}`, data)
      .then((response) => unwrapApiData<{ id: string; data: Record<string, unknown> }>(response.data)),

  remove: (resource: HrResource, id: string) =>
    api.delete(`/hr/${resource}/${id}`).then((response) => unwrapApiData(response.data)),
};
