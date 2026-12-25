/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the MemberListRecord type.
*/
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
  fatherHusbandName?: string | null;
  place?: string | null;
};

/*
 * This function is used to define the MemberDetail type.
*/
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

/*
 * This function is used to define the NamePrefix type.
*/
export type NamePrefix = 'Mr.' | 'Mrs.' | 'Ms.' | 'Dr.' | '';

/*
 * This function is used to define the RelationType type.
*/
export type RelationType = 'S/o' | 'D/o' | 'W/o' | '';

export const MEMBER_OCCUPATION_OPTIONS = [
  'Business',
  'Salaried',
  'Professional',
  'Student',
  'Homemaker',
  'Agriculturist',
  'Retired',
  'Other',
] as const;

const META_START = '---MEMBER_META---';
const META_END = '---END_MEMBER_META---';
const MAX_MEDIA_META_CHARS = 100 * 1024;

/*
 * This function is used to define the EmergencyContact type.
*/
export type EmergencyContact = {
  id: string;
  personName: string;
  mobile: string;
  relationship: string;
};

/*
 * This function is used to define the EmployeeDocument type.
*/
export type EmployeeDocument = {
  id: string;
  documentLabel: string;
  fileName: string;
  dataUrl: string;
};

/*
 * This function is used to define the MemberRemarksMeta type.
*/
export type MemberRemarksMeta = {
  namePrefix?: NamePrefix;
  relationType?: RelationType;
  age?: string;
  passwordSet?: boolean;
  occupationOther?: string;
  marriedDate?: string;
  spouseName?: string;
  drivingLicenseNumber?: string;
  voterIdNumber?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  employeeType?: string;
  employeeDetails?: string;
  emergencyContacts?: EmergencyContact[];
  employeeDocuments?: EmployeeDocument[];
  sameAsCurrentAddress?: boolean;
  photoDataUrl?: string;
  photoFileName?: string;
  signatureDataUrl?: string;
  signatureFileName?: string;
  introducedAsAll?: boolean;
  introducedAsMember?: boolean;
  introducedAsAgent?: boolean;
  introducedAsGuarantor?: boolean;
  introducedAsStaff?: boolean;
  resDoorNo?: string;
  resStreetName?: string;
  resPhone?: string;
  offDoorNo?: string;
  offStreetName?: string;
  officeAddressLine1?: string;
  officeCity?: string;
  officeDistrict?: string;
  officeState?: string;
  officeCountry?: string;
  officePincode?: string;
  officePhone?: string;
  officeMobile?: string;
  officeFax?: string;
  copyResToOffice?: boolean;
  copyResToCorrespond?: boolean;
  copyOffToCorrespond?: boolean;
  corrDoorNo?: string;
  corrStreetName?: string;
  correspondAddressLine1?: string;
  correspondCity?: string;
  correspondDistrict?: string;
  correspondState?: string;
  correspondCountry?: string;
  correspondPincode?: string;
  correspondPhone?: string;
  correspondMobile?: string;
  organization?: string;
  department?: string;
  designation?: string;
  pfNumber?: string;
  dateOfJoining?: string;
  retirementDate?: string;
  basicSalary?: string;
  hra?: string;
  da?: string;
  othersAllowance?: string;
  deductions?: string;
  netSalary?: string;
  itPan?: string;
  tanNumber?: string;
  firmName?: string;
  businessNature?: string;
  businessCapital?: string;
  businessIncome?: string;
  businessItPan?: string;
};

