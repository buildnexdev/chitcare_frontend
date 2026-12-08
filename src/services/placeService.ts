import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type PlaceStatus = 'Active' | 'Inactive';

export type PlaceListResult<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

type BaseListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
};

export type PlaceCountryRecord = {
  countryId: number;
  countryCode: string;
  countryName: string;
  status: PlaceStatus;
  stateCount: number;
  districtCount: number;
  cityCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type PlaceStateRecord = {
  stateId: number;
  stateCode: string;
  stateName: string;
  countryId: number;
  countryName: string | null;
  countryCode: string | null;
  status: PlaceStatus;
  districtCount: number;
  cityCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type PlaceDistrictRecord = {
  districtId: number;
  districtCode: string;
  districtName: string;
  countryId: number;
  stateId: number;
  countryName: string | null;
  countryCode: string | null;
  stateName: string | null;
  stateCode: string | null;
  status: PlaceStatus;
  cityCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type PlaceCityRecord = {
  cityId: number;
  cityCode: string;
  cityName: string;
  cityShortCode: string | null;
  pincode: string | null;
  countryId: number;
  stateId: number;
  districtId: number;
  countryName: string | null;
  stateName: string | null;
  districtName: string | null;
  status: PlaceStatus;
  routeCount: number;
  areaCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type PlaceRouteRecord = {
  routeId: number;
  routeCode: string;
  routeName: string;
  description: string | null;
  branchId: number | null;
  branchName: string | null;
  countryId: number;
  stateId: number;
  districtId: number;
  cityId: number;
  countryName: string | null;
  stateName: string | null;
  districtName: string | null;
  cityName: string | null;
  status: PlaceStatus;
  areaCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type PlaceAreaRecord = {
  areaId: number;
  areaCode: string;
  areaName: string;
  pincode: string | null;
  description: string | null;
  branchId: number | null;
  branchName: string | null;
  countryId: number;
  stateId: number;
  districtId: number;
  cityId: number;
  routeId: number | null;
  countryName: string | null;
  stateName: string | null;
  districtName: string | null;
  cityName: string | null;
  routeName: string | null;
  routeCode: string | null;
  status: PlaceStatus;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

export type PlaceBankRecord = {
  bankId: number;
  bankName: string;
  bankCode: string;
  accountNumber: string | null;
  placeName: string | null;
  status: PlaceStatus;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

const crudApi = <TRecord>(basePath: string) => ({
  list: (params: BaseListParams & Record<string, unknown> = {}) =>
    api
      .get(basePath, { params })
      .then((response) => unwrapApiData<PlaceListResult<TRecord>>(response.data)),

  get: (id: number) =>
    api.get(`${basePath}/${id}`).then((response) => unwrapApiData<TRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api.post(basePath, payload).then((response) => unwrapApiData(response.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`${basePath}/${id}`, payload).then((response) => unwrapApiData(response.data)),

  patchStatus: (id: number, status?: PlaceStatus) =>
    api
      .patch(`${basePath}/${id}/status`, status ? { status } : {})
      .then((response) => unwrapApiData<{ status: PlaceStatus }>(response.data)),

  remove: (id: number) =>
    api.delete(`${basePath}/${id}`).then((response) => unwrapApiData(response.data)),
});

export const placeCountryApi = crudApi<PlaceCountryRecord>('/places/countries');

export const placeStateApi = crudApi<PlaceStateRecord>('/places/states');

export const placeDistrictApi = crudApi<PlaceDistrictRecord>('/places/districts');

export const placeCityApi = crudApi<PlaceCityRecord>('/places/cities');

export const placeRouteApi = crudApi<PlaceRouteRecord>('/places/routes');

export const placeAreaApi = crudApi<PlaceAreaRecord>('/places/areas');

export const placeBankApi = crudApi<PlaceBankRecord>('/places/banks');

export type PlaceCountryFormValues = {
  countryCode: string;
  countryName: string;
  status: PlaceStatus;
};

export const emptyPlaceCountryForm = (): PlaceCountryFormValues => ({
  countryCode: '',
  countryName: '',
  status: 'Active',
});

export type PlaceStateFormValues = {
  stateCode: string;
  stateName: string;
  countryId: string;
  status: PlaceStatus;
};

export const emptyPlaceStateForm = (): PlaceStateFormValues => ({
  stateCode: '',
  stateName: '',
  countryId: '',
  status: 'Active',
});

export type PlaceDistrictFormValues = {
  districtCode: string;
  districtName: string;
  countryId: string;
  stateId: string;
  status: PlaceStatus;
};

export const emptyPlaceDistrictForm = (): PlaceDistrictFormValues => ({
  districtCode: '',
  districtName: '',
  countryId: '',
  stateId: '',
  status: 'Active',
});

export type PlaceCityFormValues = {
  cityCode: string;
  cityName: string;
  cityShortCode: string;
  pincode: string;
  countryId: string;
  stateId: string;
  districtId: string;
  status: PlaceStatus;
};

export const emptyPlaceCityForm = (): PlaceCityFormValues => ({
  cityCode: '',
  cityName: '',
  cityShortCode: '',
  pincode: '',
  countryId: '',
  stateId: '',
  districtId: '',
  status: 'Active',
});

export type PlaceRouteFormValues = {
  routeCode: string;
  routeName: string;
  description: string;
  branchId: string;
  countryId: string;
  stateId: string;
  districtId: string;
  cityId: string;
  status: PlaceStatus;
};

export const emptyPlaceRouteForm = (): PlaceRouteFormValues => ({
  routeCode: '',
  routeName: '',
  description: '',
  branchId: '',
  countryId: '',
  stateId: '',
  districtId: '',
  cityId: '',
  status: 'Active',
});

export type PlaceAreaFormValues = {
  areaCode: string;
  areaName: string;
  pincode: string;
  description: string;
  branchId: string;
  countryId: string;
  stateId: string;
  districtId: string;
  cityId: string;
  routeId: string;
  status: PlaceStatus;
};

export const emptyPlaceAreaForm = (): PlaceAreaFormValues => ({
  areaCode: '',
  areaName: '',
  pincode: '',
  description: '',
  branchId: '',
  countryId: '',
  stateId: '',
  districtId: '',
  cityId: '',
  routeId: '',
  status: 'Active',
});

export type PlaceBankFormValues = {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  placeName: string;
  status: PlaceStatus;
};

export const emptyPlaceBankForm = (): PlaceBankFormValues => ({
  bankName: '',
  bankCode: '',
  accountNumber: '',
  placeName: '',
  status: 'Active',
});