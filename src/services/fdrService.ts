/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the fdr service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const FDR_STATUSES = ['Active', 'Matured', 'Closed', 'Renewed'] as const;

/*
 * This function is used to define the FdrStatus type.
*/
export type FdrStatus = (typeof FDR_STATUSES)[number];

export const VERIFICATION_STATUSES = ['Pending', 'Verified', 'Rejected'] as const;

/*
 * This function is used to define the VerificationStatus type.
*/
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const DEPOSIT_TYPES = ['Cumulative', 'Non-Cumulative'] as const;

/*
 * This function is used to define the DepositType type.
*/
export type DepositType = (typeof DEPOSIT_TYPES)[number];

export const INTEREST_PAYMENT_FREQUENCIES = [
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
  'At Maturity',
] as const;

/*
 * This function is used to define the FdrHistoryItem type.
*/
export type FdrHistoryItem = {
  historyId: number;
  changeType: string;
  fromStatus: string | null;
  toStatus: string | null;
  snapshot: Record<string, unknown> | null;
  remarks: string | null;
  changedBy: number | null;
  changedAt: string;
};

/*
 * This function is used to define the FdrRecord type.
*/
export type FdrRecord = {
  fdrId: number;
  fdrCode: string;
  fdrNumber: string;
  fdrDate: string;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  psoId: number | null;
  psoNumber: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  bankId: number | null;
  bankName: string | null;
  bankBranch: string | null;
  depositorName: string;
  depositAmount: number;
  interestRate: number;
  depositType: string;
  depositPeriod: number;
  depositStartDate: string;
  maturityDate: string;
  maturityAmount: number;
  interestPaymentFrequency: string | null;
  accountNumber: string | null;
  accountNumberMasked: string | null;
  ifscCode: string | null;
  nomineeName: string | null;
  fdrCertificateNumber: string | null;
  documentFileName: string | null;
  documentFilePath: string | null;
  remarks: string | null;
  fdrStatus: FdrStatus;
  verificationStatus: VerificationStatus;
  verifiedBy: number | null;
  verifiedByName: string | null;
  verificationDate: string | null;
  renewedFromFdrId: number | null;
  renewedToFdrId: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  history?: FdrHistoryItem[];
};

/*
 * This function is used to define the FdrFormValues type.
*/
export type FdrFormValues = {
  fdrCode: string;
  fdrNumber: string;
  fdrDate: string;
  groupId: string;
  psoId: string;
  branchId: string;
  bankId: string;
  bankName: string;
  bankBranch: string;
  depositorName: string;
  depositAmount: string;
  interestRate: string;
  depositType: string;
  depositPeriod: string;
  depositStartDate: string;
  maturityDate: string;
  maturityAmount: string;
  interestPaymentFrequency: string;
  accountNumber: string;
  ifscCode: string;
  nomineeName: string;
  fdrCertificateNumber: string;
  remarks: string;
  fdrStatus: FdrStatus;
  verificationStatus: VerificationStatus;
  verifiedBy: string;
  verificationDate: string;
  fdrDocument: File | null;
  removeDocument: boolean;
  /** Renew helper — new FDR number when renewing from this record */
  renewFdrNumber: string;
  /** Renew helper — new maturity date when renewing */
  renewMaturityDate: string;
};

/*
 * This function is used to define the emptyFdrForm type.
*/
export const emptyFdrForm = (): FdrFormValues => ({
  fdrCode: '',
  fdrNumber: '',
  fdrDate: '',
  groupId: '',
  psoId: '',
  branchId: '',
  bankId: '',
  bankName: '',
  bankBranch: '',
  depositorName: '',
  depositAmount: '',
  interestRate: '',
  depositType: 'Cumulative',
  depositPeriod: '',
  depositStartDate: '',
  maturityDate: '',
  maturityAmount: '',
  interestPaymentFrequency: '',
  accountNumber: '',
  ifscCode: '',
  nomineeName: '',
  fdrCertificateNumber: '',
  remarks: '',
  fdrStatus: 'Active',
  verificationStatus: 'Pending',
  verifiedBy: '',
  verificationDate: '',
  fdrDocument: null,
  removeDocument: false,
  renewFdrNumber: '',
  renewMaturityDate: '',
});

