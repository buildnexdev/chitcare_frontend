/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account voucher service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AccountVoucherType type.
*/
export type AccountVoucherType =
  | 'CashReceipt'
  | 'CashPayment'
  | 'PettyCashReceipt'
  | 'PettyCashPayment'
  | 'BankDeposit'
  | 'BankPayment'
  | 'Journal';

/*
 * This function is used to define the AccountVoucherLine type.
*/
export type AccountVoucherLine = {
  lineId?: number;
  accountId: string;
  accountName: string;
  narration: string;
  amount: string;
  debitAmount: string;
  creditAmount: string;
  chequeNumber: string;
  chequeDate: string;
  chequeBank: string;
  chequePlace: string;
  sortOrder?: number;
};

/*
 * This function is used to define the AccountVoucherRecord type.
*/
export type AccountVoucherRecord = {
  voucherId: number;
  voucherType: AccountVoucherType;
  transactionCode: string;
  branchId: number;
  branchName: string | null;
  headerAccountId: number | null;
  headerAccountName: string | null;
  voucherDate: string | null;
  voucherSeries: string;
  voucherNo: number;
  currentBalanceLabel: string | null;
  grandTotal: number;
  headerNarration: string | null;
  status: string;
  createdBy: number | null;
  createdByName: string | null;
  createdAt: string | null;
  modifiedBy: number | null;
  modifiedByName: string | null;
  updatedAt: string | null;
  lines: Array<{
    lineId: number;
    accountId: number | null;
    accountName: string;
    narration: string | null;
    amount: number;
    debitAmount?: number;
    creditAmount?: number;
    chequeNumber: string | null;
    chequeDate: string | null;
    chequeBank: string | null;
    chequePlace: string | null;
    sortOrder: number;
  }>;
};

/*
 * This function is used to define the AccountVoucherFormValues type.
*/
export type AccountVoucherFormValues = {
  branchId: string;
  headerAccountId: string;
  headerAccountName: string;
  voucherDate: string;
  voucherSeries: string;
  voucherNo: string;
  currentBalanceLabel: string;
  headerNarration: string;
  grandTotal: string;
  lines: AccountVoucherLine[];
};

/*
 * This function is used to define the defaultVoucherSeries type.
*/
export const defaultVoucherSeries = (voucherType: AccountVoucherType) => {
  const yy = String(new Date().getFullYear()).slice(-2);
  switch (voucherType) {
    case 'CashReceipt':
      return `CR-${yy}`;
    case 'CashPayment':
      return `CP-${yy}`;
    case 'PettyCashReceipt':
      return `PCR-${yy}`;
    case 'PettyCashPayment':
      return `PCP-${yy}`;
    case 'BankDeposit':
      return `BD-${yy}`;
    case 'BankPayment':
      return `BP-${yy}`;
    case 'Journal':
      return `JV-${yy}`;
    default:
      return `VCH-${yy}`;
  }
};

/*
 * This function is used to define the emptyVoucherLine type.
*/
export const emptyVoucherLine = (): AccountVoucherLine => ({
  accountId: '',
  accountName: '',
  narration: '',
  amount: '',
  debitAmount: '',
  creditAmount: '',
  chequeNumber: '',
  chequeDate: '',
  chequeBank: '',
  chequePlace: '',
});

/*
 * This function is used to define the emptyAccountVoucherForm type.
*/
export const emptyAccountVoucherForm = (voucherType: AccountVoucherType): AccountVoucherFormValues => ({
  branchId: '',
  headerAccountId: '',
  headerAccountName: '',
  voucherDate: new Date().toISOString().slice(0, 10),
  voucherSeries: defaultVoucherSeries(voucherType),
  voucherNo: '',
  currentBalanceLabel: '',
  headerNarration: '',
  grandTotal: '0',
  lines: [emptyVoucherLine()],
});

