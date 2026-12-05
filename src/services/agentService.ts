import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type AgentListRecord = {
  agentId: number;
  agentCode: string;
  agentName: string;
  agentType: string;
  mobileNumber: string;
  branchId: number | null;
  branchName: string | null;
  branchCode: string | null;
  assignedAreas: number;
  assignedRoutes: number;
  totalMembers: number;
  activeChitGroups: number;
  collectionAmount: number;
  commission: number;
  kycStatus: string;
  agentStatus: string;
  joiningDate: string | null;
};

export type AgentDetail = AgentListRecord & {
  fatherHusbandName: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  maritalStatus: string | null;
  alternateMobile: string | null;
  email: string | null;
  profilePhotoFileName: string | null;
  address: {
    addressLine1: string;
    addressLine2: string | null;
    state: string;
    district: string;
    taluk: string | null;
    city: string;
    pincode: string;
    addressProofFileName: string | null;
  };
  assignment: {
    assignmentId: number | null;
    branchId: number | null;
    branchName: string | null;
    departmentId: number | null;
    departmentName: string | null;
    reportingManagerId: number | null;
    reportingManagerType: string | null;
    assignmentStartDate: string | null;
    assignmentEndDate: string | null;
    collectionResponsibility: boolean;
    areaIds: number[];
    areas: Array<{ areaId: number; areaCode: string; areaName: string }>;
    routeIds: number[];
    routes: Array<{ routeId: number; routeCode: string; routeName: string }>;
  };
  kyc: {
    kycStatus: string;
    panMasked: string | null;
    aadhaarMasked: string | null;
    voterId: string | null;
    drivingLicence: string | null;
    policeVerification: string | null;
    verificationRemarks: string | null;
  };
  bank: {
    accountHolderName: string | null;
    bankName: string | null;
    branchName: string | null;
    accountNumberMasked: string | null;
    ifscCode: string | null;
    accountType: string;
    cancelledChequeFileName: string | null;
    bankVerificationStatus: string;
  };
  commission: {
    commissionType: string;
    collectionCommissionPercent: number | null;
    enrollmentCommission: number | null;
    auctionCommission: number | null;
    commissionEffectiveDate: string | null;
    commissionCalculationBasis: string;
    minimumCommission: number | null;
    maximumCommission: number | null;
  };
  documents: Array<{
    documentId: number;
    documentType: string;
    fileName: string | null;
    status: string;
    uploadedAt: string | null;
  }>;
  members: Array<{
    memberId: number;
    memberCode: string;
    memberName: string;
    mobileNumber: string;
    status: string;
    registrationDate: string | null;
  }>;
  chitGroups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    groupStatus: string;
    groupStartDate: string | null;
  }>;
  collectionHistory: Array<{
    historyId: number;
    periodFrom: string | null;
    periodTo: string | null;
    collectionAmount: number;
    commissionAmount: number;
    commissionType: string | null;
    remarks: string | null;
    createdAt: string | null;
  }>;
  commissionHistory: Array<{
    historyId: number;
    periodFrom: string | null;
    periodTo: string | null;
    collectionAmount: number;
    commissionAmount: number;
    commissionType: string | null;
    remarks: string | null;
    createdAt: string | null;
  }>;
  assignments: Array<{
    assignmentId: number;
    branchId: number;
    branchName: string | null;
    departmentId: number | null;
    departmentName: string | null;
    assignmentStartDate: string | null;
    assignmentEndDate: string | null;
    collectionResponsibility: boolean;
    isCurrent: boolean;
  }>;
  statusHistory: Array<{
    historyId: number;
    fromStatus: string | null;
    toStatus: string;
    remarks: string | null;
    changedBy: number | null;
    changedAt: string | null;
  }>;
};

