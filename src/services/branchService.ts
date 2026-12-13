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
  createdBy?: number | null;
  updatedBy?: number | null;
  createdByName?: string | null;
  updatedByName?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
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

export type BranchAccountOption = {
  accountId: number;
  accountCode: string;
  accountName: string;
  accountType: string | null;
  groupName: string | null;
  isBankAccount: boolean;
  label: string;
};

export type BranchPincodeLookup = {
  pincode: string;
  city: string;
  district: string;
  state: string;
  country: string;
  area: string;
  block: string;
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
  branchAccountIds: string[];
  bankAccountIds: string[];
  branchManagerID: string;
  isActive: boolean;
  isPublish: boolean;
};

const splitCsv = (value: string | null | undefined) =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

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
  branchAccountIds: [],
  bankAccountIds: [],
  branchManagerID: '',
  isActive: true,
  isPublish: true, // always published on Branches List
});

export const branchRecordToForm = (record: BranchRecord): BranchFormValues => ({
  branchCode: record.branchCode ?? '',
  branchName: record.branchName ?? '',
  branchPhoneNumber: record.branchPhoneNumber ?? '',
  branchMailId: record.branchMailId ?? '',
  branchAddressLine1: record.branchAddressLine1 ?? '',
  branchAddressLine2: record.branchAddressLine2 ?? '',
  branchAddressLine3: record.branchAddressLine3 ?? '',
  branchPincode: record.branchPincode ?? '',
  branchCity: record.branchCity ?? '',
  branchState: record.branchState ?? '',
  branchCountry: record.branchCountry ?? 'India',
  branchDistrict: record.branchDistrict ?? '',
  branchAccountIds: splitCsv(record.branchAccount),
  bankAccountIds: splitCsv(record.bankAccount),
  branchManagerID: record.branchManagerID ? String(record.branchManagerID) : '',
  isActive: Boolean(record.isActive),
  isPublish: Boolean(record.isPublish),
});

export const branchApi = {
  list: (
    options: {
      page?: number;
      pageSize?: number;
      search?: string;
      status?: string;
      includeUnpublished?: boolean;
    } = {}
  ) =>
    api
      .get('/branches', {
        params: {
          page: options.page,
          pageSize: options.pageSize,
          search: options.search,
          status: options.status,
          includeUnpublished: options.includeUnpublished ? '1' : undefined,
        },
      })
      .then(
        (response) =>
          unwrapApiData<{
            data: BranchRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (branchID: number) =>
    api
      .get(`/branches/${branchID}`)
      .then((response) => unwrapApiData<BranchRecord>(response.data)),

  managers: () =>
    api
      .get('/branches/managers')
      .then((response) => unwrapApiData<{ data: BranchManager[] }>(response.data)),

  accountOptions: () =>
    api.get('/branches/account-options').then(
      (response) =>
        unwrapApiData<{
          bankAccounts: BranchAccountOption[];
          branchAccounts: BranchAccountOption[];
        }>(response.data)
    ),

  lookupPincode: (pincode: string) =>
    api
      .get(`/branches/pincode/${pincode}`)
      .then((response) => unwrapApiData<BranchPincodeLookup>(response.data)),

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
