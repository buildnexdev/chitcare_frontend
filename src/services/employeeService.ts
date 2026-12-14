/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import { computeNetSalary } from './memberService';

/*
 * This function is used to define the EmployeeListItem type.
*/
export type EmployeeListItem = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  fatherName?: string | null;
  place?: string | null;
  phoneNumber: string | null;
  email: string | null;
  isActive: number | boolean;
  branchId?: number | null;
  branchName?: string | null;
  roleName?: string | null;
  department: string | null;
  designation: string | null;
  employeeStatus: string | null;
  joiningDate: string | null;
  activity?: string | null;
};

/*
 * This function is used to define the EmployeeDetail type.
*/
export type EmployeeDetail = {
  userID: number;
  personal: {
    employeeCode: string | null;
    employeePhoto: string | null;
    firstName: string | null;
    middleName: string | null;
    lastName: string | null;
    fatherName: string | null;
    dateOfBirth: string | null;
    gender: string | null;
    phoneNumber: string | null;
    alternatePhoneNumber: string | null;
    emailID: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    country: string | null;
    state: string | null;
    district: string | null;
    city: string | null;
    pincode: string | null;
    isActive: boolean;
    fullName: string | null;
    branchID: number | null;
    roleId?: number | null;
    roleName?: string | null;
    staffMeta: string | null;
  };
  official: Record<string, unknown> | null;
  kyc: { panNumberMasked?: string | null } | null;
};

/*
 * This function is used to define the EmployeeListFilters type.
*/
export type EmployeeListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  joiningDateFrom?: string;
  joiningDateTo?: string;
};

const META_START = '---STAFF_META---';
const META_END = '---END_STAFF_META---';

/*
 * This function is used to define the StaffRegistrationMeta type.
*/
export type StaffRegistrationMeta = {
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
  office?: Record<string, string>;
  correspond?: Record<string, string>;
  employee?: Record<string, string>;
  business?: Record<string, string>;
};

