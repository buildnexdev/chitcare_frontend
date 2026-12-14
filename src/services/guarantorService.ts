/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the guarantor service for the services.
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
 * This function is used to define the GuarantorListRecord type.
*/
export type GuarantorListRecord = {
  guarantorId: number;
  guarantorCode: string;
  guarantorName: string;
  guarantorType: string;
  mobileNumber: string;
  fatherHusbandName?: string | null;
  place?: string | null;
  branchId: number | null;
  branchName: string | null;
  branchCode: string | null;
  panMasked: string | null;
  kycStatus: string;
  verificationStatus: string;
  linkedMembers: number;
  activeGuarantees: number;
  totalGuaranteeAmount: number;
  guarantorStatus: string;
  createdAt?: string | null;
  activity?: string | null;
  remarks?: string | null;
};

/*
 * This function is used to define the GuarantorMapping type.
*/
export type GuarantorMapping = {
  mappingId: number;
  guarantorId: number;
  memberId: number;
  memberCode: string | null;
  memberName: string | null;
  chitGroupId: number;
  groupCode: string | null;
  groupName: string | null;
  ticketId: number | null;
  ticketNumber: string | null;
  relationship: string;
  guaranteeAmount: number;
  guaranteeDate: string;
  mappingStatus: string;
  approvedBy: number | null;
  approvedAt: string | null;
  remarks: string | null;
};

/*
 * This function is used to define the GuarantorDetail type.
*/
export type GuarantorDetail = GuarantorListRecord & {
  fatherHusbandName: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  alternateMobile: string | null;
  email: string | null;
  photoFileName: string | null;
  verifiedBy: number | null;
  verifiedByName: string | null;
  verificationDate: string | null;
  verificationRemarks: string | null;
  remarks?: string | null;
  address: {
    addressLine1: string;
    addressLine2: string | null;
    state: string;
    district: string;
    taluk: string | null;
    city: string;
    pincode: string;
    addressProofType: string | null;
    addressProofFileName: string | null;
  };
  kyc: {
    kycStatus: string;
    panMasked: string | null;
    aadhaarMasked: string | null;
    voterId: string | null;
    drivingLicence: string | null;
    passportNumber: string | null;
    verificationRemarks: string | null;
  };
  employment: {
    employmentType: string | null;
    companyName: string | null;
    designation: string | null;
    monthlyIncome: number | null;
    annualIncome: number | null;
    incomeProofType: string | null;
    incomeProofFileName: string | null;
    existingLoanDetails: string | null;
  };
  documents: Array<{
    documentId: number;
    documentType: string;
    fileName: string | null;
    status: string;
    uploadedAt: string | null;
  }>;
  mappings: GuarantorMapping[];
};

/*
 * This function is used to define the GuarantorFormValues type.
*/
export type GuarantorFormValues = {
  guarantorCode: string;
  guarantorType: string;
  guarantorName: string;
  fatherHusbandName: string;
  gender: string;
  dateOfBirth: string;
  maritalStatus: string;
  occupation: string;
  mobileNumber: string;
  alternateMobile: string;
  email: string;
  photoFileName: string;
  branchId: string;
  addressLine1: string;
  addressLine2: string;
  state: string;
  district: string;
  taluk: string;
  city: string;
  pincode: string;
  addressProofType: string;
  addressProofFileName: string;
  panNumber: string;
  aadhaarNumber: string;
  voterId: string;
  drivingLicence: string;
  passportNumber: string;
  kycStatus: string;
  kycRemarks: string;
  kycDocumentName: string;
  employmentType: string;
  companyName: string;
  designation: string;
  monthlyIncome: string;
  annualIncome: string;
  incomeProofType: string;
  incomeProofFileName: string;
  existingLoanDetails: string;
  verificationStatus: string;
  verifiedBy: string;
  verificationDate: string;
  verificationRemarks: string;
  guarantorStatus: string;
};

