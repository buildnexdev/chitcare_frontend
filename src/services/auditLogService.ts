/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the audit log service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AuditLogRecord type.
*/
export type AuditLogRecord = {
  auditLogId: number;
  userName: string;
  moduleName: string;
  pageName: string;
  action: string;
  recordId: string;
  oldValue: string;
  newValue: string;
  branchName: string | null;
  ipAddress: string;
  dateTime: string;
};

export const auditLogApi = {
  lookups: () => api.get('/audit-logs/lookups').then((response) => unwrapApiData(response.data)),

  list: (
    options: {
      page?: number;
      pageSize?: number;
      search?: string;
      userId?: string;
      branchId?: string;
      moduleName?: string;
      action?: string;
      dateFrom?: string;
      dateTo?: string;
    } = {}
  ) =>
    api.get('/audit-logs', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: AuditLogRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),
};
