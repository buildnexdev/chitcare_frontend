import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const HANDOVER_STATUSES = ['Draft', 'Submitted', 'Accepted', 'Rejected'] as const;

export type InstallmentRow = {
  installment: number;
  dueAmount: number;
  paidAmount: number;
  balance: number;
  status: string;
};

export type GroupMemberOption = {
  groupMemberId: number;
  memberId: number;
  memberCode: string | null;
  chitNumber: string | null;
  subscriberName: string;
  enrollmentDate: string | null;
  subscriptionAmount: number;
  memberStatus: string;
};

export type FinancePreview = {
  groupMemberId: number;
  groupId: number;
  memberId: number;
  branchId: number;
  chitNumber: string | null;
  subscriberName: string;
  memberAddress?: string | null;
  chitAgreementDate: string | null;
  rateOfInterest: number;
  principalOutstanding: number;
  totalDues: number;
  totalPaidAmount: number;
  interestAmount: number;
  penaltyAmount: number;
  otherCharges: number;
  totalClaimAmount: number;
  runningInstallment?: string | null;
  paidUpTo?: string | null;
  payable?: number | null;
  paid?: number | null;
  balance?: number | null;
  flAmount?: number | null;
  principalAmount?: number | null;
  dueFrom?: string | null;
  dueDays?: number | null;
  installmentHistory: InstallmentRow[];
};

export type LegalHandoverRecord = {
  handoverId: number;
  handoverReference: string;
  branchId: number;
  branchName: string | null;
  chitGroupId: number;
  chitGroupCode: string | null;
  chitGroupName: string | null;
  groupMemberId: number;
  memberId: number;
  chitNumber: string | null;
  subscriberName: string;
  chitAgreementDate: string | null;
  declarationDate: string | null;
  rateOfInterest: number;
  principalOutstanding: number;
  totalDues: number;
  totalPaidAmount: number;
  interestAmount: number;
  penaltyAmount: number;
  otherCharges: number;
  totalClaimAmount: number;
  handoverDate: string | null;
  legalDepartmentId: number | null;
  legalDepartmentName: string | null;
  assignedAdvocateId: number | null;
  assignedAdvocateName: string | null;
  handoverRemarks: string | null;
  supportingDocuments: string | null;
  handoverStatus: string;
  installmentHistory: InstallmentRow[];
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type LegalHandoverFormValues = {
  handoverReference: string;
  branchId: string;
  chitGroupId: string;
  groupMemberId: string;
  chitNumber: string;
  subscriberName: string;
  chitAgreementDate: string;
  declarationDate: string;
  rateOfInterest: string;
  principalOutstanding: string;
  totalDues: string;
  totalPaidAmount: string;
  interestAmount: string;
  penaltyAmount: string;
  otherCharges: string;
  totalClaimAmount: string;
  handoverDate: string;
  legalDepartmentId: string;
  assignedAdvocateId: string;
  handoverRemarks: string;
  supportingDocuments: string;
  handoverStatus: string;
};

export const emptyLegalHandoverForm = (): LegalHandoverFormValues => ({
  handoverReference: '',
  branchId: '',
  chitGroupId: '',
  groupMemberId: '',
  chitNumber: '',
  subscriberName: '',
  chitAgreementDate: '',
  declarationDate: '',
  rateOfInterest: '12',
  principalOutstanding: '0',
  totalDues: '0',
  totalPaidAmount: '0',
  interestAmount: '0',
  penaltyAmount: '0',
  otherCharges: '0',
  totalClaimAmount: '0',
  handoverDate: new Date().toISOString().slice(0, 10),
  legalDepartmentId: '',
  assignedAdvocateId: '',
  handoverRemarks: '',
  supportingDocuments: '',
  handoverStatus: 'Draft',
});

export const legalHandoverApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suite-file/legal-handovers', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: LegalHandoverRecord[];
            page: number;
            pageSize: number;
            total: number;
            handoverStatuses: string[];
          }>(response.data)
      ),

  get: (handoverId: number) =>
    api
      .get(`/suite-file/legal-handovers/${handoverId}`)
      .then((response) => unwrapApiData<LegalHandoverRecord>(response.data)),

  groupMembers: (groupId: number) =>
    api
      .get('/suite-file/legal-handovers/lookups/group-members', { params: { groupId } })
      .then((response) => unwrapApiData<{ data: GroupMemberOption[] }>(response.data)),

  financePreview: (groupMemberId: number, rateOfInterest?: number) =>
    api
      .get('/suite-file/legal-handovers/lookups/finance-preview', {
        params: { groupMemberId, rateOfInterest },
      })
      .then((response) => unwrapApiData<FinancePreview>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/suite-file/legal-handovers', payload)
      .then(
        (response) =>
          unwrapApiData<{ handoverId: number; handoverReference: string }>(response.data)
      ),

  update: (handoverId: number, payload: Record<string, unknown>) =>
    api
      .put(`/suite-file/legal-handovers/${handoverId}`, payload)
      .then((response) => unwrapApiData<{ handoverId: number }>(response.data)),

  remove: (handoverId: number) =>
    api
      .delete(`/suite-file/legal-handovers/${handoverId}`)
      .then((response) => unwrapApiData(response.data)),
};
