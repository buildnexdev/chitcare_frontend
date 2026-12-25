/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 10/12/2026
 * @description This file contains the service for the access control management.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the PermissionAction type.
*/
export type PermissionAction = {
  permissionId: number;
  actionKey: string;
  actionName: string;
  allowed: boolean;
};

/*
 * This function is used to define the PermissionPage type.
*/
export type PermissionPage = {
  pageKey: string;
  pageName: string;
  path?: string;
  actions: PermissionAction[];
};

/*
 * This function is used to define the PermissionSubModule type.
*/
export type PermissionSubModule = {
  subModuleKey: string;
  subModuleName: string;
  pageCount?: number;
  pages: PermissionPage[];
};

/*
 * This function is used to define the PermissionModule type.
*/
export type PermissionModule = {
  moduleKey: string;
  moduleName: string;
  subModules: PermissionSubModule[];
};

/*
 * This function is used to define the AccessAssignmentRecord type.
*/
export type AccessAssignmentRecord = {
  assignmentId: number;
  userId: number;
  employeeName: string;
  username: string;
  employeeCode: string;
  roleId: number;
  roleName: string;
  roleCode: string;
  branchId: number | null;
  branchName: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  remarks: string;
  status: string;
};

/*
 * This function is used to define the accessControlApi object.
*/
export type EffectiveAccess = {
  unrestricted: boolean;
  roleId: number | null;
  roleName: string | null;
  permissions: Array<{
    permissionId: number;
    moduleKey: string;
    pageKey: string;
    pageName: string;
    path: string;
    actionKey: string;
  }>;
};

export const accessControlApi = {
  getMyAccess: () =>
    api.get('/access-control/me').then((response) => unwrapApiData<EffectiveAccess>(response.data)),

  getMatrix: (roleId?: number) =>
    api
      .get('/access-control/matrix', { params: { roleId: roleId || undefined } })
      .then(
        (response) =>
          unwrapApiData<{
            roles: Array<{ roleId: number; roleCode: string; roleName: string; isActive: boolean }>;
            tree: PermissionModule[];
            selectedRoleId: number | null;
          }>(response.data)
      ),

  saveMatrix: (roleId: number, permissionIds: number[]) =>
    api
      .put(`/access-control/matrix/${roleId}`, { permissionIds })
      .then((response) => unwrapApiData(response.data)),

  listAssignments: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/access-control/assignments', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: AccessAssignmentRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  assignmentLookups: () =>
    api.get('/access-control/assignments/lookups').then((response) => unwrapApiData(response.data)),

  getAssignment: (assignmentId: number) =>
    api
      .get(`/access-control/assignments/${assignmentId}`)
      .then((response) => unwrapApiData(response.data)),

  createAssignment: (payload: Record<string, unknown>) =>
    api
      .post('/access-control/assignments', payload)
      .then((response) => unwrapApiData<{ assignmentId: number }>(response.data)),

  updateAssignment: (assignmentId: number, payload: Record<string, unknown>) =>
    api
      .put(`/access-control/assignments/${assignmentId}`, payload)
      .then((response) => unwrapApiData<{ assignmentId: number }>(response.data)),

  copyFromRole: (roleId: number) =>
    api
      .post('/access-control/assignments/copy-from-role', { roleId })
      .then((response) => unwrapApiData<{ permissionIds: number[] }>(response.data)),
};
