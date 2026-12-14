/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the PlaceStatus type.
*/
export type PlaceStatus = 'Active' | 'Inactive';

/*
 * This function is used to define the PlaceListResult type.
*/
export type PlaceListResult<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

/*
 * This function is used to define the BaseListParams type.
*/
type BaseListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
};

/*
 * This function is used to define the PlaceCountryRecord type.
*/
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

/*
 * This function is used to define the PlaceStateRecord type.
*/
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

/*
 * This function is used to define the PlaceDistrictRecord type.
*/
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

/*
 * This function is used to define the PlaceCityRecord type.
*/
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

/*
 * This function is used to define the PlaceRouteRecord type.
*/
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

/*
 * This function is used to define the PlaceAreaRecord type.
*/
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

/*
 * This function is used to define the PlaceBankRecord type.
*/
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

/*
 * This function is used to define the PlaceCountryFormValues type.
*/
export type PlaceCountryFormValues = {
  countryCode: string;
  countryName: string;
  status: PlaceStatus;
};

/*
 * This function is used to define the emptyPlaceCountryForm type.
*/
export const emptyPlaceCountryForm = (): PlaceCountryFormValues => ({
  countryCode: '',
  countryName: '',
  status: 'Active',
});

/*
 * This function is used to define the PlaceStateFormValues type.
*/
export type PlaceStateFormValues = {
  stateCode: string;
  stateName: string;
  countryId: string;
  status: PlaceStatus;
};

/*
 * This function is used to define the emptyPlaceStateForm type.
*/
export const emptyPlaceStateForm = (): PlaceStateFormValues => ({
  stateCode: '',
  stateName: '',
  countryId: '',
  status: 'Active',
});

/*
 * This function is used to define the PlaceDistrictFormValues type.
*/
export type PlaceDistrictFormValues = {
  districtCode: string;
  districtName: string;
  countryId: string;
  stateId: string;
  status: PlaceStatus;
};

/*
 * This function is used to define the emptyPlaceDistrictForm type.
*/
export const emptyPlaceDistrictForm = (): PlaceDistrictFormValues => ({
  districtCode: '',
  districtName: '',
  countryId: '',
  stateId: '',
  status: 'Active',
});

/*
 * This function is used to define the PlaceCityFormValues type.
*/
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

/*
 * This function is used to define the emptyPlaceCityForm type.
*/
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

/*
 * This function is used to define the PlaceRouteFormValues type.
*/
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

/*
 * This function is used to define the emptyPlaceRouteForm type.
*/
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

/*
 * This function is used to define the PlaceAreaFormValues type.
*/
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

/*
 * This function is used to define the emptyPlaceAreaForm type.
*/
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

/*
 * This function is used to define the PlaceBankFormValues type.
*/
export type PlaceBankFormValues = {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  placeName: string;
  status: PlaceStatus;
};

/*
 * This function is used to define the emptyPlaceBankForm type.
*/
export const emptyPlaceBankForm = (): PlaceBankFormValues => ({
  bankName: '',
  bankCode: '',
  accountNumber: '',
  placeName: '',
  status: 'Active',
});