import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type GuarantorListRecord = {
  guarantorId: number;
  guarantorCode: string;
  guarantorName: string;
  guarantorType: string;
  mobileNumber: string;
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
};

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

  deactivate: (guarantorId: number) =>
    api
      .patch(`/guarantors/${guarantorId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ guarantorId: number; guarantorStatus: string }>(response.data)
      ),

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
