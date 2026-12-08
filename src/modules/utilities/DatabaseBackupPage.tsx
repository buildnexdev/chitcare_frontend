import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  databaseBackupApi,
  type DatabaseBackupRecord,
} from '../../services/databaseBackupService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const PAGE_PATH = '/utilities/database-backup';

const formatBytes = (value: number) => {
  if (!value) return '0 B';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
};

export default function DatabaseBackupPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [records, setRecords] = useState<DatabaseBackupRecord[]>([]);
  const [backupName, setBackupName] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await databaseBackupApi.list();
      setRecords(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load backups.'));
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title="Database Backups"
        description="Utilities → Database Backup"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="member-receipt-panel mb-3">
        <h6 className="member-receipt-panel-title text-warning">Database Backup Details</h6>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        <div className="row g-3 mb-3">
          <div className="col-12 col-md-6">
            <label className="form-label small mb-1">Backup Name</label>
            <input
              className="form-control"
              value={backupName}
              onChange={(event) => setBackupName(event.target.value)}
              placeholder="Optional backup label"
            />
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label small mb-1">Note</label>
            <input
              className="form-control"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 justify-content-between">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setError(null);
              setSuccess(null);
              void databaseBackupApi
                .create({
                  backupName: backupName.trim() || undefined,
                  note: note.trim() || undefined,
                })
                .then(() => {
                  setSuccess('Database backup created successfully.');
                  setBackupName('');
                  setNote('');
                  return loadRecords();
                })
                .catch((err: unknown) =>
                  setError(getApiMessage(err, 'Unable to create database backup.'))
                )
                .finally(() => setBusy(false));
            }}
          >
            Create Backup
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => navigate(nav?.backTo || '/')}
          >
            Go To Back
          </button>
        </div>
      </div>

      <div className="role-table-wrap p-3">
        <h3 className="h6 mb-3 text-uppercase fw-bold">Recent Backups</h3>
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>File</th>
                <th>Status</th>
                <th className="text-end">Size</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-muted py-4">
                    No backups yet.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr key={row.backupId}>
                    <td>
                      {row.createdAt
                        ? String(row.createdAt).slice(0, 19).replace('T', ' ')
                        : '—'}
                    </td>
                    <td>{row.backupName}</td>
                    <td>{row.fileName || '—'}</td>
                    <td>{row.status}</td>
                    <td className="text-end">{formatBytes(row.fileSize)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
