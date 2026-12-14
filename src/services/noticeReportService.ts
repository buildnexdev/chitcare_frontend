/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the notice report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the NoticeReportLookups type.
*/
export type NoticeReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    branchId: number;
  }>;
  noticeTypes: string[];
};

/*
 * This function is used to define the NoticeLetter type.
*/
export type NoticeLetter = {
  ticketNumber: string;
  subscriberName: string;
  chitReference: string;
  address: string;
  mailingHeader: string;
  noticeDate: string | null;
  letterText: string;
  [key: string]: unknown;
};

/*
 * This function is used to define the NoticeResult type.
*/
export type NoticeResult = {
  letters: NoticeLetter[];
  company: {
    companyName: string;
    companyAddress: string;
    phoneNumber: string;
    emailAddress: string;
  };
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const noticeReportApi = {
  lookups: (branchId?: number) =>
    get<NoticeReportLookups>('/notice-reports/lookups', {
      branchId: branchId || undefined,
    }),

  firstAuctionLetter: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/first-auction-letter', params),

  noAuctionLetter: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/no-auction-letter', params),

  openAuctionLetter: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/open-auction-letter', params),

  yearEndingNotice: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/year-ending-notice', params),

  chequeReturnLetter: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/cheque-return-letter', params),

  ucpl: (params: Record<string, unknown>) => get<NoticeResult>('/notice-reports/ucpl', params),

  prl: (params: Record<string, unknown>) => get<NoticeResult>('/notice-reports/prl', params),

  prlg: (params: Record<string, unknown>) => get<NoticeResult>('/notice-reports/prlg', params),

  mrcl: (params: Record<string, unknown>) => get<NoticeResult>('/notice-reports/mrcl', params),

  finalReminder: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/final-reminder', params),

  legalNotice: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/legal-notice', params),

  specimenA: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/specimen-a', params),

  specimenB: (params: Record<string, unknown>) =>
    get<NoticeResult>('/notice-reports/specimen-b', params),

  noticesIssuedSummary: (params: Record<string, unknown>) =>
    get<{
      data: Array<{
        sno: number;
        chargeName: string;
        noOfIssues: number;
        noticeDate: string | null;
        amount: number;
      }>;
    }>('/notice-reports/notices-issued-summary', params),

  noticesIssuedRegister: (params: Record<string, unknown>) =>
    get<{
      data: Array<{
        sno: number;
        chargeName: string;
        noticeDate: string | null;
        chitReference: string;
        subscriberName: string;
        chargeValue: number;
      }>;
      penalties: string[];
    }>('/notice-reports/notices-issued-register', params),
};
