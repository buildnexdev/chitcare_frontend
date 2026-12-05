import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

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
    api
      .get('/employees', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: EmployeeListItem[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (userID: number) =>
    api.get(`/employees/${userID}`).then((response) => unwrapApiData(response.data)),

  create: (formData: FormData) =>
    api
      .post('/employees', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => unwrapApiData<{ userID: number }>(response.data)),

  remove: (userID: number) =>
    api.delete(`/employees/${userID}`).then((response) => unwrapApiData(response.data)),
};