/*
 * This function is used to define the StaffRegistrationFormValues type.
*/
export type StaffRegistrationFormValues = {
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
  roleId: string;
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
 * This function is used to define the emptyStaffRegistrationForm type.
*/
export const emptyStaffRegistrationForm = (): StaffRegistrationFormValues => ({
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
  roleId: '',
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
  introducedAsGuarantor: false,
  introducedAsStaff: true,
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
 * This function is used to define the generateStaffCode type.
*/
export const generateStaffCode = () => `STF-${Date.now().toString().slice(-8)}`;

/*
 * This function is used to define the parseStaffRemarksMeta type.
*/
export const parseStaffRemarksMeta = (remarks?: string | null): StaffRegistrationMeta => {
  if (!remarks) return {};
  const start = remarks.indexOf(META_START);
  const end = remarks.indexOf(META_END);
  if (start < 0 || end < 0 || end <= start) return {};
  try {
    return JSON.parse(remarks.slice(start + META_START.length, end).trim()) as StaffRegistrationMeta;
  } catch {
    return {};
  }
};

/*
 * This function is used to define the encodeStaffRemarksMeta type.
*/
export const encodeStaffRemarksMeta = (meta: StaffRegistrationMeta) =>
  `${META_START}\n${JSON.stringify(meta)}\n${META_END}`;

/*
 * This function is used to define the dataUrlToBlob type.
*/
const dataUrlToBlob = (dataUrl: string): Blob | null => {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: match[1] });
};

/*
 * This function is used to define the stripDisplayPrefix type.
*/
const stripDisplayPrefix = (fullName: string | null | undefined, firstName: string | null) => {
  const raw = (fullName ?? firstName ?? '').trim();
  const parts = raw.split(/\s+/);
  if (parts.length > 1 && /^(Mr\.|Mrs\.|Ms\.|Dr\.)$/.test(parts[0])) {
    return parts.slice(1).join(' ');
  }
  return firstName ?? raw;
};

/*
 * This function is used to define the detailToStaffRegistrationForm type.
*/
export const detailToStaffRegistrationForm = (detail: EmployeeDetail): StaffRegistrationFormValues => {
  const meta = parseStaffRemarksMeta(detail.personal.staffMeta);
  const form = emptyStaffRegistrationForm();
  const personal = detail.personal;
  const official = (detail.official ?? {}) as Record<string, unknown>;

  form.agentCode = personal.employeeCode ?? '';
  form.agentName = stripDisplayPrefix(personal.fullName, personal.firstName);
  form.namePrefix = meta.namePrefix ?? 'Mr.';
  form.relationType = meta.relationType ?? 'S/o';
  form.fatherHusbandName = personal.fatherName ?? '';
  form.gender = personal.gender ?? '';
  form.dateOfBirth = personal.dateOfBirth ? String(personal.dateOfBirth).slice(0, 10) : '';
  form.age = meta.age ?? '';
  form.occupation = meta.occupation ?? '';
  form.occupationOther = meta.occupationOther ?? '';
  form.mobileNumber = personal.phoneNumber ?? '';
  form.alternateMobile = personal.alternatePhoneNumber ?? '';
  form.email = personal.emailID ?? '';
  form.branchId = personal.branchID ? String(personal.branchID) : '';
  form.roleId = personal.roleId ? String(personal.roleId) : '';
  form.registrationDate =
    meta.registrationDate ??
    (official.joiningDate ? String(official.joiningDate).slice(0, 10) : form.registrationDate);
  form.passwordSet = Boolean(meta.passwordSet);
  form.photoFileName = personal.employeePhoto ?? '';
  form.photoDataUrl = meta.photoDataUrl ?? '';
  form.signatureFileName = meta.signatureFileName ?? '';
  form.signatureDataUrl = meta.signatureDataUrl ?? '';
  form.introducedAsAll = Boolean(meta.introducedAsAll);
  form.introducedAsMember = Boolean(meta.introducedAsMember);
  form.introducedAsAgent = Boolean(meta.introducedAsAgent);
  form.introducedAsGuarantor = Boolean(meta.introducedAsGuarantor);
  form.introducedAsStaff =
    meta.introducedAsStaff === undefined ? true : Boolean(meta.introducedAsStaff);
  form.resDoorNo = meta.resDoorNo ?? '';
  form.resStreetName = meta.resStreetName ?? '';
  form.resPhone = meta.resPhone ?? '';
  form.currentAddressLine1 = personal.addressLine1 ?? '';
  form.currentCity = personal.city ?? '';
  form.currentDistrict = personal.district ?? '';
  form.currentState = personal.state ?? 'Tamil Nadu';
  form.currentPincode = personal.pincode ?? '';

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
  form.organization = employee.organization ?? String(official.companyName ?? '');
  form.department = employee.department ?? String(official.department ?? '');
  form.designation = employee.designation ?? String(official.designation ?? '');
  form.pfNumber = employee.pfNumber ?? '';
  form.dateOfJoining =
    employee.dateOfJoining ??
    (official.joiningDate ? String(official.joiningDate).slice(0, 10) : '');
  form.retirementDate = employee.retirementDate ?? '';
  form.basicSalary = employee.basicSalary ?? String(official.basicSalary ?? '0');
  form.hra = employee.hra ?? String(official.hra ?? '0');
  form.da = employee.da ?? String(official.allowances ?? '0');
  form.othersAllowance = employee.othersAllowance ?? '0';
  form.deductions = employee.deductions ?? String(official.otherDeductions ?? '0');
  form.netSalary = employee.netSalary ?? String(official.netSalary ?? '0');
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
 * This function is used to define the buildStaffRegistrationPayload type.
*/
export const buildStaffRegistrationPayload = (
  values: StaffRegistrationFormValues,
  branchName?: string
) => {
  const addressLine1 =
    [values.resDoorNo, values.resStreetName, values.currentAddressLine1].filter(Boolean).join(', ') ||
    values.currentAddressLine1 ||
    'Address pending';

  const meta: StaffRegistrationMeta = {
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
    introducedAsStaff: true,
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
      netSalary: computeNetSalary(values) || values.netSalary,
      itPan: values.itPan.trim().toUpperCase(),
      tanNumber: values.tanNumber,
    },
    business: {
      firmName: values.firmName,
      businessNature: values.businessNature,
      businessCapital: values.businessCapital,
      businessIncome: values.businessIncome,
      businessItPan: values.businessItPan.trim().toUpperCase(),
    },
  };

  const displayName = [values.namePrefix, values.agentName].filter(Boolean).join(' ').trim();
  const fatherName =
    [values.relationType, values.fatherHusbandName].filter(Boolean).join(' ').trim() ||
    values.fatherHusbandName;
  const joiningDate =
    values.dateOfJoining || values.registrationDate || new Date().toISOString().slice(0, 10);
  const allowances =
    (Number(values.da) || 0) + (Number(values.othersAllowance) || 0);
  const net = computeNetSalary(values) || values.netSalary;

  const personal = {
    employeeCode: values.agentCode || undefined,
    namePrefix: values.namePrefix,
    firstName: values.agentName,
    lastName: '.',
    fullName: displayName || values.agentName,
    fatherName: fatherName || null,
    dateOfBirth: values.dateOfBirth || null,
    gender: values.gender || null,
    phoneNumber: values.mobileNumber,
    alternatePhoneNumber: values.alternateMobile || null,
    emailID: values.email || null,
    addressLine1,
    addressLine2: values.resStreetName || null,
    country: values.currentCountry || 'India',
    state: values.currentState || 'Tamil Nadu',
    district: values.currentDistrict || values.currentCity || null,
    city: values.currentCity || null,
    pincode: values.currentPincode || null,
    branchID: values.branchId ? Number(values.branchId) : null,
    roleId: values.roleId ? Number(values.roleId) : null,
    staffMeta: encodeStaffRemarksMeta(meta),
    password: values.password.trim() || undefined,
    userName: values.agentCode || undefined,
  };

  const official = {
    employeeID: values.agentCode || undefined,
    companyName: values.organization || null,
    branch: branchName || null,
    department: values.department || null,
    designation: values.designation || null,
    joiningDate,
    employeeStatus: 'Active',
    basicSalary: Number(values.basicSalary) || 0,
    hra: Number(values.hra) || 0,
    allowances,
    pfDeduction: 0,
    esiDeduction: 0,
    otherDeductions: Number(values.deductions) || 0,
    netSalary: Number(net) || 0,
    branchID: values.branchId ? Number(values.branchId) : null,
    staffMeta: encodeStaffRemarksMeta(meta),
    loginUsername: values.agentCode || undefined,
    loginEmail: values.email || null,
    rolePermissions: values.pfNumber || null,
  };

  const kyc = {
    panNumber: (values.itPan || values.businessItPan || '').trim().toUpperCase() || null,
  };

  const formData = new FormData();
  formData.append('personal', JSON.stringify(personal));
  formData.append('official', JSON.stringify(official));
  formData.append('education', JSON.stringify([]));
  formData.append('experience', JSON.stringify([]));
  formData.append('kyc', JSON.stringify(kyc));
  formData.append('documents', JSON.stringify([]));

  if (values.photoDataUrl.startsWith('data:')) {
    const blob = dataUrlToBlob(values.photoDataUrl);
    if (blob) {
      formData.append(
        'employeePhoto',
        blob,
        values.photoFileName || 'staff-photo.jpg'
      );
    }
  }

  return formData;
};

/*
 * This function is used to define the HrAttendanceSummary type.
*/
export type HrAttendanceSummary = {
  present: number;
  absent: number;
  halfDay: number;
  late: number;
  leave: number;
  marked: number;
};

/*
 * This function is used to define the HrRegisterEmployee type.
*/
export type HrRegisterEmployee = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  phoneNumber: string | null;
  email: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  branchName: string | null;
  roleName: string | null;
  department: string | null;
  designation: string | null;
  employmentType: string | null;
  joiningDate: string | null;
  confirmationDate: string | null;
  retirementDate: string | null;
  serviceMonths: number | null;
  isNewJoiner: boolean;
  employeeStatus: string;
  shiftName: string | null;
  workLocation: string | null;
  salary: {
    basic: number;
    hra: number;
    allowances: number;
    gross: number;
    pf: number;
    esi: number;
    otherDeductions: number;
    deductions: number;
    net: number;
    paymentMode: string | null;
  };
  pfNumber: string | null;
  panMasked: string | null;
  aadhaarMasked: string | null;
  kycStatus: 'Verified' | 'Pending' | 'Missing';
  documents: number;
  attendance: HrAttendanceSummary;
  leave: { approvedDays: number; pending: number };
};

