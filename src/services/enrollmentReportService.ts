/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the enrollment report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the EnrollmentReportLookups type.
*/
export type EnrollmentReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    branchId: number;
    chitType: string;
    groupStatus: string;
  }>;
  agents: Array<{
    agentId: number;
    agentCode: string;
    agentName: string;
    branchId: number | null;
    agentType: string;
  }>;
  areas: Array<{
    areaId: number;
    areaCode: string;
    areaName: string;
    branchId: number;
    city: string | null;
  }>;
  reportOrders: string[];
  reportChoices: string[];
  groupStatuses: string[];
  groupChoices: string[];
  dateRanges: string[];
};

/*
 * This function is used to define the DailyRegisterRow type.
*/
export type DailyRegisterRow = {
  groupId: number;
  group: string;
  groupName: string;
  chitValue: number;
  byeLawDate: string | null;
  requiredMembers: number;
  previousEnrol: number;
  currentEnrol: number;
  totalEnrol: number;
  vacant: number;
  groupStatus: string;
};

/*
 * This function is used to define the GroupWiseMemberRow type.
*/
export type GroupWiseMemberRow = {
  sno: number;
  groupId: number;
  groupCode: string;
  chitNo: string;
  subscriberName: string;
  enrolDate: string | null;
  agentName: string;
  position: string;
  address?: string;
  city: string | null;
};

/*
 * This function is used to define the GroupWiseHeader type.
*/
export type GroupWiseHeader = {
  groupId: number;
  groupName: string;
  chitAmt: number;
  installments: number;
  commencementDate: string | null;
  auctionDay: string | null;
  terminationDate: string | null;
  auctionTime: string | null;
  byeLawDate: string | null;
  byeLawNo: string | null;
  groupStatus: string;
};

/*
 * This function is used to define the MemberAccountCopyResult type.
*/
export type MemberAccountCopyResult = {
  header: {
    subscriberName: string;
    fatherSpouseName: string;
    address: string;
    memberCode: string;
    chitReference: string;
    groupCode: string;
    ticketNumber: string;
    groupValue: number;
    noOfInstallments: number;
    byeLawNo: string;
    byeLawDate: string | null;
    commencement: string | null;
    closingDate: string | null;
    balance: number;
    balanceSide: string;
    enrolDate: string | null;
    lpDate: string | null;
    paidUpTo: number;
    position: string;
    chitType: string;
    mobile?: string;
    agentName?: string;
    agentCode?: string;
    paidAmount?: number;
    amtToBePaid?: number;
    guarantor: { name: string; contact: string } | null;
  };
  receipts: Array<{
    date: string | null;
    receiptNo: string;
    trNo?: string;
    trDate?: string | null;
    mode: string;
    chequeNo: string;
    monthYear: string;
    installmentNo?: number | null;
    dividend: number;
    netPayable: number;
    instAmt: number;
    subAmt: number;
    disc: number;
    charges: number;
    rectTotal: number;
    dividendCut?: number;
    creditOrDue: number;
    remarks: string;
    dSlipNo?: string;
    dsDate?: string | null;
  }>;
  dueInformation: {
    installmentNo: number;
    month: string | null;
    dividend: number;
    netDue: number;
    lessAtCr: number;
    penalty: number;
    totalDue: number;
  } | null;
  auctionParticulars: {
    dateOfAuction: string | null;
    chitAmount: number;
    companyCommission: number;
    dividendToMembers: number;
    bidPayable: number;
    balanceAmount: number;
    paidAmount: number;
    paymentDate: string | null;
  } | null;
  paymentPosition: Array<{
    paymentDate: string | null;
    pymtSeries: string;
    pymtNo: number;
    pymtAmt: number;
    chequeNo: string;
    issuedDate: string | null;
    bankName: string;
  }>;
};

