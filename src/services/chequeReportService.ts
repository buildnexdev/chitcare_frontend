/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cheque report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ChequeReportLookups type.
*/
export type ChequeReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  banks: Array<{
    bankId: number;
    bankName: string;
    bankCode: string;
    bankShortName: string;
  }>;
  dateRanges: string[];
  reportOrders: string[];
};

/*
 * This function is used to define the HonoredChequeRow type.
*/
export type HonoredChequeRow = {
  receiptNo: string;
  receiptDate: string | null;
  chitRef: string;
  amount: number;
  depDate: string | null;
  hrDate: string | null;
  chequeNo: string;
  bank: string;
  branch: string;
};

/*
 * This function is used to define the ReturnedChequeRow type.
*/
export type ReturnedChequeRow = {
  returnDate: string | null;
  bank: string;
  branch: string;
  chequeNo: string;
  amount: number;
  chitReference: string;
  subName: string;
  receiptNo: string;
  receiptDate: string | null;
  reason: string;
};

/*
 * This function is used to define the BankWiseDcrRow type.
*/
export type BankWiseDcrRow = {
  receiptDate: string | null;
  receiptNumber: string;
  chitReference: string;
  subscriberName: string;
  receiptAmount: number;
  chequeNo: string;
  chequeDate: string | null;
  depDate: string | null;
  returnDate: string | null;
  reasons: string;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const chequeReportApi = {
  lookups: (branchId?: number) =>
    get<ChequeReportLookups>('/cheque-reports/lookups', {
      branchId: branchId || undefined,
    }),

  honoredRegister: (params: Record<string, unknown>) =>
    get<{ data: HonoredChequeRow[] }>('/cheque-reports/honored-register', params),

  returnStatement: (params: Record<string, unknown>) =>
    get<{ data: ReturnedChequeRow[] }>('/cheque-reports/return-statement', params),

  bankWiseDcr: (params: Record<string, unknown>) =>
    get<{
      data: BankWiseDcrRow[];
      groups: Array<{ date: string; rows: BankWiseDcrRow[]; subtotal: number }>;
      total: number;
    }>('/cheque-reports/bank-wise-dcr', params),
};