/*
 * This function is used to define the MemberFormValues type.
*/
export type MemberFormValues = {
  memberCode: string;
  memberType: string;
  memberName: string;
  namePrefix: NamePrefix;
  relationType: RelationType;
  fatherHusbandName: string;
  gender: string;
  dateOfBirth: string;
  age: string;
  maritalStatus: string;
  marriedDate: string;
  spouseName: string;
  occupation: string;
  occupationOther: string;
  mobileNumber: string;
  alternateMobile: string;
  email: string;
  emergencyContacts: EmergencyContact[];
  currentPassword: string;
  newPassword: string;
  branchId: string;
  areaId: string;
  agentId: string;
  routeId: string;
  registrationDate: string;
  status: string;
  remarks: string;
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
  currentAddressLine2: string;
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
  officeAddressLine2: string;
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
  correspondAddressLine2: string;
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
  panNumber: string;
  aadhaarNumber: string;
  drivingLicenseNumber: string;
  voterIdNumber: string;
  employeeType: string;
  employeeDetails: string;
  employeeDocuments: EmployeeDocument[];
  sameAsCurrentAddress: boolean;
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

/*
 * This function is used to define the emptyMemberMeta type.
*/
const emptyMemberMeta = (): Required<MemberRemarksMeta> => ({
  namePrefix: '',
  relationType: '',
  age: '',
  passwordSet: false,
  occupationOther: '',
  marriedDate: '',
  spouseName: '',
  drivingLicenseNumber: '',
  voterIdNumber: '',
  aadhaarNumber: '',
  panNumber: '',
  employeeType: '',
  employeeDetails: '',
  emergencyContacts: [],
  employeeDocuments: [],
  sameAsCurrentAddress: false,
  photoDataUrl: '',
  photoFileName: '',
  signatureDataUrl: '',
  signatureFileName: '',
  introducedAsAll: false,
  introducedAsMember: true,
  introducedAsAgent: false,
  introducedAsGuarantor: false,
  introducedAsStaff: false,
  resDoorNo: '',
  resStreetName: '',
  resPhone: '',
  offDoorNo: '',
  offStreetName: '',
  officeAddressLine1: '',
  officeCity: '',
  officeDistrict: '',
  officeState: '',
  officeCountry: 'India',
  officePincode: '',
  officePhone: '',
  officeMobile: '',
  officeFax: '',
  copyResToOffice: false,
  copyResToCorrespond: false,
  copyOffToCorrespond: false,
  corrDoorNo: '',
  corrStreetName: '',
  correspondAddressLine1: '',
  correspondCity: '',
  correspondDistrict: '',
  correspondState: '',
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
  basicSalary: '',
  hra: '',
  da: '',
  othersAllowance: '',
  deductions: '',
  netSalary: '',
  itPan: '',
  tanNumber: '',
  firmName: '',
  businessNature: '',
  businessCapital: '',
  businessIncome: '',
  businessItPan: '',
});

/*
 * This function is used to define the parseMemberRemarksMeta type.
*/
export const parseMemberRemarksMeta = (
  remarks: string | null | undefined
): { notes: string; meta: Required<MemberRemarksMeta> } => {
  const text = remarks ?? '';
  const start = text.indexOf(META_START);
  const end = text.indexOf(META_END);
  if (start === -1 || end === -1 || end <= start) {
    return { notes: text, meta: emptyMemberMeta() };
  }
  const json = text.slice(start + META_START.length, end).trim();
  const notes = `${text.slice(0, start)}${text.slice(end + META_END.length)}`.trim();
  try {
    const parsed = JSON.parse(json) as MemberRemarksMeta;
    return { notes, meta: { ...emptyMemberMeta(), ...parsed } };
  } catch {
    return { notes: text, meta: emptyMemberMeta() };
  }
};

/*
 * This function is used to define the encodeMemberRemarksMeta type.
*/
export const encodeMemberRemarksMeta = (notes: string, meta: MemberRemarksMeta) => {
  const payload = `${META_START}\n${JSON.stringify(meta)}\n${META_END}`;
  const trimmed = notes.trim();
  return trimmed ? `${trimmed}\n${payload}` : payload;
};

/*
 * This function is used to define the computeAgeFromDob type.
*/
export const computeAgeFromDob = (dateOfBirth: string): string => {
  if (!dateOfBirth) return '';
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return '';
  const today = new Date();
  let years = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    years -= 1;
  }
  return years >= 0 ? String(years) : '';
};

