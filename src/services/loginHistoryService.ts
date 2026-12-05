import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type LoginHistoryRecord = {
  loginHistoryId: number;
  userName: string;
  employeeId: string;
  branchName: string | null;
  loginDate: string | null;
  loginTime: string | null;
  logoutTime: string | null;
  ipAddress: string;
  browser: string;
  device: string;
  loginStatus: 'Success' | 'Failed';
  failureReason: string;
};

export const loginHistoryApi = {
  lookups: () =>
    api.get('/login-history/lookups').then((response) => unwrapApiData(response.data)),

  list: (
    options: {
      page?: number;
      pageSize?: number;
      search?: string;
      userId?: string;
      branchId?: string;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
    } = {}
  ) =>
    api.get('/login-history', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: LoginHistoryRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),
};
