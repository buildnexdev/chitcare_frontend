import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type MemberListRecord = {
  memberId: number;
  memberCode: string;
  memberName: string;
  mobileNumber: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  areaId: number | null;
  areaName: string | null;
  agentId: number | null;
  agentName: string | null;
  registrationDate: string | null;
  kycStatus: string;
  chitGroups: number;
  status: string;
};

export type MemberDetail = MemberListRecord & {
  memberType: string | null;
  fatherHusbandName: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  alternateMobile: string | null;
  email: string | null;
  routeId: number | null;
  routeName: string | null;
  remarks: string | null;
  kyc: {
    verificationStatus: string;
    panMasked: string | null;
    aadhaarMasked: string | null;
    verifiedAt: string | null;
    verifiedBy: number | null;
  };
  addresses: Array<{
    addressId: number;
    addressType: string;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    district: string | null;
    state: string | null;
    pincode: string | null;
    country: string | null;
  }>;
  nominees: Array<{
    nomineeId: number;
    nomineeName: string;
    relationship: string | null;
    mobile: string | null;
    dateOfBirth: string | null;
    sharePercent: number | null;
  }>;
  bankAccounts: Array<{
    bankAccountId: number;
    accountHolderName: string | null;
    bankName: string | null;
    branchName: string | null;
    ifsc: string | null;
    accountNumberMasked: string | null;
    accountType: string | null;
    isPrimary: boolean;
  }>;
  contacts: Array<{
    contactId: number;
    contactName: string;
    relationship: string | null;
    mobile: string | null;
    email: string | null;
  }>;
  documents: Array<{
    documentId: number;
    documentType: string;
    fileName: string | null;
    filePath: string | null;
    status: string;
    uploadedAt: string | null;
  }>;
};

export type MemberFormValues = {
  memberCode: string;
  memberType: string;
  memberName: string;
  fatherHusbandName: string;
  gender: string;
  dateOfBirth: string;
  maritalStatus: string;
  occupation: string;
  mobileNumber: string;
  alternateMobile: string;
  email: string;
  branchId: string;
  areaId: string;
  agentId: string;
  routeId: string;
  registrationDate: string;
  status: string;
  remarks: string;
  currentAddressLine1: string;
  currentAddressLine2: string;
  currentCity: string;
  currentDistrict: string;
  currentState: string;
  currentPincode: string;
  panNumber: string;
  aadhaarNumber: string;
  kycStatus: string;
  accountHolderName: string;
  bankName: string;
  bankBranchName: string;
  ifsc: string;
  accountNumber: string;
  accountType: string;
  nomineeName: string;
  nomineeRelationship: string;
  nomineeMobile: string;
};

export const emptyMemberForm = (): MemberFormValues => ({
  memberCode: '',
  memberType: 'Individual',
  memberName: '',
  fatherHusbandName: '',
  gender: '',
  dateOfBirth: '',
  maritalStatus: '',
  occupation: '',
  mobileNumber: '',
  alternateMobile: '',
  email: '',
  branchId: '',
  areaId: '',
  agentId: '',
  routeId: '',
  registrationDate: new Date().toISOString().slice(0, 10),
  status: 'Active',
  remarks: '',
  currentAddressLine1: '',
  currentAddressLine2: '',
  currentCity: '',
  currentDistrict: '',
  currentState: '',
  currentPincode: '',
  panNumber: '',
  aadhaarNumber: '',
  kycStatus: 'Pending',
  accountHolderName: '',
  bankName: '',
  bankBranchName: '',
  ifsc: '',
  accountNumber: '',
  accountType: 'Savings',
  nomineeName: '',
  nomineeRelationship: '',
  nomineeMobile: '',
});

export type MemberListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  areaId?: number;
  agentId?: number;
  registrationDateFrom?: string;
  registrationDateTo?: string;
  kycStatus?: string;
  status?: string;
};

export const memberApi = {
  list: (options: MemberListFilters = {}) =>
    api
      .get('/members', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: MemberListRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (memberId: number) =>
    api.get(`/members/${memberId}`).then((response) => unwrapApiData<MemberDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/members', payload)
      .then((response) => unwrapApiData<{ memberId: number }>(response.data)),

  update: (memberId: number, payload: Record<string, unknown>) =>
    api
      .put(`/members/${memberId}`, payload)
      .then((response) => unwrapApiData<{ memberId: number }>(response.data)),

  deactivate: (memberId: number) =>
    api
      .patch(`/members/${memberId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ memberId: number; status: string }>(response.data)
      ),
};
