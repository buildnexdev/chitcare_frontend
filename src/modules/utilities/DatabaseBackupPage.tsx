/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the database backup page for the utilities.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Archive,
  DatabaseBackup,
  History,
  Info,
  Loader2,
  NotebookPen,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  databaseBackupApi,
  type DatabaseBackupRecord,
} from '../../services/databaseBackupService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import './utilityTools.css';

const PAGE_PATH = '/utilities/database-backup';
const NAME_MAX = 150;
const NOTE_MAX = 500;

/*
 * This function is used to define the formatBytes type.
*/
const formatBytes = (value: number) => {
  if (!value) return '0 B';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
};

/*
 * This function is used to define the formatStamp type.
*/
const formatStamp = (value: string | null) =>
  value ? String(value).slice(0, 19).replace('T', ' ') : '—';

/*
 * This function is used to define the statusTone type.
*/
const statusTone = (status: string) => {
  const key = status.toLowerCase();
  if (key === 'completed') return 'is-active';
  if (key === 'failed') return 'is-inactive';
  return 'is-pending';
};

/*
 * This function is used to define the Values type.
*/
type Values = { backupName: string; note: string };

const schema = Yup.object({
  backupName: Yup.string()
    .trim()
    .max(NAME_MAX, `Max ${NAME_MAX} characters`)
    .matches(/^[A-Za-z0-9 _.()\-/:]*$/, 'Use letters, digits, spaces and - _ . ( ) / : only'),
  note: Yup.string().trim().max(NOTE_MAX, `Max ${NOTE_MAX} characters`),
});

/*
 * This function is used to define the DatabaseBackupPage type.
*/
export default function DatabaseBackupPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const backTo = nav?.backTo || '/';

  const [records, setRecords] = useState<DatabaseBackupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await databaseBackupApi.list();
      setRecords(result.data ?? []);
    } catch (err: unknown) {
      setLoadError(getApiMessage(err, 'Unable to load backups.'));
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    try {
      await databaseBackupApi.create({
        backupName: values.backupName.trim() || undefined,
        note: values.note.trim() || undefined,
      });
      notifySuccess('Database backup created successfully.');
      helpers.resetForm({ values: { backupName: '', note: '' } });
      await loadRecords();
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to create database backup.');
      helpers.setStatus(message);
      notifyError('Backup failed', message);
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const latest = records[0];
  const totalSize = records.reduce((sum, row) => sum + Number(row.fileSize || 0), 0);

  return (
    <MasterFormShell
      icon={<DatabaseBackup size={18} />}
      title="Database Backups"
      subtitle="Utilities → Database Backup"
      listPath={backTo}
      listLabel={nav ? nav.backLabel : 'Back'}
    >
      <Formik<Values>
        initialValues={{ backupName: '', note: '' }}
        validationSchema={schema}
        onSubmit={handleSubmit}
      >
        {({ values, errors, touched, isSubmitting, status }) => {
          const invalid = (name: keyof Values) => (touched[name] && errors[name] ? ' is-invalid' : '');
          return (
            <Form noValidate>
              <MasterSection
                icon={<NotebookPen size={15} />}
                title="Create Backup"
                hint="Give the backup an optional label and note so it is easy to identify later."
              >
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-5">
                    <ReqLabel htmlFor="backupName">Backup Name</ReqLabel>
                    <Field
                      id="backupName"
                      name="backupName"
                      maxLength={NAME_MAX}
                      disabled={isSubmitting}
                      placeholder="Optional — auto-named with date & time if blank"
                      className={`form-control${invalid('backupName')}`}
                    />
                    <MasterFieldError name="backupName" />
                  </div>
                  <div className="col-12 col-md-7">
                    <ReqLabel htmlFor="note">Note</ReqLabel>
                    <Field
                      as="textarea"
                      id="note"
                      name="note"
                      rows={2}
                      maxLength={NOTE_MAX}
                      disabled={isSubmitting}
                      placeholder="e.g. Before month-end closing"
                      className={`form-control${invalid('note')}`}
                    />
                    <div className="ut-char-count">
                      {values.note.length}/{NOTE_MAX}
                    </div>
                    <MasterFieldError name="note" />
                  </div>
                </div>
                <div className="ut-note mt-2">
                  <Info size={15} />
                  <span>
                    Creating a backup writes a new backup file on the server and adds it to the list
                    below. It does not change any existing data.
                  </span>
                </div>
              </MasterSection>

              {status ? (
                <div className="sc-section pt-0">
                  <div className="alert alert-danger py-2 mb-0">{status}</div>
                </div>
              ) : null}

              <MasterSection icon={<History size={15} />} title="Recent Backups">
                <div className="ut-stats">
                  <div className="mc-stat is-blue">
                    <span>Backups Listed</span>
                    <strong>{records.length}</strong>
                  </div>
                  <div className="mc-stat is-green">
                    <span>Last Backup</span>
                    <strong>{latest ? formatStamp(latest.createdAt) : '—'}</strong>
                  </div>
                  <div className="mc-stat is-amber">
                    <span>Total Size</span>
                    <strong>{formatBytes(totalSize)}</strong>
                  </div>
                </div>

                <div className="ut-section-head">
                  <span className="small text-muted">Showing the latest 50 backups, newest first.</span>
                  <button
                    type="button"
                    className="sc-btn sc-btn--ghost ut-btn-sm"
                    disabled={loading || isSubmitting}
                    onClick={() => void loadRecords()}
                  >
                    <RefreshCw size={14} />
                    Refresh
                  </button>
                </div>

                {loadError ? <div className="alert alert-danger py-2 mb-2">{loadError}</div> : null}

                <div className="ut-table-wrap">
                  <table className="cg-table enr-table">
                    <thead>
                      <tr>
                        <th className="is-center">S.No</th>
                        <th>Date</th>
                        <th>Name</th>
                        <th>Note</th>
                        <th>File</th>
                        <th>Status</th>
                        <th className="is-num">Size</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={7} className="cg-table-state">
                            <LoadingSpinner label="Loading backups…" size="sm" />
                          </td>
                        </tr>
                      ) : records.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="cg-table-state">
                            No backups yet. Create the first one above.
                          </td>
                        </tr>
                      ) : (
                        records.map((row, index) => (
                          <tr key={row.backupId}>
                            <td className="is-center">{index + 1}</td>
                            <td className="text-nowrap">{formatStamp(row.createdAt)}</td>
                            <td className="fw-semibold">{row.backupName}</td>
                            <td>{row.note || <span className="ut-muted">—</span>}</td>
                            <td className="ut-file">{row.fileName || '—'}</td>
                            <td>
                              <span className={`enr-status ${statusTone(row.status)}`}>{row.status}</span>
                            </td>
                            <td className="is-num">{formatBytes(row.fileSize)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </MasterSection>

              <footer className="sc-actions sc-actions--wrap">
                <button
                  type="button"
                  className="sc-btn sc-btn--ghost"
                  disabled={isSubmitting}
                  onClick={() => navigate(backTo)}
                >
                  <X size={15} />
                  Close
                </button>
                <button type="submit" className="sc-btn sc-btn--success" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 size={15} className="ut-spin" /> : <Archive size={15} />}
                  {isSubmitting ? 'Creating Backup…' : 'Create Backup'}
                </button>
              </footer>
            </Form>
          );
        }}
      </Formik>
    </MasterFormShell>
  );
}
