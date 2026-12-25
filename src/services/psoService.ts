/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pso service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const PSO_STATUSES = ['Pending', 'Approved', 'Rejected', 'Expired'] as const;

/*
 * This function is used to define the PsoStatus type.
*/
export type PsoStatus = (typeof PSO_STATUSES)[number];

export const REGISTRAR_OFFICES = [
  'Registrar of Chits - Chennai',
  'Registrar of Chits - Coimbatore',
  'Registrar of Chits - Madurai',
  'Registrar of Chits - Trichy',
  'Registrar of Chits - Salem',
  'Other',
] as const;

export const SECURITY_DEPOSIT_TYPES = [
  'Fixed Deposit',
  'Bank Guarantee',
  'Cash Deposit',
  'Government Bond',
  'Other',
] as const;

/*
 * This function is used to define the PsoHistoryItem type.
*/
export type PsoHistoryItem = {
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
 * This function is used to define the PsoRecord type.
*/
export type PsoRecord = {
  psoId: number;
  psoNumber: string;
  psoDate: string;
  psoValidityDate: string;
  registrarOffice: string;
  applicationReferenceNumber: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  chitValue: number;
  numberOfTickets: number;
  chitDuration: number;
  numberOfInstallments: number;
  securityDepositType: string | null;
  securityDepositAmount: number | null;
  securityDepositReferenceNumber: string | null;
  remarks: string | null;
  documentFileName: string | null;
  documentFilePath: string | null;
  psoStatus: PsoStatus;
  isActive: boolean;
  isValidSanction: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  history?: PsoHistoryItem[];
};

/*
 * This function is used to define the PsoFormValues type.
*/
export type PsoFormValues = {
  psoNumber: string;
  psoDate: string;
  psoValidityDate: string;
  registrarOffice: string;
  applicationReferenceNumber: string;
  groupId: string;
  branchId: string;
  chitValue: string;
  numberOfTickets: string;
  chitDuration: string;
  numberOfInstallments: string;
  securityDepositType: string;
  securityDepositAmount: string;
  securityDepositReferenceNumber: string;
  remarks: string;
  psoStatus: PsoStatus;
  psoDocument: File | null;
  removeDocument: boolean;
};

/*
 * This function is used to define the emptyPsoForm type.
*/
export const emptyPsoForm = (): PsoFormValues => ({
  psoNumber: '',
  psoDate: '',
  psoValidityDate: '',
  registrarOffice: '',
  applicationReferenceNumber: '',
  groupId: '',
  branchId: '',
  chitValue: '',
  numberOfTickets: '',
  chitDuration: '',
  numberOfInstallments: '',
  securityDepositType: '',
  securityDepositAmount: '',
  securityDepositReferenceNumber: '',
  remarks: '',
  psoStatus: 'Pending',
  psoDocument: null,
  removeDocument: false,
});

/*
 * This function is used to define the recordToPsoForm type.
*/
export const recordToPsoForm = (record: PsoRecord): PsoFormValues => ({
  psoNumber: record.psoNumber ?? '',
  psoDate: record.psoDate ? String(record.psoDate).slice(0, 10) : '',
  psoValidityDate: record.psoValidityDate ? String(record.psoValidityDate).slice(0, 10) : '',
  registrarOffice: record.registrarOffice ?? '',
  applicationReferenceNumber: record.applicationReferenceNumber ?? '',
  groupId: record.groupId ? String(record.groupId) : '',
  branchId: record.branchId ? String(record.branchId) : '',
  chitValue: record.chitValue != null ? String(record.chitValue) : '',
  numberOfTickets: record.numberOfTickets != null ? String(record.numberOfTickets) : '',
  chitDuration: record.chitDuration != null ? String(record.chitDuration) : '',
  numberOfInstallments:
    record.numberOfInstallments != null ? String(record.numberOfInstallments) : '',
  securityDepositType: record.securityDepositType ?? '',
  securityDepositAmount:
    record.securityDepositAmount === null || record.securityDepositAmount === undefined
      ? ''
      : String(record.securityDepositAmount),
  securityDepositReferenceNumber: record.securityDepositReferenceNumber ?? '',
  remarks: record.remarks ?? '',
  psoStatus: record.psoStatus ?? 'Pending',
  psoDocument: null,
  removeDocument: false,
});

/*
 * This function is used to define the buildPsoFormData type.
*/
export const buildPsoFormData = (values: PsoFormValues) => {
  const formData = new FormData();
  formData.append('psoNumber', values.psoNumber.trim());
  formData.append('psoDate', values.psoDate);
  formData.append('psoValidityDate', values.psoValidityDate);
  formData.append('registrarOffice', values.registrarOffice.trim());
  formData.append('applicationReferenceNumber', values.applicationReferenceNumber.trim());
  formData.append('groupId', values.groupId);
  formData.append('branchId', values.branchId);
  formData.append('chitValue', values.chitValue);
  formData.append('numberOfTickets', values.numberOfTickets);
  formData.append('chitDuration', values.chitDuration);
  formData.append('numberOfInstallments', values.numberOfInstallments);
  formData.append('securityDepositType', values.securityDepositType.trim());
  formData.append('securityDepositAmount', values.securityDepositAmount.trim());
  formData.append(
    'securityDepositReferenceNumber',
    values.securityDepositReferenceNumber.trim()
  );
  formData.append('remarks', values.remarks.trim());
  formData.append('psoStatus', values.psoStatus);
  if (values.psoDocument) {
    formData.append('psoDocument', values.psoDocument);
  } else if (values.removeDocument) {
    formData.append('removeDocument', 'true');
  }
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
 * This function is used to define the PsoListParams type.
*/
export type PsoListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  groupId?: number;
  psoStatus?: string;
  isActive?: boolean | number | string;
};

export const psoApi = {
  list: (params: PsoListParams = {}) =>
    api.get('/pso', { params }).then(
      (response) =>
        unwrapApiData<{
          data: PsoRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  get: (psoId: number) =>
    api.get(`/pso/${psoId}`).then((response) => unwrapApiData<PsoRecord>(response.data)),

  nextCode: () =>
    api
      .get('/pso/next-code')
      .then((response) => unwrapApiData<{ psoNumber: string; code: string }>(response.data)),

  create: (formData: FormData) =>
    api
      .post('/pso', formData)
      .then((response) => unwrapApiData<{ psoId: number; psoNumber: string }>(response.data)),

  update: (psoId: number, formData: FormData) =>
    api
      .put(`/pso/${psoId}`, formData)
      .then((response) => unwrapApiData<{ psoId: number }>(response.data)),

  uploadDocument: (psoId: number, formData: FormData) =>
    api
      .patch(`/pso/${psoId}/document`, formData)
      .then((response) =>
        unwrapApiData<{
          psoId: number;
          documentFileName: string;
          documentFilePath: string;
        }>(response.data)
      ),

  toggleStatus: (psoId: number) =>
    api
      .patch(`/pso/${psoId}/status`)
      .then((response) => unwrapApiData<{ psoId: number; isActive: boolean }>(response.data)),
};
