/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Staff registration API for details, address, documents, experience and education.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type StaffAddress = {
  addressType: string;
  doorNo: string;
  streetName: string;
  addressLine1: string;
  city: string;
  district: string;
  state: string;
  country: string;
  pincode: string;
  phone: string;
  mobile: string;
  fax: string;
};

export type StaffEducation = {
  educationId?: number;
  qualification: string;
  courseName: string;
  specialization: string;
  institutionName: string;
  universityBoard: string;
  yearOfPassing: string;
  percentage: string;
};

export type StaffExperience = {
  experienceId?: number;
  companyName: string;
  designation: string;
  department: string;
  fromDate: string;
  toDate: string;
  totalExperience: string;
  reasonForLeaving: string;
};

export type StaffDocument = {
  documentId?: number;
  documentName: string;
  documentType: string;
  documentNumber: string;
  filePath: string;
  remarks: string;
  file?: File | null;
};

export type StaffListItem = {
  staffId: number;
  staffCode: string;
  staffName: string;
  namePrefix: string | null;
  fatherHusbandName: string | null;
  mobile: string | null;
  email: string | null;
  status: string;
  dateOfJoining: string | null;
  designation: string | null;
  branchName: string | null;
  roleName: string | null;
};

export type StaffDetail = StaffListItem & {
  userId: number | null;
  branchId: number | null;
  roleId: number | null;
  relationType: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  age: string | null;
  occupation: string | null;
  occupationOther: string | null;
  alternateMobile: string | null;
  registrationDate: string | null;
  department: string | null;
  photoPath: string | null;
  signaturePath: string | null;
  addresses: Array<Partial<StaffAddress> & { addressType: string }>;
  education: StaffEducation[];
  experience: StaffExperience[];
  documents: StaffDocument[];
};

export type StaffFormValues = {
  staffCode: string;
  branchId: string;
  roleId: string;
  namePrefix: string;
  staffName: string;
  relationType: string;
  fatherHusbandName: string;
  gender: string;
  dateOfBirth: string;
  age: string;
  occupation: string;
  occupationOther: string;
  mobile: string;
  alternateMobile: string;
  email: string;
  registrationDate: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  password: string;
  confirmPassword: string;
  photoPath: string;
  signaturePath: string;
  photoFile: File | null;
  signatureFile: File | null;
  residential: StaffAddress;
  office: StaffAddress;
  correspondence: StaffAddress;
  education: StaffEducation[];
  experience: StaffExperience[];
  documents: StaffDocument[];
};

const emptyAddress = (addressType: string): StaffAddress => ({
  addressType,
  doorNo: '',
  streetName: '',
  addressLine1: '',
  city: '',
  district: '',
  state: 'Tamil Nadu',
  country: 'India',
  pincode: '',
  phone: '',
  mobile: '',
  fax: '',
});

export const emptyEducation = (): StaffEducation => ({
  qualification: '',
  courseName: '',
  specialization: '',
  institutionName: '',
  universityBoard: '',
  yearOfPassing: '',
  percentage: '',
});

export const emptyExperience = (): StaffExperience => ({
  companyName: '',
  designation: '',
  department: '',
  fromDate: '',
  toDate: '',
  totalExperience: '',
  reasonForLeaving: '',
});

export const emptyDocument = (): StaffDocument => ({
  documentName: '',
  documentType: '',
  documentNumber: '',
  filePath: '',
  remarks: '',
  file: null,
});

export const emptyStaffForm = (): StaffFormValues => ({
  staffCode: '',
  branchId: '',
  roleId: '',
  namePrefix: 'Mr.',
  staffName: '',
  relationType: 'S/o',
  fatherHusbandName: '',
  gender: 'Male',
  dateOfBirth: '',
  age: '',
  occupation: '',
  occupationOther: '',
  mobile: '',
  alternateMobile: '',
  email: '',
  registrationDate: new Date().toISOString().slice(0, 10),
  department: '',
  designation: '',
  dateOfJoining: '',
  password: '',
  confirmPassword: '',
  photoPath: '',
  signaturePath: '',
  photoFile: null,
  signatureFile: null,
  residential: emptyAddress('Residential'),
  office: emptyAddress('Office'),
  correspondence: emptyAddress('Correspondence'),
  education: [emptyEducation()],
  experience: [emptyExperience()],
  documents: [emptyDocument()],
});

const dateValue = (value: string | null | undefined) => (value ? String(value).slice(0, 10) : '');

