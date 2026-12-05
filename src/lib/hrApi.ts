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