/*
 * This function is used to define the recordToAccountVoucherForm type.
*/
export const recordToAccountVoucherForm = (record: AccountVoucherRecord): AccountVoucherFormValues => ({
  branchId: String(record.branchId || ''),
  headerAccountId: record.headerAccountId ? String(record.headerAccountId) : '',
  headerAccountName: record.headerAccountName ?? '',
  voucherDate: record.voucherDate ? String(record.voucherDate).slice(0, 10) : '',
  voucherSeries: record.voucherSeries || '',
  voucherNo: String(record.voucherNo ?? ''),
  currentBalanceLabel: record.currentBalanceLabel ?? '',
  headerNarration: record.headerNarration ?? '',
  grandTotal: String(record.grandTotal ?? 0),
  lines:
    record.lines?.length > 0
      ? record.lines.map((line) => ({
          lineId: line.lineId,
          accountId: line.accountId != null ? String(line.accountId) : '',
          accountName: line.accountName ?? '',
          narration: line.narration ?? '',
          amount: String(line.amount ?? ''),
          debitAmount:
            line.debitAmount != null && line.debitAmount > 0
              ? String(line.debitAmount)
              : record.voucherType === 'Journal'
                ? ''
                : String(line.amount ?? ''),
          creditAmount:
            line.creditAmount != null && line.creditAmount > 0 ? String(line.creditAmount) : '',
          chequeNumber: line.chequeNumber ?? '',
          chequeDate: line.chequeDate ? String(line.chequeDate).slice(0, 10) : '',
          chequeBank: line.chequeBank ?? '',
          chequePlace: line.chequePlace ?? '',
          sortOrder: line.sortOrder,
        }))
      : [emptyVoucherLine()],
});

/*
 * This function is used to define the sumVoucherLineAmounts type.
*/
export const sumVoucherLineAmounts = (lines: AccountVoucherLine[]) =>
  lines.reduce((total, line) => total + Number(line.amount || 0), 0);

/*
 * This function is used to define the sumVoucherLineDebits type.
*/
export const sumVoucherLineDebits = (lines: AccountVoucherLine[]) =>
  lines.reduce((total, line) => total + Number(line.debitAmount || 0), 0);

/*
 * This function is used to define the sumVoucherLineCredits type.
*/
export const sumVoucherLineCredits = (lines: AccountVoucherLine[]) =>
  lines.reduce((total, line) => total + Number(line.creditAmount || 0), 0);

/*
 * This function is used to define the journalLineHasValue type.
*/
const journalLineHasValue = (line: AccountVoucherLine) =>
  Number(line.debitAmount || 0) > 0 || Number(line.creditAmount || 0) > 0;

/*
 * This function is used to define the buildAccountVoucherPayload type.
*/
export const buildAccountVoucherPayload = (
  voucherType: AccountVoucherType,
  values: AccountVoucherFormValues
) => {
  const isJournal = voucherType === 'Journal';
  const linePayload = values.lines
    .filter((line) =>
      isJournal ? journalLineHasValue(line) : Number(line.amount || 0) > 0
    )
    .map((line, index) => ({
      accountId: line.accountId ? Number(line.accountId) : null,
      accountName: line.accountName.trim() || null,
      narration: line.narration.trim() || null,
      amount: Number(line.amount || 0),
      debitAmount: Number(line.debitAmount || 0),
      creditAmount: Number(line.creditAmount || 0),
      chequeNumber: line.chequeNumber.trim() || null,
      chequeDate: line.chequeDate || null,
      chequeBank: line.chequeBank.trim() || null,
      chequePlace: line.chequePlace.trim() || null,
      sortOrder: index,
    }));

  return {
    voucherType,
    branchId: values.branchId ? Number(values.branchId) : null,
    headerAccountId: values.headerAccountId ? Number(values.headerAccountId) : null,
    headerAccountName: values.headerAccountName.trim() || null,
    voucherDate: values.voucherDate || null,
    voucherSeries: values.voucherSeries.trim() || defaultVoucherSeries(voucherType),
    voucherNo: values.voucherNo ? Number(values.voucherNo) : null,
    currentBalanceLabel: values.currentBalanceLabel.trim() || null,
    headerNarration: values.headerNarration.trim() || null,
    grandTotal: isJournal
      ? linePayload.reduce((total, line) => total + line.debitAmount, 0)
      : sumVoucherLineAmounts(values.lines),
    lines: linePayload,
  };
};

export const accountVoucherApi = {
  list: (params: Record<string, unknown>) =>
    api
      .get('/account-vouchers', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: AccountVoucherRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api.get(`/account-vouchers/${id}`).then((r) => unwrapApiData<AccountVoucherRecord>(r.data)),

  nextNumber: (branchId: number, voucherType: AccountVoucherType, series?: string) =>
    api
      .get('/account-vouchers/next-number', {
        params: { branchId, voucherType, series: series || defaultVoucherSeries(voucherType) },
      })
      .then((r) => unwrapApiData<{ voucherSeries: string; voucherNo: number }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/account-vouchers', payload).then((r) => unwrapApiData<AccountVoucherRecord>(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/account-vouchers/${id}`, payload).then((r) => unwrapApiData<AccountVoucherRecord>(r.data)),

  remove: (id: number) =>
    api.delete(`/account-vouchers/${id}`).then((r) => unwrapApiData(r.data)),
};