/*
 * This function is used to define the parseNum type.
*/
const parseNum = (value: string): number => {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};

/*
 * This function is used to define the computeNetSalary type.
*/
export const computeNetSalary = (values: Pick<
  MemberFormValues,
  'basicSalary' | 'hra' | 'da' | 'othersAllowance' | 'deductions'
>): string => {
  const total =
    parseNum(values.basicSalary) +
    parseNum(values.hra) +
    parseNum(values.da) +
    parseNum(values.othersAllowance) -
    parseNum(values.deductions);
  return total ? String(total) : '';
};

/*
 * This function is used to define the generateMemberCode type.
*/
export const generateMemberCode = (memberId?: number) => {
  if (memberId && Number.isInteger(memberId) && memberId > 0) {
    return `MEM${String(memberId).padStart(3, '0')}`;
  }
  return '';
};

/*
 * This function is used to define the createEmergencyContact type.
*/
export const createEmergencyContact = (): EmergencyContact => ({
  id: `ec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  personName: '',
  mobile: '',
  relationship: '',
});

/*
 * This function is used to define the createEmployeeDocument type.
*/
export const createEmployeeDocument = (
  documentLabel = ''
): EmployeeDocument => ({
  id: `ed-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  documentLabel,
  fileName: '',
  dataUrl: '',
});

/*
 * This function is used to define the mediaForMeta type.
*/
const mediaForMeta = (dataUrl: string, fileName: string) => {
  if (!dataUrl.trim()) {
    return { dataUrl: '', fileName: '' };
  }
  if (dataUrl.length > MAX_MEDIA_META_CHARS) {
    return { dataUrl: '', fileName: fileName.trim() || 'upload.bin' };
  }
  return { dataUrl, fileName: fileName.trim() };
};

/*
 * This function is used to define the splitOccupation type.
*/
const splitOccupation = (occupation: string | null | undefined) => {
  const raw = (occupation ?? '').trim();
  if (!raw) return { occupation: '', occupationOther: '' };
  if ((MEMBER_OCCUPATION_OPTIONS as readonly string[]).includes(raw) && raw !== 'Other') {
    return { occupation: raw, occupationOther: '' };
  }
  if (raw === 'Other') return { occupation: 'Other', occupationOther: '' };
  return { occupation: 'Other', occupationOther: raw };
};

