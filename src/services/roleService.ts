import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type RoleRecord = {
  roleID: number;
  roleCode: string;
  roleName: string;
  description?: string;
  isActive: boolean;
  createdBy?: number | null;
  updatedBy?: number | null;
  createdByName?: string | null;
  updatedByName?: string | null;
};

export type RoleFormValues = {
  roleCode: string;
  roleName: string;
  description: string;
  isActive: boolean;
};

export const emptyRoleForm = (): RoleFormValues => ({
  roleCode: '',
  roleName: '',
  description: '',
  isActive: true,
});

export const roleApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/roles', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: RoleRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/roles', payload)
      .then((response) => unwrapApiData<{ roleID: number }>(response.data)),

  update: (roleID: number, payload: Record<string, unknown>) =>
    api
      .put(`/roles/${roleID}`, payload)
      .then((response) => unwrapApiData<{ roleID: number }>(response.data)),

  activate: (roleID: number) =>
    api
      .patch(`/roles/${roleID}/activate`)
      .then((response) => unwrapApiData<{ roleID: number; isActive: boolean }>(response.data)),

  deactivate: (roleID: number) =>
    api
      .patch(`/roles/${roleID}/deactivate`)
      .then((response) => unwrapApiData<{ roleID: number; isActive: boolean }>(response.data)),

  remove: (roleID: number) =>
    api.delete(`/roles/${roleID}`).then((response) => unwrapApiData(response.data)),
};
