import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type SuitCauseRecord = {
  suitCauseId: number;
  suitCauseCode: string;
  suitCauseName: string;
  description: string | null;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SuitCauseFormValues = {
  suitCauseCode: string;
  suitCauseName: string;
  description: string;
  status: string;
};

export const emptySuitCauseForm = (): SuitCauseFormValues => ({
  suitCauseCode: '',
  suitCauseName: '',
  description: '',
  status: 'Active',
});

export type SuitCauseListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
};

export const suitCauseApi = {
  list: (params: SuitCauseListParams = {}) =>
    api
      .get('/suite-file/suit-causes', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SuitCauseRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (suitCauseId: number) =>
    api
      .get(`/suite-file/suit-causes/${suitCauseId}`)
      .then((response) => unwrapApiData<SuitCauseRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/suite-file/suit-causes', payload)
      .then((response) =>
        unwrapApiData<{ suitCauseId: number; suitCauseCode: string }>(response.data)
      ),

  update: (suitCauseId: number, payload: Record<string, unknown>) =>
    api
      .put(`/suite-file/suit-causes/${suitCauseId}`, payload)
      .then((response) => unwrapApiData<{ suitCauseId: number }>(response.data)),

  toggleStatus: (suitCauseId: number) =>
    api
      .patch(`/suite-file/suit-causes/${suitCauseId}/status`)
      .then((response) =>
        unwrapApiData<{ suitCauseId: number; status: string }>(response.data)
      ),

  deactivate: (suitCauseId: number) =>
    api
      .delete(`/suite-file/suit-causes/${suitCauseId}`)
      .then((response) =>
        unwrapApiData<{ suitCauseId: number; status: string }>(response.data)
      ),
};