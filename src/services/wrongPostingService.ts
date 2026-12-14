/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the wrong posting service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the WrongPostingRecord type.
*/
export type WrongPostingRecord = {
  wrongPostingId: number;
  branchId: number;
  branchName: string | null;
  postedDate: string | null;
  creditAmount: number;
  debitAmount: number;
  voucherRef: string | null;
  remarks: string | null;
  status: string;
};

export const wrongPostingApi = {
  list: (branchId: number) =>
    api
      .get('/wrong-postings', { params: { branchId } })
      .then((r) => unwrapApiData<{ data: WrongPostingRecord[] }>(r.data)),

  correct: (ids: number[]) =>
    api.post('/wrong-postings/correct', { ids }).then((r) => unwrapApiData(r.data)),
};
