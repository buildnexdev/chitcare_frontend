/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SelfChitPerson type.
*/
export type SelfChitPerson = {
  memberId: number;
  memberCode: string | null;
  memberName: string | null;
  fatherHusbandName: string | null;
  mobileNumber: string | null;
  place: string | null;
  addressText: string | null;
};

/*
 * This function is used to define the SelfChitRecord type.
*/
export type SelfChitRecord = {
  selfChitId: number;
  selfChitCode: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  primaryMemberId: number;
  primaryMemberCode: string | null;
  primaryMemberName: string | null;
  fatherHusbandName: string | null;
  mobileNumber: string | null;
  personCount: number;
  persons: SelfChitPerson[];
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
  primaryAddressText?: string | null;
  remarks?: string | null;
};

/*
 * This function is used to define the SelfChitPayload type.
*/
export type SelfChitPayload = {
  branchId: number;
  primaryMemberId: number;
  memberIds: number[];
  remarks?: string | null;
};

/*
 * This function is used to define the SelfChitListParams type.
*/
export type SelfChitListParams = {
  page?: number;
  pageSize?: number;
  branchId?: number;
  search?: string;
  createdFrom?: string;
  createdTo?: string;
  status?: string;
};

export const selfChitApi = {
  list: (params: SelfChitListParams = {}) =>
    api
      .get('/self-chits', { params })
      .then((response) =>
        unwrapApiData<{
          data: SelfChitRecord[];
          total: number;
          page: number;
          pageSize: number;
        }>(response.data)
      ),

  get: (selfChitId: number) =>
    api
      .get(`/self-chits/${selfChitId}`)
      .then((response) => unwrapApiData<SelfChitRecord>(response.data)),

  create: (payload: SelfChitPayload) =>
    api
      .post('/self-chits', payload)
      .then((response) => unwrapApiData<SelfChitRecord>(response.data)),

  update: (selfChitId: number, payload: SelfChitPayload) =>
    api
      .put(`/self-chits/${selfChitId}`, payload)
      .then((response) => unwrapApiData<SelfChitRecord>(response.data)),

  remove: (selfChitId: number) =>
    api
      .delete(`/self-chits/${selfChitId}`)
      .then((response) => unwrapApiData<{ selfChitId: number }>(response.data)),
};
