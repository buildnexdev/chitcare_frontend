/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the role api for the lib.
 */
import api from './api';

/*
 * This function is used to define the RoleRecord type.
*/
export type RoleRecord = {
  roleID: number;
  roleCode: string;
  roleName: string;
  isActive: boolean;
};

/*
 * This function is used to define the RoleFormValues type.
*/
export type RoleFormValues = {
  roleCode: string;
  roleName: string;
};

/*
 * This function is used to define the emptyRoleForm type.
*/
export const emptyRoleForm = (): RoleFormValues => ({
  roleCode: '',
  roleName: '',
});

export const roleApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/roles', { params: options }).then(
      (response) =>
        response.data as {
          data: RoleRecord[];
          page: number;
          pageSize: number;
          total: number;
        }
    ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/roles', payload)
      .then((response) => response.data as { success: boolean; roleID: number }),

  update: (roleID: number, payload: Record<string, unknown>) =>
    api
      .put(`/roles/${roleID}`, payload)
      .then((response) => response.data as { success: boolean; roleID: number }),

  remove: (roleID: number) =>
    api.delete(`/roles/${roleID}`).then((response) => response.data as { success: boolean }),
};