/*
 * This function is used to define the emptyGuarantorForm type.
*/
export const emptyGuarantorForm = (): GuarantorFormValues => ({
  guarantorCode: '',
  guarantorType: 'Individual',
  guarantorName: '',
  fatherHusbandName: '',
  gender: '',
  dateOfBirth: '',
  maritalStatus: '',
  occupation: '',
  mobileNumber: '',
  alternateMobile: '',
  email: '',
  photoFileName: '',
  branchId: '',
  addressLine1: '',
  addressLine2: '',
  state: 'Tamil Nadu',
  district: '',
  taluk: '',
  city: '',
  pincode: '',
  addressProofType: '',
  addressProofFileName: '',
  panNumber: '',
  aadhaarNumber: '',
  voterId: '',
  drivingLicence: '',
  passportNumber: '',
  kycStatus: 'Pending',
  kycRemarks: '',
  kycDocumentName: '',
  employmentType: '',
  companyName: '',
  designation: '',
  monthlyIncome: '',
  annualIncome: '',
  incomeProofType: '',
  incomeProofFileName: '',
  existingLoanDetails: '',
  verificationStatus: 'Pending',
  verifiedBy: '',
  verificationDate: '',
  verificationRemarks: '',
  guarantorStatus: 'Active',
});

/*
 * This function is used to define the GuarantorMappingForm type.
*/
export type GuarantorMappingForm = {
  memberId: string;
  chitGroupId: string;
  ticketId: string;
  ticketNumber: string;
  relationship: string;
  guaranteeAmount: string;
  guaranteeDate: string;
  mappingStatus: string;
  remarks: string;
};

/*
 * This function is used to define the emptyMappingForm type.
*/
export const emptyMappingForm = (): GuarantorMappingForm => ({
  memberId: '',
  chitGroupId: '',
  ticketId: '',
  ticketNumber: '',
  relationship: '',
  guaranteeAmount: '',
  guaranteeDate: new Date().toISOString().slice(0, 10),
  mappingStatus: 'Pending',
  remarks: '',
});

export const GUARANTOR_RELATIONSHIPS = [
  'Father',
  'Mother',
  'Husband / Wife',
  'Brother / Sister',
  'Relative',
  'Friend',
  'Business Partner',
  'Other',
] as const;

/*
 * This function is used to define the GuarantorListFilters type.
*/
export type GuarantorListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  kycStatus?: string;
  verificationStatus?: string;
  guarantorStatus?: string;
  relationship?: string;
  guaranteeStatus?: string;
  createdFrom?: string;
  createdTo?: string;
};

const META_START = '---GUARANTOR_META---';
const META_END = '---END_GUARANTOR_META---';

