import api from './api';

export type BranchRecord = {
  branchID: number;
  branchCode: string;
  branchName: string;
  branchPhoneNumber: string | null;
  branchMailId: string | null;
  branchAddressLine1: string | null;
  branchAddressLine2: string | null;
  branchPincode: string | null;
  branchCity: string | null;
  branchState: string | null;
  branchCountry: string | null;
  branchManagerID: number | null;
  managerName: string | null;
  managerCode: string | null;
  isActive: boolean;
};

export type BranchManager = {
  userID: number;
  employeeCode: string | null;
  fullName: string;
  phoneNumber: string | null;
  email: string | null;
  department: string | null;
  designation: string | null;
};

export type BranchFormValues = {
  branchCode: string;
  branchName: string;
  branchPhoneNumber: string;
  branchMailId: string;
  branchAddressLine1: string;
  branchAddressLine2: string;
  branchPincode: string;
  branchCity: string;
  branchState: string;
  branchCountry: string;
  branchManagerID: string;
};

export const emptyBranchForm = (): BranchFormValues => ({
  branchCode: '',
  branchName: '',
  branchPhoneNumber: '',
  branchMailId: '',
  branchAddressLine1: '',
  branchAddressLine2: '',
  branchPincode: '',
  branchCity: '',
  branchState: '',
  branchCountry: 'India',
  branchManagerID: '',
});

export const branchApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/branches', { params: options }).then(
      (response) =>
        response.data as {
          data: BranchRecord[];
          page: number;
          pageSize: number;
          total: number;
        }
    ),

  managers: () =>
    api.get('/branches/managers').then(
      (response) => response.data as { data: BranchManager[] }
    ),

  lookupPincode: (pincode: string) =>
    api.get(`/branches/pincode/${pincode}`).then(
      (response) =>
        response.data as {
          pincode: string;
          city: string;
          state: string;
          country: string;
          area: string;
        }
    ),

  create: (payload: Record<string, unknown>) =>
    api.post('/branches', payload).then((response) => response.data as { success: boolean; branchID: number }),

  update: (branchID: number, payload: Record<string, unknown>) =>
    api
      .put(`/branches/${branchID}`, payload)
      .then((response) => response.data as { success: boolean; branchID: number }),

  remove: (branchID: number) =>
    api.delete(`/branches/${branchID}`).then((response) => response.data as { success: boolean }),
};
