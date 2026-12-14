/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import {
  joinAddressLine,
  restoreAddressLine,
  stripNamePrefix,
  stripRelationPrefix,
} from './registrationHelpers';

/*
 * This function is used to define the AgentListRecord type.
*/
export type AgentListRecord = {
  agentId: number;
  agentCode: string;
  agentName: string;
  agentType: string;
  mobileNumber: string;
  fatherHusbandName?: string | null;
  place?: string | null;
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
  createdAt?: string | null;
  activity?: string | null;
  remarks?: string | null;
};

/*
 * This function is used to define the AgentDetail type.
*/
export type AgentDetail = AgentListRecord & {
  fatherHusbandName: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  maritalStatus: string | null;
  alternateMobile: string | null;
  email: string | null;
  profilePhotoFileName: string | null;
  remarks?: string | null;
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

/*
 * This function is used to define the AgentFormValues type.
*/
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

/*
 * This function is used to define the emptyAgentForm type.
*/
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

/*
 * This function is used to define the AgentListFilters type.
*/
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

const META_START = '---AGENT_META---';
const META_END = '---END_AGENT_META---';

/*
 * This function is used to define the AgentRegistrationMeta type.
*/
export type AgentRegistrationMeta = {
  namePrefix?: string;
  relationType?: string;
  age?: string;
  registrationDate?: string;
  occupation?: string;
  occupationOther?: string;
  passwordSet?: boolean;
  signatureFileName?: string;
  signatureDataUrl?: string;
  photoDataUrl?: string;
  introducedAsAll?: boolean;
  introducedAsMember?: boolean;
  introducedAsAgent?: boolean;
  introducedAsGuarantor?: boolean;
  introducedAsStaff?: boolean;
  resDoorNo?: string;
  resStreetName?: string;
  resPhone?: string;
  resAddressLine1?: string;
  resCountry?: string;
  office?: Record<string, string>;
  correspond?: Record<string, string>;
  employee?: Record<string, string>;
  business?: Record<string, string>;
};

/*
 * This function is used to define the AgentRegistrationFormValues type.
*/
export type AgentRegistrationFormValues = {
  agentCode: string;
  agentName: string;
  namePrefix: string;
  relationType: string;
  fatherHusbandName: string;
  gender: string;
  dateOfBirth: string;
  age: string;
  occupation: string;
  occupationOther: string;
  mobileNumber: string;
  alternateMobile: string;
  email: string;
  branchId: string;
  registrationDate: string;
  password: string;
  confirmPassword: string;
  passwordSet: boolean;
  photoDataUrl: string;
  photoFileName: string;
  signatureDataUrl: string;
  signatureFileName: string;
  introducedAsAll: boolean;
  introducedAsMember: boolean;
  introducedAsAgent: boolean;
  introducedAsGuarantor: boolean;
  introducedAsStaff: boolean;
  resDoorNo: string;
  resStreetName: string;
  resPhone: string;
  currentAddressLine1: string;
  currentCity: string;
  currentDistrict: string;
  currentState: string;
  currentCountry: string;
  currentPincode: string;
  copyResToOffice: boolean;
  copyResToCorrespond: boolean;
  copyOffToCorrespond: boolean;
  offDoorNo: string;
  offStreetName: string;
  officeAddressLine1: string;
  officeCity: string;
  officeDistrict: string;
  officeState: string;
  officeCountry: string;
  officePincode: string;
  officePhone: string;
  officeMobile: string;
  officeFax: string;
  corrDoorNo: string;
  corrStreetName: string;
  correspondAddressLine1: string;
  correspondCity: string;
  correspondDistrict: string;
  correspondState: string;
  correspondCountry: string;
  correspondPincode: string;
  correspondPhone: string;
  correspondMobile: string;
  organization: string;
  department: string;
  designation: string;
  pfNumber: string;
  dateOfJoining: string;
  retirementDate: string;
  basicSalary: string;
  hra: string;
  da: string;
  othersAllowance: string;
  deductions: string;
  netSalary: string;
  itPan: string;
  tanNumber: string;
  firmName: string;
  businessNature: string;
  businessCapital: string;
  businessIncome: string;
  businessItPan: string;
};

/*
 * This function is used to define the emptyAgentRegistrationForm type.
*/
export const emptyAgentRegistrationForm = (): AgentRegistrationFormValues => ({
  agentCode: '',
  agentName: '',
  namePrefix: 'Mr.',
  relationType: 'S/o',
  fatherHusbandName: '',
  gender: 'Male',
  dateOfBirth: '',
  age: '',
  occupation: 'Salaried',
  occupationOther: '',
  mobileNumber: '',
  alternateMobile: '',
  email: '',
  branchId: '',
  registrationDate: new Date().toISOString().slice(0, 10),
  password: '',
  confirmPassword: '',
  passwordSet: false,
  photoDataUrl: '',
  photoFileName: '',
  signatureDataUrl: '',
  signatureFileName: '',
  introducedAsAll: false,
  introducedAsMember: false,
  introducedAsAgent: true,
  introducedAsGuarantor: false,
  introducedAsStaff: false,
  resDoorNo: '',
  resStreetName: '',
  resPhone: '',
  currentAddressLine1: '',
  currentCity: '',
  currentDistrict: '',
  currentState: 'Tamil Nadu',
  currentCountry: 'India',
  currentPincode: '',
  copyResToOffice: false,
  copyResToCorrespond: false,
  copyOffToCorrespond: false,
  offDoorNo: '',
  offStreetName: '',
  officeAddressLine1: '',
  officeCity: '',
  officeDistrict: '',
  officeState: 'Tamil Nadu',
  officeCountry: 'India',
  officePincode: '',
  officePhone: '',
  officeMobile: '',
  officeFax: '',
  corrDoorNo: '',
  corrStreetName: '',
  correspondAddressLine1: '',
  correspondCity: '',
  correspondDistrict: '',
  correspondState: 'Tamil Nadu',
  correspondCountry: 'India',
  correspondPincode: '',
  correspondPhone: '',
  correspondMobile: '',
  organization: '',
  department: '',
  designation: '',
  pfNumber: '',
  dateOfJoining: '',
  retirementDate: '',
  basicSalary: '0',
  hra: '0',
  da: '0',
  othersAllowance: '0',
  deductions: '0',
  netSalary: '0',
  itPan: '',
  tanNumber: '',
  firmName: '',
  businessNature: '',
  businessCapital: '0',
  businessIncome: '0',
  businessItPan: '',
});

/*
 * This function is used to define the generateAgentCode type.
*/
export const generateAgentCode = () => `AG-${Date.now().toString().slice(-8)}`;

/*
 * This function is used to define the parseAgentRemarksMeta type.
*/
export const parseAgentRemarksMeta = (remarks?: string | null): AgentRegistrationMeta => {
  if (!remarks) return {};
  const start = remarks.indexOf(META_START);
  const end = remarks.indexOf(META_END);
  if (start < 0 || end < 0 || end <= start) return {};
  try {
    return JSON.parse(remarks.slice(start + META_START.length, end).trim()) as AgentRegistrationMeta;
  } catch {
    return {};
  }
};

/*
 * This function is used to define the encodeAgentRemarksMeta type.
*/
export const encodeAgentRemarksMeta = (meta: AgentRegistrationMeta) =>
  `${META_START}\n${JSON.stringify(meta)}\n${META_END}`;

/*
 * This function is used to define the detailToAgentRegistrationForm type.
*/
export const detailToAgentRegistrationForm = (detail: AgentDetail): AgentRegistrationFormValues => {
  const meta = parseAgentRemarksMeta(detail.remarks);
  const form = emptyAgentRegistrationForm();
  form.agentCode = detail.agentCode ?? '';
  form.agentName = stripNamePrefix(detail.agentName ?? '');
  form.namePrefix = meta.namePrefix ?? '';
  form.relationType = meta.relationType ?? '';
  form.fatherHusbandName = stripRelationPrefix(detail.fatherHusbandName ?? '');
  form.gender = detail.gender ?? '';
  form.dateOfBirth = detail.dateOfBirth ? String(detail.dateOfBirth).slice(0, 10) : '';
  form.age = meta.age ?? '';
  form.occupation = meta.occupation ?? '';
  form.occupationOther = meta.occupationOther ?? '';
  form.mobileNumber = detail.mobileNumber ?? '';
  form.alternateMobile = detail.alternateMobile ?? '';
  form.email = detail.email ?? '';
  form.branchId = detail.branchId
    ? String(detail.branchId)
    : detail.assignment?.branchId
      ? String(detail.assignment.branchId)
      : '';
  form.registrationDate =
    meta.registrationDate ??
    (detail.joiningDate ? String(detail.joiningDate).slice(0, 10) : form.registrationDate);
  form.passwordSet = Boolean(meta.passwordSet);
  form.photoFileName = detail.profilePhotoFileName ?? '';
  form.photoDataUrl = meta.photoDataUrl ?? '';
  form.signatureFileName = meta.signatureFileName ?? '';
  form.signatureDataUrl = meta.signatureDataUrl ?? '';
  form.introducedAsAll = Boolean(meta.introducedAsAll);
  form.introducedAsMember = Boolean(meta.introducedAsMember);
  form.introducedAsAgent =
    meta.introducedAsAgent === undefined ? true : Boolean(meta.introducedAsAgent);
  form.introducedAsGuarantor = Boolean(meta.introducedAsGuarantor);
  form.introducedAsStaff = Boolean(meta.introducedAsStaff);
  form.resDoorNo = meta.resDoorNo ?? '';
  form.resStreetName = meta.resStreetName ?? '';
  form.resPhone = meta.resPhone ?? '';
  form.currentAddressLine1 =
    meta.resAddressLine1 ??
    restoreAddressLine(detail.address?.addressLine1 ?? '', meta.resDoorNo, meta.resStreetName);
  form.currentCity = detail.address?.city ?? '';
  form.currentDistrict = detail.address?.district ?? '';
  form.currentState = detail.address?.state ?? 'Tamil Nadu';
  form.currentCountry = meta.resCountry ?? 'India';
  form.currentPincode = detail.address?.pincode ?? '';
  const office = meta.office ?? {};
  form.offDoorNo = office.doorNo ?? '';
  form.offStreetName = office.streetName ?? '';
  form.officeAddressLine1 = office.addressLine1 ?? '';
  form.officeCity = office.city ?? '';
  form.officeDistrict = office.district ?? '';
  form.officeState = office.state ?? 'Tamil Nadu';
  form.officeCountry = office.country ?? 'India';
  form.officePincode = office.pincode ?? '';
  form.officePhone = office.phone ?? '';
  form.officeMobile = office.mobile ?? '';
  form.officeFax = office.fax ?? '';
  const correspond = meta.correspond ?? {};
  form.corrDoorNo = correspond.doorNo ?? '';
  form.corrStreetName = correspond.streetName ?? '';
  form.correspondAddressLine1 = correspond.addressLine1 ?? '';
  form.correspondCity = correspond.city ?? '';
  form.correspondDistrict = correspond.district ?? '';
  form.correspondState = correspond.state ?? 'Tamil Nadu';
  form.correspondCountry = correspond.country ?? 'India';
  form.correspondPincode = correspond.pincode ?? '';
  form.correspondPhone = correspond.phone ?? '';
  form.correspondMobile = correspond.mobile ?? '';
  const employee = meta.employee ?? {};
  form.organization = employee.organization ?? '';
  form.department = employee.department ?? '';
  form.designation = employee.designation ?? '';
  form.pfNumber = employee.pfNumber ?? '';
  form.dateOfJoining = employee.dateOfJoining ?? '';
  form.retirementDate = employee.retirementDate ?? '';
  form.basicSalary = employee.basicSalary ?? '0';
  form.hra = employee.hra ?? '0';
  form.da = employee.da ?? '0';
  form.othersAllowance = employee.othersAllowance ?? '0';
  form.deductions = employee.deductions ?? '0';
  form.netSalary = employee.netSalary ?? '0';
  form.itPan = employee.itPan ?? '';
  form.tanNumber = employee.tanNumber ?? '';
  const business = meta.business ?? {};
  form.firmName = business.firmName ?? '';
  form.businessNature = business.businessNature ?? '';
  form.businessCapital = business.businessCapital ?? '0';
  form.businessIncome = business.businessIncome ?? '0';
  form.businessItPan = business.businessItPan ?? '';
  return form;
};

/*
 * This function is used to define the buildAgentRegistrationPayload type.
*/
export const buildAgentRegistrationPayload = (values: AgentRegistrationFormValues) => {
  const addressLine1 =
    joinAddressLine(values.resDoorNo, values.resStreetName, values.currentAddressLine1) ||
    'Address pending';
  const meta: AgentRegistrationMeta = {
    resAddressLine1: values.currentAddressLine1,
    resCountry: values.currentCountry,
    namePrefix: values.namePrefix,
    relationType: values.relationType,
    age: values.age,
    registrationDate: values.registrationDate,
    occupation: values.occupation,
    occupationOther: values.occupationOther,
    passwordSet: values.passwordSet || Boolean(values.password.trim()),
    signatureFileName: values.signatureFileName,
    signatureDataUrl: values.signatureDataUrl,
    photoDataUrl: values.photoDataUrl,
    introducedAsAll: values.introducedAsAll,
    introducedAsMember: values.introducedAsMember,
    introducedAsAgent: values.introducedAsAgent,
    introducedAsGuarantor: values.introducedAsGuarantor,
    introducedAsStaff: values.introducedAsStaff,
    resDoorNo: values.resDoorNo,
    resStreetName: values.resStreetName,
    resPhone: values.resPhone,
    office: {
      doorNo: values.offDoorNo,
      streetName: values.offStreetName,
      addressLine1: values.officeAddressLine1,
      city: values.officeCity,
      district: values.officeDistrict,
      state: values.officeState,
      country: values.officeCountry,
      pincode: values.officePincode,
      phone: values.officePhone,
      mobile: values.officeMobile,
      fax: values.officeFax,
    },
    correspond: {
      doorNo: values.corrDoorNo,
      streetName: values.corrStreetName,
      addressLine1: values.correspondAddressLine1,
      city: values.correspondCity,
      district: values.correspondDistrict,
      state: values.correspondState,
      country: values.correspondCountry,
      pincode: values.correspondPincode,
      phone: values.correspondPhone,
      mobile: values.correspondMobile,
    },
    employee: {
      organization: values.organization,
      department: values.department,
      designation: values.designation,
      pfNumber: values.pfNumber,
      dateOfJoining: values.dateOfJoining,
      retirementDate: values.retirementDate,
      basicSalary: values.basicSalary,
      hra: values.hra,
      da: values.da,
      othersAllowance: values.othersAllowance,
      deductions: values.deductions,
      netSalary: values.netSalary,
      itPan: values.itPan,
      tanNumber: values.tanNumber,
    },
    business: {
      firmName: values.firmName,
      businessNature: values.businessNature,
      businessCapital: values.businessCapital,
      businessIncome: values.businessIncome,
      businessItPan: values.businessItPan,
    },
  };

  const joiningDate = values.registrationDate || new Date().toISOString().slice(0, 10);

  return {
    agentCode: values.agentCode || undefined,
    agentType: 'Individual',
    agentName: stripNamePrefix(values.agentName),
    fatherHusbandName: stripRelationPrefix(values.fatherHusbandName),
    gender: values.gender || null,
    dateOfBirth: values.dateOfBirth || null,
    mobileNumber: values.mobileNumber,
    alternateMobile: values.alternateMobile || null,
    email: values.email || null,
    profilePhotoFileName: values.photoFileName || null,
    joiningDate,
    agentStatus: 'Active',
    remarks: encodeAgentRemarksMeta(meta),
    address: {
      addressLine1,
      addressLine2: values.resStreetName || null,
      state: values.currentState || 'Tamil Nadu',
      district: values.currentDistrict || values.currentCity || 'Unknown',
      city: values.currentCity || 'Unknown',
      pincode: values.currentPincode || '000000',
      taluk: null,
    },
    assignment: {
      branchId: values.branchId ? Number(values.branchId) : null,
      areaIds: [],
      routeIds: [],
      assignmentStartDate: joiningDate,
      collectionResponsibility: true,
    },
    kyc: {
      panNumber: values.itPan || values.businessItPan || null,
      kycStatus: 'Pending',
    },
  };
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

  nextCode: (branchId: number) =>
    api
      .get('/agents/lookups/next-code', { params: { branchId } })
      .then((response) => unwrapApiData<{ prefix: string; agentCode: string }>(response.data)),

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

  activate: (agentId: number) =>
    api
      .patch(`/agents/${agentId}/activate`)
      .then((response) =>
        unwrapApiData<{ agentId: number; agentStatus: string }>(response.data)
      ),

  deactivate: (agentId: number) =>
    api
      .patch(`/agents/${agentId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ agentId: number; agentStatus: string }>(response.data)
      ),

  remove: (agentId: number) => api.delete(`/agents/${agentId}`).then(() => undefined),

  getOpeningBalances: (agentId: number) =>
    api.get(`/agents/${agentId}/opening-balances`).then((response) =>
      unwrapApiData<{
        agentId: number;
        agentName: string;
        agentCode: string;
        branches: Array<{
          balanceId: number | null;
          branchId: number;
          branchName: string;
          branchCode: string;
          openingBalance: number;
          balanceType: 'Dr' | 'Cr';
        }>;
      }>(response.data)
    ),

  saveOpeningBalances: (
    agentId: number,
    balances: Array<{ branchId: number; openingBalance: number; balanceType: 'Dr' | 'Cr' }>
  ) =>
    api
      .put(`/agents/${agentId}/opening-balances`, { balances })
      .then((response) => unwrapApiData<{ agentId: number }>(response.data)),
};