export type AgentFormValues = {
  agentCode: string;
  agentType: string;
  agentName: string;
  fatherHusbandName: string;
  gender: string;
  dateOfBirth: string;
  maritalStatus: string;
  mobileNumber: string;
  alternateMobile: string;
  email: string;
  profilePhotoFileName: string;
  joiningDate: string;
  agentStatus: string;
  addressLine1: string;
  addressLine2: string;
  state: string;
  district: string;
  taluk: string;
  city: string;
  pincode: string;
  addressProofFileName: string;
  branchId: string;
  departmentId: string;
  reportingManagerId: string;
  reportingManagerType: string;
  areaIds: string[];
  routeIds: string[];
  assignmentStartDate: string;
  assignmentEndDate: string;
  collectionResponsibility: boolean;
  panNumber: string;
  aadhaarNumber: string;
  voterId: string;
  drivingLicence: string;
  kycStatus: string;
  policeVerification: string;
  documentNames: string;
  kycRemarks: string;
  accountHolderName: string;
  bankName: string;
  bankBranchName: string;
  accountNumber: string;
  ifscCode: string;
  accountType: string;
  cancelledChequeFileName: string;
  bankVerificationStatus: string;
  commissionType: string;
  collectionCommissionPercent: string;
  enrollmentCommission: string;
  auctionCommission: string;
  commissionEffectiveDate: string;
  commissionCalculationBasis: string;
  minimumCommission: string;
  maximumCommission: string;
};

export const emptyAgentForm = (): AgentFormValues => ({
  agentCode: '',
  agentType: 'Individual',
  agentName: '',
  fatherHusbandName: '',
  gender: '',
  dateOfBirth: '',
  maritalStatus: '',
  mobileNumber: '',
  alternateMobile: '',
  email: '',
  profilePhotoFileName: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  agentStatus: 'Active',
  addressLine1: '',
  addressLine2: '',
  state: 'Tamil Nadu',
  district: '',
  taluk: '',
  city: '',
  pincode: '',
  addressProofFileName: '',
  branchId: '',
  departmentId: '',
  reportingManagerId: '',
  reportingManagerType: 'Staff',
  areaIds: [],
  routeIds: [],
  assignmentStartDate: new Date().toISOString().slice(0, 10),
  assignmentEndDate: '',
  collectionResponsibility: true,
  panNumber: '',
  aadhaarNumber: '',
  voterId: '',
  drivingLicence: '',
  kycStatus: 'Pending',
  policeVerification: '',
  documentNames: '',
  kycRemarks: '',
  accountHolderName: '',
  bankName: '',
  bankBranchName: '',
  accountNumber: '',
  ifscCode: '',
  accountType: 'Savings',
  cancelledChequeFileName: '',
  bankVerificationStatus: 'Pending',
  commissionType: 'Percentage',
  collectionCommissionPercent: '',
  enrollmentCommission: '',
  auctionCommission: '',
  commissionEffectiveDate: new Date().toISOString().slice(0, 10),
  commissionCalculationBasis: 'Collected Amount',
  minimumCommission: '',
  maximumCommission: '',
});

export type AgentListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  areaId?: number;
  routeId?: number;
  agentStatus?: string;
  kycStatus?: string;
  joiningDateFrom?: string;
  joiningDateTo?: string;
  collectionPerformance?: string;
};

export const agentApi = {
  list: (options: AgentListFilters = {}) =>
    api
      .get('/agents', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: AgentListRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (agentId: number) =>
    api.get(`/agents/${agentId}`).then((response) => unwrapApiData<AgentDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/agents', payload)
      .then((response) =>
        unwrapApiData<{ agentId: number; agentCode: string }>(response.data)
      ),

  update: (agentId: number, payload: Record<string, unknown>) =>
    api
      .put(`/agents/${agentId}`, payload)
      .then((response) => unwrapApiData<{ agentId: number }>(response.data)),

  deactivate: (agentId: number) =>
    api
      .patch(`/agents/${agentId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ agentId: number; agentStatus: string }>(response.data)
      ),
};