/*
 * This function is used to define the recordToFdrForm type.
*/
export const recordToFdrForm = (record: FdrRecord): FdrFormValues => ({
  fdrCode: record.fdrCode ?? '',
  fdrNumber: record.fdrNumber ?? '',
  fdrDate: record.fdrDate ? String(record.fdrDate).slice(0, 10) : '',
  groupId: record.groupId ? String(record.groupId) : '',
  psoId: record.psoId ? String(record.psoId) : '',
  branchId: record.branchId ? String(record.branchId) : '',
  bankId: record.bankId ? String(record.bankId) : '',
  bankName: record.bankName ?? '',
  bankBranch: record.bankBranch ?? '',
  depositorName: record.depositorName ?? '',
  depositAmount: record.depositAmount != null ? String(record.depositAmount) : '',
  interestRate: record.interestRate != null ? String(record.interestRate) : '',
  depositType: record.depositType ?? 'Cumulative',
  depositPeriod: record.depositPeriod != null ? String(record.depositPeriod) : '',
  depositStartDate: record.depositStartDate
    ? String(record.depositStartDate).slice(0, 10)
    : '',
  maturityDate: record.maturityDate ? String(record.maturityDate).slice(0, 10) : '',
  maturityAmount: record.maturityAmount != null ? String(record.maturityAmount) : '',
  interestPaymentFrequency: record.interestPaymentFrequency ?? '',
  accountNumber: record.accountNumber ?? '',
  ifscCode: record.ifscCode ?? '',
  nomineeName: record.nomineeName ?? '',
  fdrCertificateNumber: record.fdrCertificateNumber ?? '',
  remarks: record.remarks ?? '',
  fdrStatus: record.fdrStatus ?? 'Active',
  verificationStatus: record.verificationStatus ?? 'Pending',
  verifiedBy: record.verifiedBy ? String(record.verifiedBy) : '',
  verificationDate: record.verificationDate
    ? String(record.verificationDate).slice(0, 10)
    : '',
  fdrDocument: null,
  removeDocument: false,
  renewFdrNumber: '',
  renewMaturityDate: '',
});

/*
 * This function is used to define the buildFdrFormData type.
*/
export const buildFdrFormData = (values: FdrFormValues) => {
  const formData = new FormData();
  formData.append('fdrCode', values.fdrCode.trim());
  formData.append('fdrNumber', values.fdrNumber.trim());
  formData.append('fdrDate', values.fdrDate);
  formData.append('groupId', values.groupId);
  formData.append('psoId', values.psoId);
  formData.append('branchId', values.branchId);
  formData.append('bankId', values.bankId);
  formData.append('bankName', values.bankName.trim());
  formData.append('bankBranch', values.bankBranch.trim());
  formData.append('depositorName', values.depositorName.trim());
  formData.append('depositAmount', values.depositAmount);
  formData.append('interestRate', values.interestRate);
  formData.append('depositType', values.depositType);
  formData.append('depositPeriod', values.depositPeriod);
  formData.append('depositStartDate', values.depositStartDate);
  formData.append('maturityDate', values.maturityDate);
  formData.append('maturityAmount', values.maturityAmount);
  formData.append('interestPaymentFrequency', values.interestPaymentFrequency.trim());
  formData.append('accountNumber', values.accountNumber.trim());
  formData.append('ifscCode', values.ifscCode.trim());
  formData.append('nomineeName', values.nomineeName.trim());
  formData.append('fdrCertificateNumber', values.fdrCertificateNumber.trim());
  formData.append('remarks', values.remarks.trim());
  formData.append('fdrStatus', values.fdrStatus);
  formData.append('verificationStatus', values.verificationStatus);
  formData.append('verifiedBy', values.verifiedBy);
  formData.append('verificationDate', values.verificationDate);
  if (values.fdrDocument) {
    formData.append('fdrDocument', values.fdrDocument);
  } else if (values.removeDocument) {
    formData.append('removeDocument', 'true');
  }
  return formData;
};

