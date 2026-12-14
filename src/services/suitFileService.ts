/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const CASE_STATUSES = [
  'Draft',
  'Filed',
  'Pending',
  'Hearing',
  'Judgment',
  'Settled',
  'Closed',
] as const;

/*
 * This function is used to define the SuitFileRecord type.
*/
export type SuitFileRecord = {
  suitFileId: number;
  suitFileCode: string;
  branchId: number;
  branchName: string | null;
  chitGroupId: number;
  chitGroupCode: string | null;
  chitGroupName: string | null;
  groupMemberId: number;
  memberId: number;
  chitNumber: string | null;
  subscriberName: string;
  chitReference: string;
  suitCauseId: number | null;
  suitCauseName: string | null;
  courtId: number | null;
  courtName: string | null;
  advocateId: number | null;
  advocateName: string | null;
  suitNumber: string | null;
  suitFileDate: string | null;
  principalAmount: number;
  legalCostAmount: number;
  incCharges: number;
  miscellaneous: number;
  claimAmount: number;
  dueAmount: number;
  paidUpTo: string | null;
  chitAmount: number;
  lessPaid: number;
  lessAtCredit: number;
  previousDue: number;
  interestAmount: number;
  legalNoticeDate: string | null;
  caseStatus: string;
  documentSuitAgreement: string | null;
  documentPaymentStatement: string | null;
  documentLegalNotice: string | null;
  documentCourtFiling: string | null;
  documentOther: string | null;
  legalHandoverId: number | null;
  remarks: string | null;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the SuitFileFormValues type.
*/
export type SuitFileFormValues = {
  suitFileCode: string;
  branchId: string;
  chitGroupId: string;
  groupMemberId: string;
  chitNumber: string;
  subscriberName: string;
  suitCauseId: string;
  courtId: string;
  advocateId: string;
  suitNumber: string;
  suitFileDate: string;
  principalAmount: string;
  legalCostAmount: string;
  incCharges: string;
  miscellaneous: string;
  claimAmount: string;
  dueAmount: string;
  paidUpTo: string;
  chitAmount: string;
  lessPaid: string;
  lessAtCredit: string;
  previousDue: string;
  interestAmount: string;
  legalNoticeDate: string;
  caseStatus: string;
  documentSuitAgreement: string;
  documentPaymentStatement: string;
  documentLegalNotice: string;
  documentCourtFiling: string;
  documentOther: string;
  remarks: string;
};

/*
 * This function is used to define the emptySuitFileForm type.
*/
export const emptySuitFileForm = (): SuitFileFormValues => ({
  suitFileCode: '',
  branchId: '',
  chitGroupId: '',
  groupMemberId: '',
  chitNumber: '',
  subscriberName: '',
  suitCauseId: '',
  courtId: '',
  advocateId: '',
  suitNumber: '',
  suitFileDate: new Date().toISOString().slice(0, 10),
  principalAmount: '0',
  legalCostAmount: '0',
  incCharges: '0',
  miscellaneous: '0',
  claimAmount: '0',
  dueAmount: '0',
  paidUpTo: '',
  chitAmount: '0',
  lessPaid: '0',
  lessAtCredit: '0',
  previousDue: '0',
  interestAmount: '0',
  legalNoticeDate: new Date().toISOString().slice(0, 10),
  caseStatus: 'Draft',
  documentSuitAgreement: '',
  documentPaymentStatement: '',
  documentLegalNotice: '',
  documentCourtFiling: '',
  documentOther: '',
  remarks: '',
});

export const suitFileApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suite-file/suit-files', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SuitFileRecord[];
            page: number;
            pageSize: number;
            total: number;
            caseStatuses: string[];
          }>(response.data)
      ),

  get: (suitFileId: number) =>
    api
      .get(`/suite-file/suit-files/${suitFileId}`)
      .then((response) => unwrapApiData<SuitFileRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/suite-file/suit-files', payload)
      .then(
        (response) =>
          unwrapApiData<{ suitFileId: number; suitFileCode: string }>(response.data)
      ),

  update: (suitFileId: number, payload: Record<string, unknown>) =>
    api
      .put(`/suite-file/suit-files/${suitFileId}`, payload)
      .then((response) => unwrapApiData<{ suitFileId: number }>(response.data)),

  remove: (suitFileId: number) =>
    api
      .delete(`/suite-file/suit-files/${suitFileId}`)
      .then((response) => unwrapApiData(response.data)),
};
