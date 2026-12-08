import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type BranchRecord = {
  branchID: number;
  branchCode: string;
  branchName: string;
  branchPhoneNumber: string | null;
  branchMailId: string | null;
  branchAddressLine1: string | null;
  branchAddressLine2: string | null;
  branchAddressLine3?: string | null;
  branchPincode: string | null;
  branchCity: string | null;
  branchState: string | null;
  branchCountry: string | null;
  branchDistrict?: string | null;
  branchAccount?: string | null;
  bankAccount?: string | null;
  branchManagerID: number | null;
  managerName: string | null;
  managerCode: string | null;
  isActive: boolean;
  isPublish: boolean;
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
  branchAddressLine3: string;
  branchPincode: string;
  branchCity: string;
  branchState: string;
  branchCountry: string;
  branchDistrict: string;
  branchAccount: string;
  bankAccount: string;
  branchManagerID: string;
  isActive: boolean;
  isPublish: boolean;
};

export const emptyBranchForm = (): BranchFormValues => ({
  branchCode: '',
  branchName: '',
  branchPhoneNumber: '',
  branchMailId: '',
  branchAddressLine1: '',
  branchAddressLine2: '',
  branchAddressLine3: '',
  branchPincode: '',
  branchCity: '',
  branchState: '',
  branchCountry: 'India',
  branchDistrict: '',
  branchAccount: '',
  bankAccount: 'Default Bank A/c',
  branchManagerID: '',
  isActive: true,
  isPublish: false,
});

export const branchApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api
      .get('/branches', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: BranchRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  managers: () =>
    api
      .get('/branches/managers')
      .then((response) => unwrapApiData<{ data: BranchManager[] }>(response.data)),

  lookupPincode: (pincode: string) =>
    api.get(`/branches/pincode/${pincode}`).then(
      (response) =>
        unwrapApiData<{
          pincode: string;
          city: string;
          state: string;
          country: string;
          area: string;
        }>(response.data)
    ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/branches', payload)
      .then((response) => unwrapApiData<{ branchID: number }>(response.data)),

  update: (branchID: number, payload: Record<string, unknown>) =>
    api
      .put(`/branches/${branchID}`, payload)
      .then((response) => unwrapApiData<{ branchID: number }>(response.data)),

  remove: (branchID: number) =>
    api.delete(`/branches/${branchID}`).then((response) => unwrapApiData(response.data)),
};