/*
 * This function is used to define the HrRegisterResult type.
*/
export type HrRegisterResult = {
  month: string;
  data: HrRegisterEmployee[];
  summary: {
    total: number;
    active: number;
    inactive: number;
    newJoiners: number;
    departments: number;
    monthlyGross: number;
    monthlyNet: number;
    kycPending: number;
    presentDays: number;
    leaveDays: number;
    pendingLeaves: number;
  };
  lookups: { departments: string[]; designations: string[] };
};

/*
 * This function is used to define the HrRegisterFilters type.
*/
export type HrRegisterFilters = {
  search?: string;
  branchId?: string;
  department?: string;
  designation?: string;
  status?: string;
  joiningFrom?: string;
  joiningTo?: string;
  month?: string;
};

/*
 * This function is used to define the HrProfileSection type.
*/
export type HrProfileSection = 'experience' | 'kyc' | 'bank' | 'office' | 'payroll' | 'benefits';

/*
 * This function is used to define the HrExperienceRow type.
*/
export type HrExperienceRow = {
  isFresher?: number | boolean;
  previousCompanyName: string | null;
  previousDesignation: string | null;
  previousDepartment: string | null;
  employmentType: string | null;
  joiningDate: string | null;
  relievingDate: string | null;
  previousSalary: number | string | null;
  lastDrawnSalary: number | string | null;
  totalExperience: string | null;
  reasonForLeaving: string | null;
  previousCompanyHrName: string | null;
  previousCompanyContact: string | null;
  experienceLetterFile?: string | null;
  relievingLetterFile?: string | null;
};