/*
 * This function is used to define the buildFdrRenewFormData type.
*/
export const buildFdrRenewFormData = (values: {
  fdrNumber: string;
  maturityDate: string;
  fdrDate?: string;
  depositAmount?: string;
  interestRate?: string;
  depositType?: string;
  depositPeriod?: string;
  depositStartDate?: string;
  maturityAmount?: string;
  interestPaymentFrequency?: string;
  bankBranch?: string;
  depositorName?: string;
  accountNumber?: string;
  ifscCode?: string;
  nomineeName?: string;
  fdrCertificateNumber?: string;
  remarks?: string;
  fdrDocument?: File | null;
}) => {
  const formData = new FormData();
  formData.append('fdrNumber', values.fdrNumber.trim());
  formData.append('maturityDate', values.maturityDate);
  if (values.fdrDate) formData.append('fdrDate', values.fdrDate);
  if (values.depositAmount) formData.append('depositAmount', values.depositAmount);
  if (values.interestRate) formData.append('interestRate', values.interestRate);
  if (values.depositType) formData.append('depositType', values.depositType);
  if (values.depositPeriod) formData.append('depositPeriod', values.depositPeriod);
  if (values.depositStartDate) formData.append('depositStartDate', values.depositStartDate);
  if (values.maturityAmount) formData.append('maturityAmount', values.maturityAmount);
  if (values.interestPaymentFrequency) {
    formData.append('interestPaymentFrequency', values.interestPaymentFrequency);
  }
  if (values.bankBranch) formData.append('bankBranch', values.bankBranch);
  if (values.depositorName) formData.append('depositorName', values.depositorName);
  if (values.accountNumber) formData.append('accountNumber', values.accountNumber);
  if (values.ifscCode) formData.append('ifscCode', values.ifscCode);
  if (values.nomineeName) formData.append('nomineeName', values.nomineeName);
  if (values.fdrCertificateNumber) {
    formData.append('fdrCertificateNumber', values.fdrCertificateNumber);
  }
  if (values.remarks) formData.append('remarks', values.remarks);
  if (values.fdrDocument) formData.append('fdrDocument', values.fdrDocument);
  return formData;
};

/** Resolve `/uploads/...` paths against the API host (not the web origin). */
export const resolveUploadUrl = (filePath: string | null | undefined) => {
  if (!filePath) return null;
  if (/^https?:\/\//i.test(filePath)) return filePath;
  const apiBase = String(import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(
    /\/$/,
    ''
  );
  const origin = apiBase.replace(/\/api$/i, '');
  const path = filePath.startsWith('/') ? filePath : `/${filePath}`;
  return `${origin}${path}`;
};

/*
 * This function is used to define the FdrListParams type.
*/
export type FdrListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  groupId?: number;
  psoId?: number;
  fdrStatus?: string;
};

export const fdrApi = {
  list: (params: FdrListParams = {}) =>
    api.get('/fdr', { params }).then(
      (response) =>
        unwrapApiData<{
          data: FdrRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  get: (fdrId: number) =>
    api.get(`/fdr/${fdrId}`).then((response) => unwrapApiData<FdrRecord>(response.data)),

  create: (formData: FormData) =>
    api
      .post('/fdr', formData)
      .then((response) =>
        unwrapApiData<{ fdrId: number; fdrCode: string; fdrNumber: string }>(response.data)
      ),

  update: (fdrId: number, formData: FormData) =>
    api
      .put(`/fdr/${fdrId}`, formData)
      .then((response) => unwrapApiData<{ fdrId: number }>(response.data)),

  uploadDocument: (fdrId: number, formData: FormData) =>
    api
      .patch(`/fdr/${fdrId}/document`, formData)
      .then((response) =>
        unwrapApiData<{
          fdrId: number;
          documentFileName: string;
          documentFilePath: string;
        }>(response.data)
      ),

  mature: (fdrId: number, remarks?: string) =>
    api
      .patch(`/fdr/${fdrId}/mature`, { remarks })
      .then((response) =>
        unwrapApiData<{ fdrId: number; fdrStatus: FdrStatus }>(response.data)
      ),

  close: (fdrId: number, remarks?: string) =>
    api
      .patch(`/fdr/${fdrId}/close`, { remarks })
      .then((response) =>
        unwrapApiData<{ fdrId: number; fdrStatus: FdrStatus }>(response.data)
      ),

  renew: (fdrId: number, formData: FormData) =>
    api
      .post(`/fdr/${fdrId}/renew`, formData)
      .then((response) =>
        unwrapApiData<{
          fdrId: number;
          fdrCode: string;
          fdrNumber: string;
          renewedFromFdrId: number;
        }>(response.data)
      ),
};