const relationName = (value: string | null | undefined, relationType: string | null | undefined) => {
  const name = String(value ?? '').trim();
  const relation = String(relationType ?? '').trim();
  if (!name || !relation) return name;
  const prefix = new RegExp(`^${relation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i');
  return name.replace(prefix, '').trim();
};

const addressFrom = (
  rows: StaffDetail['addresses'],
  addressType: string
): StaffAddress => {
  const row = rows.find((item) => item.addressType === addressType);
  return {
    ...emptyAddress(addressType),
    doorNo: row?.doorNo ?? '',
    streetName: row?.streetName ?? '',
    addressLine1: row?.addressLine1 ?? '',
    city: row?.city ?? '',
    district: row?.district ?? '',
    state: row?.state ?? 'Tamil Nadu',
    country: row?.country ?? 'India',
    pincode: row?.pincode ?? '',
    phone: row?.phone ?? '',
    mobile: row?.mobile ?? '',
    fax: row?.fax ?? '',
  };
};

export const detailToStaffForm = (detail: StaffDetail): StaffFormValues => ({
  ...emptyStaffForm(),
  staffCode: detail.staffCode ?? '',
  branchId: detail.branchId ? String(detail.branchId) : '',
  roleId: detail.roleId ? String(detail.roleId) : '',
  namePrefix: detail.namePrefix || 'Mr.',
  staffName: detail.staffName ?? '',
  relationType: detail.relationType || 'S/o',
  fatherHusbandName: relationName(detail.fatherHusbandName, detail.relationType),
  gender: detail.gender || '',
  dateOfBirth: dateValue(detail.dateOfBirth),
  age: detail.age ?? '',
  occupation: detail.occupation ?? '',
  occupationOther: detail.occupationOther ?? '',
  mobile: detail.mobile ?? '',
  alternateMobile: detail.alternateMobile ?? '',
  email: detail.email ?? '',
  registrationDate: dateValue(detail.registrationDate),
  department: detail.department ?? '',
  designation: detail.designation ?? '',
  dateOfJoining: dateValue(detail.dateOfJoining),
  photoPath: detail.photoPath ?? '',
  signaturePath: detail.signaturePath ?? '',
  residential: addressFrom(detail.addresses ?? [], 'Residential'),
  office: addressFrom(detail.addresses ?? [], 'Office'),
  correspondence: addressFrom(detail.addresses ?? [], 'Correspondence'),
  education: detail.education?.length ? detail.education : [emptyEducation()],
  experience: detail.experience?.length
    ? detail.experience.map((row) => ({
        ...row,
        fromDate: dateValue(row.fromDate),
        toDate: dateValue(row.toDate),
      }))
    : [emptyExperience()],
  documents: detail.documents?.length
    ? detail.documents.map((row) => ({ ...row, file: null }))
    : [emptyDocument()],
});

export const buildStaffFormData = (values: StaffFormValues) => {
  const formData = new FormData();
  formData.append(
    'payload',
    JSON.stringify({
      staffCode: values.staffCode,
      branchId: values.branchId,
      roleId: values.roleId,
      namePrefix: values.namePrefix,
      staffName: values.staffName,
      relationType: values.relationType,
      fatherHusbandName: values.fatherHusbandName,
      gender: values.gender,
      dateOfBirth: values.dateOfBirth,
      age: values.age,
      occupation: values.occupation,
      occupationOther: values.occupationOther,
      mobile: values.mobile,
      alternateMobile: values.alternateMobile,
      email: values.email,
      registrationDate: values.registrationDate,
      department: values.department,
      designation: values.designation,
      dateOfJoining: values.dateOfJoining,
      password: values.password,
      photoPath: values.photoPath,
      signaturePath: values.signaturePath,
      addresses: [values.residential, values.office, values.correspondence],
      education: values.education,
      experience: values.experience,
      documents: values.documents.map((row) => ({
        documentId: row.documentId ?? null,
        documentName: row.documentName,
        documentType: row.documentType,
        documentNumber: row.documentNumber,
        filePath: row.filePath,
        remarks: row.remarks,
      })),
    })
  );
  if (values.photoFile) formData.append('photo', values.photoFile);
  if (values.signatureFile) formData.append('signature', values.signatureFile);
  values.documents.forEach((row, index) => {
    if (row.file) formData.append(`document_${index}`, row.file);
  });
  return formData;
};

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const staffApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    search?: string;
    branchId?: number;
    status?: string;
    joiningDateFrom?: string;
    joiningDateTo?: string;
  }) =>
    api.get('/staff', { params }).then((response) =>
      unwrapApiData<{ data: StaffListItem[]; page: number; pageSize: number; total: number }>(
        response.data
      )
    ),
  get: (staffId: number) =>
    api.get(`/staff/${staffId}`).then((response) => unwrapApiData<StaffDetail>(response.data)),
  create: (formData: FormData) =>
    api.post('/staff', formData, multipart).then((response) => unwrapApiData<StaffDetail>(response.data)),
  update: (staffId: number, formData: FormData) =>
    api
      .put(`/staff/${staffId}`, formData, multipart)
      .then((response) => unwrapApiData<StaffDetail>(response.data)),
  activate: (staffId: number) =>
    api.patch(`/staff/${staffId}/activate`).then((response) => unwrapApiData<StaffDetail>(response.data)),
  deactivate: (staffId: number) =>
    api
      .patch(`/staff/${staffId}/deactivate`)
      .then((response) => unwrapApiData<StaffDetail>(response.data)),
  remove: (staffId: number) =>
    api.delete(`/staff/${staffId}`).then((response) => unwrapApiData(response.data)),
};