/*
 * This function is used to define the GuarantorRegistrationMeta type.
*/
export type GuarantorRegistrationMeta = {
  namePrefix?: string;
  relationType?: string;
  age?: string;
  registrationDate?: string;
  passwordSet?: boolean;
  occupationOther?: string;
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
 * This function is used to define the GuarantorRegistrationFormValues type.
*/
export type GuarantorRegistrationFormValues = {
  guarantorCode: string;
  guarantorName: string;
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
 * This function is used to define the emptyGuarantorRegistrationForm type.
*/
export const emptyGuarantorRegistrationForm = (): GuarantorRegistrationFormValues => ({
  guarantorCode: '',
  guarantorName: '',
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
  introducedAsAgent: false,
  introducedAsGuarantor: true,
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
 * This function is used to define the generateGuarantorCode type.
*/
export const generateGuarantorCode = () => `GR-${Date.now().toString().slice(-8)}`;

/*
 * This function is used to define the parseGuarantorRemarksMeta type.
*/
export const parseGuarantorRemarksMeta = (remarks?: string | null): GuarantorRegistrationMeta => {
  if (!remarks) return {};
  const start = remarks.indexOf(META_START);
  const end = remarks.indexOf(META_END);
  if (start < 0 || end < 0 || end <= start) return {};
  try {
    return JSON.parse(remarks.slice(start + META_START.length, end).trim()) as GuarantorRegistrationMeta;
  } catch {
    return {};
  }
};

/*
 * This function is used to define the encodeGuarantorRemarksMeta type.
*/
export const encodeGuarantorRemarksMeta = (meta: GuarantorRegistrationMeta) =>
  `${META_START}\n${JSON.stringify(meta)}\n${META_END}`;

/*
 * This function is used to define the detailToRegistrationForm type.
*/
export const detailToRegistrationForm = (
  detail: GuarantorDetail
): GuarantorRegistrationFormValues => {
  const meta = parseGuarantorRemarksMeta(detail.remarks);
  const form = emptyGuarantorRegistrationForm();
  form.guarantorCode = detail.guarantorCode ?? '';
  form.guarantorName = stripNamePrefix(detail.guarantorName ?? '');
  form.namePrefix = meta.namePrefix ?? '';
  form.relationType = meta.relationType ?? '';
  form.fatherHusbandName = stripRelationPrefix(detail.fatherHusbandName ?? '');
  form.gender = detail.gender ?? '';
  form.dateOfBirth = detail.dateOfBirth ? String(detail.dateOfBirth).slice(0, 10) : '';
  form.age = meta.age ?? '';
  form.occupation = detail.occupation ?? '';
  form.occupationOther = meta.occupationOther ?? '';
  form.mobileNumber = detail.mobileNumber ?? '';
  form.alternateMobile = detail.alternateMobile ?? '';
  form.email = detail.email ?? '';
  form.branchId = detail.branchId ? String(detail.branchId) : '';
  form.registrationDate = meta.registrationDate ?? (detail.createdAt ? String(detail.createdAt).slice(0, 10) : form.registrationDate);
  form.passwordSet = Boolean(meta.passwordSet);
  form.photoFileName = detail.photoFileName ?? meta.photoDataUrl ? (detail.photoFileName ?? 'photo') : '';
  form.photoDataUrl = meta.photoDataUrl ?? '';
  form.signatureFileName = meta.signatureFileName ?? '';
  form.signatureDataUrl = meta.signatureDataUrl ?? '';
  form.introducedAsAll = Boolean(meta.introducedAsAll);
  form.introducedAsMember = Boolean(meta.introducedAsMember);
  form.introducedAsAgent = Boolean(meta.introducedAsAgent);
  form.introducedAsGuarantor =
    meta.introducedAsGuarantor === undefined ? true : Boolean(meta.introducedAsGuarantor);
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
  form.organization = employee.organization ?? detail.employment?.companyName ?? '';
  form.department = employee.department ?? '';
  form.designation = employee.designation ?? detail.employment?.designation ?? '';
  form.pfNumber = employee.pfNumber ?? '';
  form.dateOfJoining = employee.dateOfJoining ?? '';
  form.retirementDate = employee.retirementDate ?? '';
  form.basicSalary = employee.basicSalary ?? '0';
  form.hra = employee.hra ?? '0';
  form.da = employee.da ?? '0';
  form.othersAllowance = employee.othersAllowance ?? '0';
  form.deductions = employee.deductions ?? '0';
  form.netSalary =
    employee.netSalary ??
    (detail.employment?.monthlyIncome != null ? String(detail.employment.monthlyIncome) : '0');
  form.itPan = employee.itPan ?? '';
  form.tanNumber = employee.tanNumber ?? '';
  const business = meta.business ?? {};
  form.firmName = business.firmName ?? '';
  form.businessNature = business.businessNature ?? '';
  form.businessCapital = business.businessCapital ?? '0';
  form.businessIncome =
    business.businessIncome ??
    (detail.employment?.annualIncome != null ? String(detail.employment.annualIncome) : '0');
  form.businessItPan = business.businessItPan ?? '';
  return form;
};

/*
 * This function is used to define the buildGuarantorRegistrationPayload type.
*/
export const buildGuarantorRegistrationPayload = (values: GuarantorRegistrationFormValues) => {
  const addressLine1 =
    joinAddressLine(values.resDoorNo, values.resStreetName, values.currentAddressLine1) ||
    'Address pending';
  const meta: GuarantorRegistrationMeta = {
    resAddressLine1: values.currentAddressLine1,
    resCountry: values.currentCountry,
    namePrefix: values.namePrefix,
    relationType: values.relationType,
    age: values.age,
    registrationDate: values.registrationDate,
    passwordSet: values.passwordSet || Boolean(values.password.trim()),
    occupationOther: values.occupationOther,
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

  return {
    guarantorCode: values.guarantorCode || undefined,
    guarantorType: 'Individual',
    guarantorName: stripNamePrefix(values.guarantorName),
    fatherHusbandName: stripRelationPrefix(values.fatherHusbandName),
    gender: values.gender || null,
    dateOfBirth: values.dateOfBirth || null,
    occupation: values.occupation === 'Other' ? values.occupationOther || 'Other' : values.occupation || null,
    mobileNumber: values.mobileNumber,
    alternateMobile: values.alternateMobile || null,
    email: values.email || null,
    photoFileName: values.photoFileName || null,
    branchId: values.branchId ? Number(values.branchId) : null,
    guarantorStatus: 'Active',
    verificationStatus: 'Pending',
    remarks: encodeGuarantorRemarksMeta(meta),
    address: {
      addressLine1,
      addressLine2: values.resStreetName || null,
      state: values.currentState || 'Tamil Nadu',
      district: values.currentDistrict || values.currentCity || 'Unknown',
      city: values.currentCity || 'Unknown',
      pincode: values.currentPincode || '000000',
      taluk: null,
    },
    employment: {
      employmentType: values.occupation || null,
      companyName: values.organization || values.firmName || null,
      designation: values.designation || null,
      monthlyIncome: Number(values.netSalary || values.basicSalary || 0) || null,
      annualIncome: Number(values.businessIncome || 0) || null,
    },
    kyc: {
      panNumber: values.itPan || values.businessItPan || null,
      kycStatus: 'Pending',
    },
  };
};

export const guarantorApi = {
  list: (options: GuarantorListFilters = {}) =>
    api
      .get('/guarantors', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: GuarantorListRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (guarantorId: number) =>
    api
      .get(`/guarantors/${guarantorId}`)
      .then((response) => unwrapApiData<GuarantorDetail>(response.data)),

  nextCode: (branchId: number) =>
    api
      .get('/guarantors/lookups/next-code', { params: { branchId } })
      .then((response) =>
        unwrapApiData<{ prefix: string; guarantorCode: string }>(response.data)
      ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/guarantors', payload)
      .then((response) =>
        unwrapApiData<{ guarantorId: number; guarantorCode: string }>(response.data)
      ),

  update: (guarantorId: number, payload: Record<string, unknown>) =>
    api
      .put(`/guarantors/${guarantorId}`, payload)
      .then((response) => unwrapApiData<{ guarantorId: number }>(response.data)),

  activate: (guarantorId: number) =>
    api
      .patch(`/guarantors/${guarantorId}/activate`)
      .then((response) =>
        unwrapApiData<{ guarantorId: number; guarantorStatus: string }>(response.data)
      ),

  deactivate: (guarantorId: number) =>
    api
      .patch(`/guarantors/${guarantorId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ guarantorId: number; guarantorStatus: string }>(response.data)
      ),

  remove: (guarantorId: number) => api.delete(`/guarantors/${guarantorId}`).then(() => undefined),

  createMapping: (guarantorId: number, payload: Record<string, unknown>) =>
    api
      .post(`/guarantors/${guarantorId}/mappings`, payload)
      .then((response) =>
        unwrapApiData<{ mappingId: number; guarantorId: number }>(response.data)
      ),

  updateMapping: (guarantorId: number, mappingId: number, payload: Record<string, unknown>) =>
    api
      .put(`/guarantors/${guarantorId}/mappings/${mappingId}`, payload)
      .then((response) =>
        unwrapApiData<{ mappingId: number; guarantorId: number }>(response.data)
      ),

  deleteMapping: (guarantorId: number, mappingId: number) =>
    api
      .delete(`/guarantors/${guarantorId}/mappings/${mappingId}`)
      .then((response) =>
        unwrapApiData<{ mappingId: number; guarantorId: number }>(response.data)
      ),

  tickets: (memberId: number, groupId: number) =>
    api
      .get('/guarantors/lookups/tickets', { params: { memberId, groupId } })
      .then(
        (response) =>
          unwrapApiData<
            Array<{ ticketId: number; ticketNumber: string; memberStatus: string }>
          >(response.data)
      ),
};
