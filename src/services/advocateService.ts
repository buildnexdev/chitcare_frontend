import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type AdvocateRecord = {
  advocateId: number;
  advocateCode: string;
  advocateName: string;
  advocateShort: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  appointmentDate: string | null;
  cityId: number | null;
  cityName: string | null;
  address: string | null;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdvocateFormValues = {
  advocateCode: string;
  advocateName: string;
  advocateShort: string;
  branchId: string;
  appointmentDate: string;
  cityId: string;
  cityName: string;
  address: string;
  status: string;
};

export const emptyAdvocateForm = (): AdvocateFormValues => ({
  advocateCode: '',
  advocateName: '',
  advocateShort: '',
  branchId: '',
  appointmentDate: new Date().toISOString().slice(0, 10),
  cityId: '',
  cityName: '',
  address: '',
  status: 'Active',
});

export type AdvocateListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  cityId?: number;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
};

export const advocateApi = {
  list: (params: AdvocateListParams = {}) =>
    api
      .get('/suite-file/advocates', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: AdvocateRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (advocateId: number) =>
    api
      .get(`/suite-file/advocates/${advocateId}`)
      .then((response) => unwrapApiData<AdvocateRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/suite-file/advocates', payload)
      .then((response) =>
        unwrapApiData<{ advocateId: number; advocateCode: string }>(response.data)
      ),

  update: (advocateId: number, payload: Record<string, unknown>) =>
    api
      .put(`/suite-file/advocates/${advocateId}`, payload)
      .then((response) => unwrapApiData<{ advocateId: number }>(response.data)),

  toggleStatus: (advocateId: number) =>
    api
      .patch(`/suite-file/advocates/${advocateId}/status`)
      .then((response) => unwrapApiData<{ advocateId: number; status: string }>(response.data)),

  deactivate: (advocateId: number) =>
    api
      .delete(`/suite-file/advocates/${advocateId}`)
      .then((response) =>
        unwrapApiData<{ advocateId: number; status: string }>(response.data)
      ),
};