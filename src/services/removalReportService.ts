/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the RemovalReportLookups type.
*/
export type RemovalReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    branchId: number;
  }>;
  removedMembers: Array<{
    removalId: number;
    groupId: number;
    groupCode: string;
    ticketNumber: string;
    subscriberName: string;
    branchId: number;
  }>;
  dateRanges: string[];
  reportOrders: string[];
};

/*
 * This function is used to define the RemovalMemberListRow type.
*/
export type RemovalMemberListRow = {
  groupName: string;
  chitNo: string;
  enrolDate: string | null;
  cancelDate: string | null;
  subscriberName: string;
  agentName: string;
  paid: number;
  authorize: string;
  reason: string;
};

/*
 * This function is used to define the ReallotmentRow type.
*/
export type ReallotmentRow = {
  reAllottedDate: string | null;
  cancelDate: string | null;
  enrolDate: string | null;
  groupName: string;
  chitNo: string;
  subscriberName: string;
  agentName: string;
};

/*
 * This function is used to define the RemovalAccountCopyResult type.
*/
export type RemovalAccountCopyResult = {
  header: {
    subscriberName: string;
    address: string;
    agentName: string;
    agentCode: string;
    chitReference: string;
    groupValue: number;
    noOfInstallments: number;
    byeLawNo: string;
    byeLawDate: string | null;
    commencement: string | null;
    closingDate: string | null;
    enrolDate: string | null;
    lpDate: string | null;
    paidUpTo: number;
    position: string;
    cancelDate: string | null;
    authorizedBy: string;
    reason: string;
  };
  receipts: Array<{
    date: string | null;
    receiptNo: string;
    mode: string;
    chequeNo: string;
    monthYear: string;
    dividend: number;
    netPayable: number;
    subAmt: number;
    penInc: number;
    others: number;
    discount: number;
    rectTotal: number;
    creditOrDue: number;
    remarks: string;
  }>;
  receiptTotals: {
    dividend: number;
    netPayable: number;
    subAmt: number;
    penInc: number;
    others: number;
    discount: number;
    rectTotal: number;
  };
  dueSchedule: Array<{
    installmentNo: number;
    month: string;
    dividend: number;
    netDue: number;
  }>;
  dueTotal: number;
  auctionParticulars: {
    dateOfAuction: string | null;
    chitAmount: number;
    companyCommission: number;
    dividendToMembers: number;
    bidPayable: number;
  } | null;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const removalReportApi = {
  lookups: (branchId?: number) =>
    get<RemovalReportLookups>('/removal-reports/lookups', {
      branchId: branchId || undefined,
    }),

  memberList: (params: Record<string, unknown>) =>
    get<{ data: RemovalMemberListRow[]; totals: { paid: number } }>(
      '/removal-reports/member-list',
      params
    ),

  reallotmentRegister: (params: Record<string, unknown>) =>
    get<{ data: ReallotmentRow[] }>('/removal-reports/reallotment-register', params),

  memberAccountCopy: (params: Record<string, unknown>) =>
    get<RemovalAccountCopyResult>('/removal-reports/member-account-copy', params),
};
