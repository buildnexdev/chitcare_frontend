/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee api for the lib.
 */
import api from './api';

/*
 * This function is used to define the EmployeeListItem type.
*/
export type EmployeeListItem = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  email: string | null;
  isActive: number | boolean;
  department: string | null;
  designation: string | null;
  employeeStatus: string | null;
  joiningDate: string | null;
};

export const employeeApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/employees', { params: options }).then(
      (response) =>
        response.data as {
          data: EmployeeListItem[];
          page: number;
          pageSize: number;
          total: number;
        }
    ),

  get: (userID: number) => api.get(`/employees/${userID}`).then((response) => response.data),

  create: (formData: FormData) =>
    api
      .post('/employees', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => response.data as { success: boolean; userID: number }),

  remove: (userID: number) =>
    api.delete(`/employees/${userID}`).then((response) => response.data as { success: boolean }),
};
