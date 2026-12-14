/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the payment report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the PaymentReportLookups type.
*/
export type PaymentReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  dateRanges: string[];
  reportOrders: string[];
  reportModes: string[];
};

/*
 * This function is used to define the BidPaymentRow type.
*/
export type BidPaymentRow = {
  bidderName: string;
  chitReference: string;
  auctionNumber: number;
  chitValue: number;
  maxDiscount: string;
  paidAmt: number;
  suretySubmitDate: string | null;
  paymentDate: string | null;
};

/*
 * This function is used to define the BidPaymentRegisterIIRow type.
*/
export type BidPaymentRegisterIIRow = {
  series: string;
  no: number;
  chitReference: string;
  paymentDate: string | null;
  subscriberName: string;
  amount: number;
  auctionNo: number;
  chequeNo: string;
  chequeDate: string | null;
};

/*
 * This function is used to define the BidPayableOutstandingRow type.
*/
export type BidPayableOutstandingRow = {
  subscriberName: string;
  chitReference: string;
  auctionNo: number;
  auctionDate: string | null;
  chitAmt: number;
  bidAmt: number;
  payable: number;
  paid: number;
  outstanding: number;
};

/*
 * This function is used to define the BidPayableOutstandingGroup type.
*/
export type BidPayableOutstandingGroup = {
  monthLabel: string;
  rows: BidPayableOutstandingRow[];
  subtotals: { chitAmt: number; payable: number; outstanding: number };
};

/*
 * This function is used to define the RemovalMembersPayableRow type.
*/
export type RemovalMembersPayableRow = {
  subscriberName: string;
  chitReference: string;
  removalDate: string | null;
  subscriptionAmount: number;
  charges: number;
  boc: number;
  fortified: number;
  netPayable: number;
  paid: number;
  outstanding: number;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const paymentReportApi = {
  lookups: () => get<PaymentReportLookups>('/payment-reports/lookups'),

  bidPayments: (params: Record<string, unknown>) =>
    get<{ data: BidPaymentRow[]; totals: { chitValue: number; paidAmt: number } }>(
      '/payment-reports/bid-payments',
      params
    ),

  bidPaymentsII: (params: Record<string, unknown>) =>
    get<{ data: BidPaymentRegisterIIRow[]; totals: { amount: number } }>(
      '/payment-reports/bid-payments-ii',
      params
    ),

  bidPayableOutstanding: (params: Record<string, unknown>) =>
    get<{
      groups: BidPayableOutstandingGroup[];
      totals: { chitAmt: number; payable: number; outstanding: number };
    }>('/payment-reports/bid-payable-outstanding', params),

  removalMembersPayable: (params: Record<string, unknown>) =>
    get<{
      data: RemovalMembersPayableRow[];
      totals: {
        subscriptionAmount: number;
        charges: number;
        boc: number;
        fortified: number;
        netPayable: number;
        paid: number;
        outstanding: number;
      };
    }>('/payment-reports/removal-members-payable', params),
};