/*
 * This function is used to define the HrDocumentRow type.
*/
export type HrDocumentRow = {
  userDocumentDetailsID: number;
  documentName: string;
  documentType: string | null;
  documentNumber: string | null;
  filePath: string | null;
  uploadDate: string | null;
  expiryDate: string | null;
  verificationStatus: string;
  remarks: string | null;
};

/*
 * This function is used to define the HrProfile type.
*/
export type HrProfile = {
  userID: number;
  personal: EmployeeDetail['personal'] & { employeePhoto: string | null };
  official: Record<string, string | number | null>;
  experience: HrExperienceRow[];
  kyc: Record<string, string | number | null> | null;
  kycValues: { panNumber: string | null; aadhaarOnFile: boolean };
  documents: HrDocumentRow[];
  branchName: string | null;
  pfNumber: string | null;
  bank: Record<string, unknown>;
  payroll: Record<string, unknown>;
  benefits: Record<string, unknown>;
  profileUpdatedAt: string | null;
  managers: Array<{ userID: number; fullName: string | null; employeeCode: string | null }>;
};

export const employeeApi = {
  hrProfile: (userID: number) =>
    api.get(`/employees/${userID}/hr-profile`).then((response) => unwrapApiData<HrProfile>(response.data)),

  saveHrSection: (userID: number, section: HrProfileSection, payload: Record<string, unknown>) =>
    api
      .put(`/employees/${userID}/hr-profile/${section}`, payload)
      .then((response) => unwrapApiData<HrProfile>(response.data)),

  uploadDocument: (userID: number, formData: FormData) =>
    api
      .post(`/employees/${userID}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => unwrapApiData<HrProfile>(response.data)),

  setDocumentStatus: (userID: number, documentId: number, verificationStatus: string) =>
    api
      .patch(`/employees/${userID}/documents/${documentId}`, { verificationStatus })
      .then((response) => unwrapApiData<HrProfile>(response.data)),

  deleteDocument: (userID: number, documentId: number) =>
    api
      .delete(`/employees/${userID}/documents/${documentId}`)
      .then((response) => unwrapApiData<HrProfile>(response.data)),

  hrRegister: (filters: HrRegisterFilters = {}) =>
    api
      .get('/employees/hr-register', {
        params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
      })
      .then((response) => unwrapApiData<HrRegisterResult>(response.data)),

  list: (options: EmployeeListFilters = {}) =>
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
    api.get(`/employees/${userID}`).then((response) => unwrapApiData<EmployeeDetail>(response.data)),

  create: (formData: FormData) =>
    api
      .post('/employees', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => unwrapApiData<{ userID: number }>(response.data)),

  update: (userID: number, formData: FormData) =>
    api
      .put(`/employees/${userID}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => unwrapApiData<{ userID: number }>(response.data)),

  activate: (userID: number) =>
    api
      .patch(`/employees/${userID}/activate`)
      .then((response) =>
        unwrapApiData<{ userID: number; employeeStatus: string }>(response.data)
      ),

  deactivate: (userID: number) =>
    api
      .patch(`/employees/${userID}/deactivate`)
      .then((response) =>
        unwrapApiData<{ userID: number; employeeStatus: string }>(response.data)
      ),

  remove: (userID: number) =>
    api.delete(`/employees/${userID}`).then((response) => unwrapApiData(response.data)),
};