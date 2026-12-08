import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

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
