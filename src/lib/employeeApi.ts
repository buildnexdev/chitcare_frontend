import api from './api';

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