/*
 * This function is used to define the PeriodAccountCopyRow type.
*/
export type PeriodAccountCopyRow = {
  sno: number;
  rectDate: string | null;
  recNo: string;
  receiptName: string;
  amountCollection: number;
  amountAdjustment: number;
  balanceAmount: number;
  adjustDetails: string;
};

/*
 * This function is used to define the CollectionAgentMemberRow type.
*/
export type CollectionAgentMemberRow = {
  sno: number;
  group: string;
  chitNumber: string;
  subscriberName: string;
  enrolDate: string | null;
  position: string;
  city: string;
  agentName: string;
  address?: string;
};

/*
 * This function is used to define the TransferMemberRow type.
*/
export type TransferMemberRow = {
  chitRef: string;
  transferredFrom: string;
  oldAgent: string;
  transferredTo: string;
  newAgent: string;
  date: string | null;
};

/*
 * This function is used to define the AreaWiseMemberRow type.
*/
export type AreaWiseMemberRow = {
  sno: number;
  groupName: string;
  chitNo: string;
  subName: string;
  enrolDate: string | null;
  position: string;
  address?: string;
};

/*
 * This function is used to define the VacantChitInvestmentRow type.
*/
export type VacantChitInvestmentRow = {
  chitGroup: string;
  currentInstallment: number;
  vacantDirect: string;
  memDirect: number;
  vacantCancelled: string;
  memCancelled: number;
  total: number;
  chitValue: string;
  monthlyInst: number;
  investOnEach: number;
  totalInvestment: number;
  dividend: number;
  bidAmt: number;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const enrollmentReportApi = {
  lookups: (branchId?: number) =>
    get<EnrollmentReportLookups>('/enrollment-reports/lookups', {
      branchId: branchId || undefined,
    }),

  dailyRegister: (params: Record<string, unknown>) =>
    get<{
      data: DailyRegisterRow[];
      totals: {
        chitValue: number;
        requiredMembers: number;
        previousEnrol: number;
        currentEnrol: number;
        totalEnrol: number;
        vacant: number;
      };
    }>('/enrollment-reports/daily-register', params),

  groupWiseMembers: (params: Record<string, unknown>) =>
    get<{
      groups: GroupWiseHeader[];
      members: GroupWiseMemberRow[];
      reportDate: string;
    }>('/enrollment-reports/group-wise-members', params),

  memberAccountCopy: (params: Record<string, unknown>) =>
    get<MemberAccountCopyResult>('/enrollment-reports/member-account-copy', params),

  dailyMemberAccountCopy: (params: Record<string, unknown>) =>
    get<{
      header: { chitReference: string; subscriberName: string; chitType: string };
      data: PeriodAccountCopyRow[];
      totals: { amountCollection: number; amountAdjustment: number };
    }>('/enrollment-reports/daily-member-account-copy', params),

  weeklyMemberAccountCopy: (params: Record<string, unknown>) =>
    get<{
      header: { chitReference: string; subscriberName: string; chitType: string };
      data: PeriodAccountCopyRow[];
      totals: { amountCollection: number; amountAdjustment: number };
    }>('/enrollment-reports/weekly-member-account-copy', params),

  collectionAgentMembers: (params: Record<string, unknown>) =>
    get<{ data: CollectionAgentMemberRow[] }>(
      '/enrollment-reports/collection-agent-members',
      params
    ),

  transferMembers: (params: Record<string, unknown>) =>
    get<{ data: TransferMemberRow[] }>('/enrollment-reports/transfer-members', params),

  areaWiseMembers: (params: Record<string, unknown>) =>
    get<{ data: AreaWiseMemberRow[] }>('/enrollment-reports/area-wise-members', params),

  companyInvestmentVacantChits: (params: Record<string, unknown>) =>
    get<{
      data: VacantChitInvestmentRow[];
      totals: {
        memDirect: number;
        memCancelled: number;
        total: number;
        totalInvestment: number;
        dividend: number;
        bidAmt: number;
      };
      asOnDate: string;
    }>('/enrollment-reports/company-investment-vacant-chits', params),
};
