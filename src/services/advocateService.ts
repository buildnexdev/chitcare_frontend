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
  address1: string | null;
  address2: string | null;
  address3: string | null;
  phoneOff1: string | null;
  phoneOff2: string | null;
  phoneRes1: string | null;
  phoneRes2: string | null;
  mobile: string | null;
  email: string | null;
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
  address1: string;
  address2: string;
  address3: string;
  phoneOff1: string;
  phoneOff2: string;
  phoneRes1: string;
  phoneRes2: string;
  mobile: string;
  email: string;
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
  address1: '',
  address2: '',
  address3: '',
  phoneOff1: '',
  phoneOff2: '',
  phoneRes1: '',
  phoneRes2: '',
  mobile: '',
  email: '',
  status: 'Active',
});

export type AdvocateListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  cityId?: number;
  cityName?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
};

export const joinPhones = (...values: Array<string | null | undefined>) =>
  values.map((v) => (v ?? '').trim()).filter(Boolean).join(', ') || '—';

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

  activate: (advocateId: number) => advocateApi.toggleStatus(advocateId),

  deactivate: (advocateId: number) => advocateApi.toggleStatus(advocateId),

  remove: (advocateId: number) =>
    api
      .delete(`/suite-file/advocates/${advocateId}`)
      .then((response) => unwrapApiData<{ advocateId: number }>(response.data)),
};
