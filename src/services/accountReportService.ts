/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AccountReportLookups type.
*/
export type AccountReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  accounts: Array<{ accountId: number; accountName: string; accountType: string }>;
  bankAccounts?: Array<{ accountId: number; accountName: string; accountType: string }>;
  dateRanges?: string[];
  chequeTypes?: string[];
  expandLevels: string[];
  accountSelectModes: string[];
};

/*
 * This function is used to define the CompanyInfo type.
*/
export type CompanyInfo = {
  companyName: string;
  companyAddress: string;
  phoneNumber?: string;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const accountReportApi = {
  lookups: () => get<AccountReportLookups>('/account-reports/lookups'),

  balanceSheet: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      uptoDate: string | null;
      liabilities: Array<{ particulars: string; amount: number }>;
      assets: Array<{ particulars: string; amount: number }>;
      liabilityTotal: number;
      assetTotal: number;
    }>('/account-reports/balance-sheet', params),

  verticalBalanceSheet: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      uptoDate: string | null;
      sections: Array<{
        title: string;
        lines: Array<{ name: string; amount: number; isHeader?: boolean; isTotal?: boolean }>;
        total: number;
      }>;
    }>('/account-reports/vertical-balance-sheet', params),

  profitLoss: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      uptoDate: string | null;
      left: Array<{ particulars: string; amount: number }>;
      right: Array<{ particulars: string; amount: number }>;
      leftTotal: number;
      rightTotal: number;
    }>('/account-reports/profit-loss', params),

  trialBalance: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      rows: Array<{ particulars: string; debit: number; credit: number }>;
      totals: { debit: number; credit: number };
    }>('/account-reports/trial-balance', params),

  cashBook: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      title: string;
      data: Array<{
        particulars: string;
        openingBalance: string;
        debit: number;
        credit: number;
        closingBalance: string;
      }>;
      totals: {
        openingBalance: string;
        debit: number;
        credit: number;
        closingBalance: string;
      };
    }>('/account-reports/cash-book', params),

  bankBook: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      title: string;
      data: Array<{
        particulars: string;
        openingBalance: string;
        debit: number;
        credit: number;
        closingBalance: string;
      }>;
      totals: {
        openingBalance: string;
        debit: number;
        credit: number;
        closingBalance: string;
      };
    }>('/account-reports/bank-book', params),

  dayBook: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      uptoDate: string | null;
      data: Array<{
        date: string | null;
        voucherNo: string;
        particulars: string;
        type: string;
        debit: number;
        credit: number;
      }>;
    }>('/account-reports/day-book', params),

  pettyCashBook: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      data: Array<{
        date: string | null;
        particulars: string;
        voucherType: string;
        voucherNo: string;
        debit: number;
        credit: number;
        closingBalance: string;
      }>;
    }>('/account-reports/petty-cash-book', params),

  pettyCashLedger: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      data: Array<{
        accountName: string;
        lines: Array<{
          date: string | null;
          particulars: string;
          voucherNo: string;
          debit: number;
          credit: number;
          closingBalance: string;
        }>;
      }>;
    }>('/account-reports/petty-cash-ledger', params),

  jvRegister: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      data: Array<{
        date: string | null;
        voucherNo: string;
        accountNarration: string;
        debit: number;
        credit: number;
      }>;
    }>('/account-reports/jv-register', params),

  brs: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      bankAccountName: string | null;
      dateRange: string;
      chequeType: string;
      openingBalance: number;
      data: Array<{
        date: string | null;
        status: string;
        account: string;
        chequeNo: string;
        bank: string;
        deposits: number;
        withdrawals: number;
      }>;
      summary: {
        balanceAsPerBooks: number;
        depositedButNotCredited: number;
        issuedButNotDebited: number;
        difference: number;
        onHandCheques: number;
        depositedButNoStatus: number;
        honoredCheques: number;
        returnedCheques: number;
        issuedButNoStatus: number;
        clearedCheques: number;
        disHonoredCheques: number;
      };
    }>('/account-reports/brs', params),
};
