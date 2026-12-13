import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type DepartmentStatus = 'Active' | 'Inactive';

export type DepartmentRecord = {
  departmentId: number;
  departmentCode: string;
  departmentName: string;
  shortName: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  departmentHeadId: number | null;
  departmentHeadName: string | null;
  description: string | null;
  status: DepartmentStatus;
  employeeCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type DepartmentFormValues = {
  departmentCode: string;
  departmentName: string;
  shortName: string;
  branchId: string;
  departmentHeadId: string;
  description: string;
  status: DepartmentStatus;
};

export const emptyDepartmentForm = (): DepartmentFormValues => ({
  departmentCode: '',
  departmentName: '',
  shortName: '',
  branchId: '',
  departmentHeadId: '',
  description: '',
  status: 'Active',
});

export const departmentApi = {
  list: (options: { page?: number; pageSize?: number; search?: string; status?: string } = {}) =>
    api
      .get('/departments', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: DepartmentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  nextCode: () =>
    api.get('/departments/next-code').then((response) => unwrapApiData<{ code: string }>(response.data)),

  get: (departmentId: number) =>
    api
      .get(`/departments/${departmentId}`)
      .then((response) => unwrapApiData<DepartmentRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/departments', payload)
      .then((response) => unwrapApiData<{ departmentId: number }>(response.data)),

  update: (departmentId: number, payload: Record<string, unknown>) =>
    api
      .put(`/departments/${departmentId}`, payload)
      .then((response) => unwrapApiData<{ departmentId: number }>(response.data)),

  deactivate: (departmentId: number) =>
    api
      .patch(`/departments/${departmentId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ departmentId: number; status: DepartmentStatus }>(response.data)
      ),

  remove: (departmentId: number) =>
    api
      .delete(`/departments/${departmentId}`)
      .then((response) => unwrapApiData(response.data)),
};