/*
 * This function is used to define the emptyMemberForm type.
*/
export const emptyMemberForm = (): MemberFormValues => ({
  memberCode: '',
  memberType: 'Individual',
  memberName: '',
  namePrefix: '',
  relationType: '',
  fatherHusbandName: '',
  gender: '',
  dateOfBirth: '',
  age: '',
  maritalStatus: '',
  marriedDate: '',
  spouseName: '',
  occupation: '',
  occupationOther: '',
  mobileNumber: '',
  alternateMobile: '',
  email: '',
  emergencyContacts: [createEmergencyContact()],
  currentPassword: '',
  newPassword: '',
  branchId: '',
  areaId: '',
  agentId: '',
  routeId: '',
  registrationDate: new Date().toISOString().slice(0, 10),
  status: 'Active',
  remarks: '',
  password: '',
  confirmPassword: '',
  passwordSet: false,
  photoDataUrl: '',
  photoFileName: '',
  signatureDataUrl: '',
  signatureFileName: '',
  introducedAsAll: false,
  introducedAsMember: true,
  introducedAsAgent: false,
  introducedAsGuarantor: false,
  introducedAsStaff: false,
  resDoorNo: '',
  resStreetName: '',
  resPhone: '',
  currentAddressLine1: '',
  currentAddressLine2: '',
  currentCity: '',
  currentDistrict: '',
  currentState: '',
  currentCountry: 'India',
  currentPincode: '',
  copyResToOffice: false,
  copyResToCorrespond: false,
  copyOffToCorrespond: false,
  offDoorNo: '',
  offStreetName: '',
  officeAddressLine1: '',
  officeAddressLine2: '',
  officeCity: '',
  officeDistrict: '',
  officeState: '',
  officeCountry: 'India',
  officePincode: '',
  officePhone: '',
  officeMobile: '',
  officeFax: '',
  corrDoorNo: '',
  corrStreetName: '',
  correspondAddressLine1: '',
  correspondAddressLine2: '',
  correspondCity: '',
  correspondDistrict: '',
  correspondState: '',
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
  basicSalary: '',
  hra: '',
  da: '',
  othersAllowance: '',
  deductions: '',
  netSalary: '',
  itPan: '',
  tanNumber: '',
  firmName: '',
  businessNature: '',
  businessCapital: '',
  businessIncome: '',
  businessItPan: '',
  panNumber: '',
  aadhaarNumber: '',
  drivingLicenseNumber: '',
  voterIdNumber: '',
  employeeType: '',
  employeeDetails: '',
  employeeDocuments: [],
  sameAsCurrentAddress: false,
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

/*
 * This function is used to define the metaFromValues type.
*/
const metaFromValues = (values: MemberFormValues): MemberRemarksMeta => {
  const photo = mediaForMeta(values.photoDataUrl, values.photoFileName);
  const signature = mediaForMeta(values.signatureDataUrl, values.signatureFileName);
  const passwordSet = Boolean(values.password.trim()) || values.passwordSet;

  return {
    namePrefix: values.namePrefix,
    relationType: values.relationType,
    age: values.age || computeAgeFromDob(values.dateOfBirth),
    passwordSet,
    occupationOther: values.occupation === 'Other' ? values.occupationOther.trim() : '',
    marriedDate: values.marriedDate,
    spouseName: values.spouseName,
    drivingLicenseNumber: values.drivingLicenseNumber,
    voterIdNumber: values.voterIdNumber,
    aadhaarNumber: values.aadhaarNumber,
    panNumber: values.panNumber,
    employeeType: values.employeeType,
    employeeDetails: values.employeeDetails,
    emergencyContacts: values.emergencyContacts,
    employeeDocuments: values.employeeDocuments.map((doc) => ({
      id: doc.id,
      documentLabel: doc.documentLabel || '',
      fileName: doc.fileName,
      dataUrl: doc.dataUrl.length > MAX_MEDIA_META_CHARS ? '' : doc.dataUrl,
    })),
    sameAsCurrentAddress: values.sameAsCurrentAddress,
    photoDataUrl: photo.dataUrl,
    photoFileName: photo.fileName,
    signatureDataUrl: signature.dataUrl,
    signatureFileName: signature.fileName,
    introducedAsAll: values.introducedAsAll,
    introducedAsMember: values.introducedAsMember,
    introducedAsAgent: values.introducedAsAgent,
    introducedAsGuarantor: values.introducedAsGuarantor,
    introducedAsStaff: values.introducedAsStaff,
    resDoorNo: values.resDoorNo,
    resStreetName: values.resStreetName,
    resPhone: values.resPhone,
    offDoorNo: values.offDoorNo,
    offStreetName: values.offStreetName,
    officeAddressLine1: values.officeAddressLine1,
    officeCity: values.officeCity,
    officeDistrict: values.officeDistrict,
    officeState: values.officeState,
    officeCountry: values.officeCountry,
    officePincode: values.officePincode,
    officePhone: values.officePhone,
    officeMobile: values.officeMobile,
    officeFax: values.officeFax,
    copyResToOffice: values.copyResToOffice,
    copyResToCorrespond: values.copyResToCorrespond,
    copyOffToCorrespond: values.copyOffToCorrespond,
    corrDoorNo: values.corrDoorNo,
    corrStreetName: values.corrStreetName,
    correspondAddressLine1: values.correspondAddressLine1,
    correspondCity: values.correspondCity,
    correspondDistrict: values.correspondDistrict,
    correspondState: values.correspondState,
    correspondCountry: values.correspondCountry,
    correspondPincode: values.correspondPincode,
    correspondPhone: values.correspondPhone,
    correspondMobile: values.correspondMobile,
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
    itPan: values.itPan,
    tanNumber: values.tanNumber,
    firmName: values.firmName,
    businessNature: values.businessNature,
    businessCapital: values.businessCapital,
    businessIncome: values.businessIncome,
    businessItPan: values.businessItPan,
  };
};

/*
 * This function is used to define the detailToMemberForm type.
*/
export const detailToMemberForm = (detail: MemberDetail): MemberFormValues => {
  const { notes, meta } = parseMemberRemarksMeta(detail.remarks);
  const current =
    detail.addresses.find((item) => item.addressType === 'Current') ?? detail.addresses[0];
  const permanent = detail.addresses.find((item) => item.addressType === 'Permanent');
  const bank = detail.bankAccounts[0];
  const nominee = detail.nominees[0];
  const age = meta.age || computeAgeFromDob(detail.dateOfBirth ?? '');
  const { occupation, occupationOther } = splitOccupation(detail.occupation);
  const resolvedOccupationOther = occupationOther || meta.occupationOther || '';

  return {
    ...emptyMemberForm(),
    memberCode: detail.memberCode ?? '',
    memberType: detail.memberType ?? 'Individual',
    memberName: detail.memberName ?? '',
    namePrefix: meta.namePrefix,
    relationType: meta.relationType,
    fatherHusbandName: detail.fatherHusbandName ?? '',
    gender: detail.gender ?? '',
    dateOfBirth: detail.dateOfBirth ?? '',
    age,
    maritalStatus: detail.maritalStatus ?? '',
    marriedDate: meta.marriedDate,
    spouseName: meta.spouseName,
    occupation,
    occupationOther: resolvedOccupationOther,
    mobileNumber: detail.mobileNumber ?? '',
    alternateMobile: detail.alternateMobile ?? '',
    email: detail.email ?? '',
    emergencyContacts:
      meta.emergencyContacts?.length > 0 ? meta.emergencyContacts : [createEmergencyContact()],
    currentPassword: '',
    newPassword: '',
    branchId: detail.branchId ? String(detail.branchId) : '',
    areaId: detail.areaId ? String(detail.areaId) : '',
    agentId: detail.agentId ? String(detail.agentId) : '',
    routeId: detail.routeId ? String(detail.routeId) : '',
    registrationDate: detail.registrationDate ?? '',
    status: detail.status ?? 'Active',
    remarks: notes,
    password: '',
    confirmPassword: '',
    passwordSet: meta.passwordSet,
    photoDataUrl: meta.photoDataUrl,
    photoFileName: meta.photoFileName,
    signatureDataUrl: meta.signatureDataUrl,
    signatureFileName: meta.signatureFileName,
    introducedAsAll: Boolean(meta.introducedAsAll),
    introducedAsMember: meta.introducedAsMember !== false,
    introducedAsAgent: Boolean(meta.introducedAsAgent),
    introducedAsGuarantor: Boolean(meta.introducedAsGuarantor),
    introducedAsStaff: Boolean(meta.introducedAsStaff),
    sameAsCurrentAddress: meta.sameAsCurrentAddress,
    resDoorNo: meta.resDoorNo,
    resStreetName: meta.resStreetName,
    resPhone: meta.resPhone,
    currentAddressLine1: current?.addressLine1 ?? '',
    currentAddressLine2: current?.addressLine2 ?? '',
    currentCity: current?.city ?? '',
    currentDistrict: current?.district ?? '',
    currentState: current?.state ?? '',
    currentCountry: current?.country ?? 'India',
    currentPincode: current?.pincode ?? '',
    copyResToOffice: meta.copyResToOffice,
    copyResToCorrespond: meta.copyResToCorrespond || meta.sameAsCurrentAddress,
    copyOffToCorrespond: meta.copyOffToCorrespond,
    offDoorNo: meta.offDoorNo,
    offStreetName: meta.offStreetName,
    officeAddressLine1: meta.officeAddressLine1,
    officeAddressLine2: '',
    officeCity: meta.officeCity,
    officeDistrict: meta.officeDistrict,
    officeState: meta.officeState,
    officeCountry: meta.officeCountry || 'India',
    officePincode: meta.officePincode,
    officePhone: meta.officePhone,
    officeMobile: meta.officeMobile,
    officeFax: meta.officeFax,
    corrDoorNo: meta.corrDoorNo,
    corrStreetName: meta.corrStreetName,
    correspondAddressLine1: permanent?.addressLine1 ?? meta.correspondAddressLine1,
    correspondAddressLine2: permanent?.addressLine2 ?? '',
    correspondCity: permanent?.city ?? meta.correspondCity,
    correspondDistrict: permanent?.district ?? meta.correspondDistrict,
    correspondState: permanent?.state ?? meta.correspondState,
    correspondCountry: (permanent?.country ?? meta.correspondCountry) || 'India',
    correspondPincode: permanent?.pincode ?? meta.correspondPincode,
    correspondPhone: meta.correspondPhone,
    correspondMobile: meta.correspondMobile,
    organization: meta.organization,
    department: meta.department,
    designation: meta.designation,
    pfNumber: meta.pfNumber,
    dateOfJoining: meta.dateOfJoining,
    retirementDate: meta.retirementDate,
    basicSalary: meta.basicSalary,
    hra: meta.hra,
    da: meta.da,
    othersAllowance: meta.othersAllowance,
    deductions: meta.deductions,
    netSalary:
      meta.netSalary ||
      computeNetSalary({
        basicSalary: meta.basicSalary,
        hra: meta.hra,
        da: meta.da,
        othersAllowance: meta.othersAllowance,
        deductions: meta.deductions,
      }),
    itPan: meta.itPan || meta.panNumber,
    tanNumber: meta.tanNumber,
    firmName: meta.firmName,
    businessNature: meta.businessNature,
    businessCapital: meta.businessCapital,
    businessIncome: meta.businessIncome,
    businessItPan: meta.businessItPan,
    panNumber: meta.panNumber || meta.itPan || '',
    aadhaarNumber: meta.aadhaarNumber || '',
    drivingLicenseNumber: meta.drivingLicenseNumber,
    voterIdNumber: meta.voterIdNumber,
    employeeType: meta.employeeType,
    employeeDetails: meta.employeeDetails,
    employeeDocuments: (meta.employeeDocuments ?? []).map((doc) => ({
      id: doc.id || `ed-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      documentLabel: doc.documentLabel || '',
      fileName: doc.fileName || '',
      dataUrl: doc.dataUrl || '',
    })),
    kycStatus: detail.kyc?.verificationStatus ?? 'Pending',
    accountHolderName: bank?.accountHolderName ?? '',
    bankName: bank?.bankName ?? '',
    bankBranchName: bank?.branchName ?? '',
    ifsc: bank?.ifsc ?? '',
    accountNumber: '',
    accountType: bank?.accountType ?? 'Savings',
    nomineeName: nominee?.nomineeName ?? '',
    nomineeRelationship: nominee?.relationship ?? '',
    nomineeMobile: nominee?.mobile ?? '',
  };
};

/*
 * This function is used to define the buildMemberPayload type.
*/
export const buildMemberPayload = (values: MemberFormValues): Record<string, unknown> => {
  const occupationValue =
    values.occupation === 'Other'
      ? values.occupationOther.trim() || 'Other'
      : values.occupation.trim();
  const panForKyc =
    values.panNumber.trim() || values.itPan.trim() || values.businessItPan.trim() || null;
  const passwordToSave = values.newPassword.trim() || values.password.trim();

  return {
    memberCode: values.memberCode.trim() || undefined,
    memberType: values.memberType.trim() || 'Individual',
    memberName: values.memberName.trim(),
    fatherHusbandName: values.fatherHusbandName.trim() || null,
    gender: values.gender.trim() || null,
    dateOfBirth: values.dateOfBirth || null,
    maritalStatus: values.maritalStatus.trim() || null,
    occupation: occupationValue || null,
    mobileNumber: values.mobileNumber.trim(),
    alternateMobile: values.alternateMobile.trim() || null,
    email: values.email.trim() || null,
    branchId: Number(values.branchId),
    areaId: values.areaId ? Number(values.areaId) : null,
    agentId: values.agentId ? Number(values.agentId) : null,
    routeId: values.routeId ? Number(values.routeId) : null,
    registrationDate: values.registrationDate || null,
    status: values.status,
    remarks: encodeMemberRemarksMeta(values.remarks, {
      ...metaFromValues(values),
      passwordSet: Boolean(passwordToSave) || values.passwordSet,
      copyResToCorrespond: values.sameAsCurrentAddress,
    }),
    currentAddress: {
      addressLine1: [values.resDoorNo, values.resStreetName].filter(Boolean).join(', ') ||
        values.currentAddressLine1.trim() ||
        null,
      addressLine2: values.currentAddressLine2.trim() || null,
      city: values.currentCity.trim() || null,
      district: values.currentDistrict.trim() || null,
      state: values.currentState.trim() || null,
      pincode: values.currentPincode.trim() || null,
      country: values.currentCountry.trim() || 'India',
    },
    permanentAddress: {
      addressLine1: [values.corrDoorNo, values.corrStreetName].filter(Boolean).join(', ') ||
        values.correspondAddressLine1.trim() ||
        null,
      addressLine2: values.correspondAddressLine2.trim() || null,
      city: values.correspondCity.trim() || null,
      district: values.correspondDistrict.trim() || null,
      state: values.correspondState.trim() || null,
      pincode: values.correspondPincode.trim() || null,
      country: values.correspondCountry.trim() || 'India',
    },
    kyc: {
      panNumber: panForKyc,
      aadhaarNumber: values.aadhaarNumber.trim() || null,
      verificationStatus: values.kycStatus || 'Pending',
    },
    bankAccount: {
      accountHolderName: values.accountHolderName.trim() || null,
      bankName: values.bankName.trim() || null,
      branchName: values.bankBranchName.trim() || null,
      ifsc: values.ifsc.trim() || null,
      accountNumber: values.accountNumber.trim() || null,
      accountType: values.accountType.trim() || null,
    },
    nominee: {
      nomineeName: values.nomineeName.trim() || null,
      relationship: values.nomineeRelationship.trim() || null,
      mobile: values.nomineeMobile.trim() || null,
    },
  };
};

/*
 * This function is used to define the MemberListFilters type.
*/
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

  nextCode: () =>
    api
      .get('/members/next-code')
      .then(
        (response) =>
          unwrapApiData<{ memberCode: string; nextMemberId: number }>(response.data)
      ),

  checkMobile: (mobile: string, excludeMemberId?: number) =>
    api
      .get('/members/check-mobile', {
        params: { mobile, excludeMemberId: excludeMemberId || undefined },
      })
      .then(
        (response) =>
          unwrapApiData<{
            exists: boolean;
            memberId: number | null;
            memberCode: string | null;
            memberName: string | null;
            mobileNumber: string;
          }>(response.data)
      ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/members', payload)
      .then((response) => unwrapApiData<{ memberId: number; memberCode?: string }>(response.data)),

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

  activate: async (memberId: number) => {
    const detail = await memberApi.get(memberId);
    const values = detailToMemberForm(detail);
    values.status = 'Active';
    return memberApi.update(memberId, buildMemberPayload(values));
  },

  remove: (memberId: number) =>
    api
      .delete(`/members/${memberId}`)
      .then((response) => unwrapApiData<{ memberId: number }>(response.data)),
};