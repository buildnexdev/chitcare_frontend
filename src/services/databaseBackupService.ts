/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the database backup service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the DatabaseBackupRecord type.
*/
export type DatabaseBackupRecord = {
  backupId: number;
  backupName: string;
  fileName: string | null;
  filePath: string | null;
  fileSize: number;
  note: string | null;
  status: string;
  createdAt: string | null;
};

export const databaseBackupApi = {
  list: () =>
    api
      .get('/database-backups')
      .then((r) => unwrapApiData<{ data: DatabaseBackupRecord[] }>(r.data)),

  create: (payload: { backupName?: string; note?: string }) =>
    api.post('/database-backups', payload).then((r) => unwrapApiData(r.data)),
};
