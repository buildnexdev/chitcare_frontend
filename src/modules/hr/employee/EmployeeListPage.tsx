/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee list page for the hr employee.
 */
import { Building2, Briefcase, Mail, Phone, Plus, Search, Trash2, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { employeeApi, type EmployeeListItem } from '../../../services/employeeService';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

/*
 * This function is used to define the EmployeeListPageProps type.
*/
type EmployeeListPageProps = {
  title?: string;
  subtitle?: string;
  entityLabel?: string;
};

/*
 * This function is used to define the EmployeeListPage type.
*/
export default function EmployeeListPage({
  title = 'Employee Management',
  subtitle = 'Employee list, profile, add and edit employee',
  entityLabel = 'employees',
}: EmployeeListPageProps) {
  const [records, setRecords] = useState<EmployeeListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 10;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await employeeApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const axiosErr = err as {
        code?: string;
        message?: string;
        response?: { data?: { error?: string } };
      };
      const offline =
        axiosErr.code === 'ERR_NETWORK' ||
        axiosErr.message?.includes('Network Error');
      const message = offline
        ? 'Cannot reach API server. Start Backend (yarn dev on port 5000) and try again.'
        : axiosErr.response?.data?.error ?? 'Unable to load employees.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleDelete = async (record: EmployeeListItem) => {
    const label = record.fullName || `${record.firstName ?? ''} ${record.lastName ?? ''}`.trim();
    if (!window.confirm(`Delete employee "${label}"?`)) return;
    try {
      await employeeApi.remove(record.userID);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to delete employee.';
      setError(message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const displayName = (record: EmployeeListItem) =>
    record.fullName ||
    `${record.firstName ?? ''} ${record.lastName ?? ''}`.trim() ||
    'Unnamed Employee';

  const initials = (record: EmployeeListItem) => {
    const name = displayName(record);
    const parts = name.split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? 'E') + (parts[1]?.[0] ?? '')).toUpperCase();
  };

  const statusLabel = (record: EmployeeListItem) =>
    record.employeeStatus || (record.isActive ? 'Active' : 'Inactive');

  return (
    <div className="emp-list-page">
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">{title}</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">{subtitle}</p>
        </div>

        <div className="page-header-actions">
          <div className="input-group page-header-search">
            <span className="input-group-text bg-white">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder={`Search ${entityLabel}...`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  setPage(1);
                  setQuery(search.trim());
                }
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setPage(1);
              setQuery(search.trim());
            }}
          >
            Search
          </button>
          <Link
            to="/masters/staffpage/new"
            className="btn btn-primary page-add-icon-btn"
            title="Add New Employee"
            aria-label="Add New Employee"
          >
            <Plus size={18} />
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="emp-row-list">
        {loading ? (
          <div className="emp-row-empty"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
        ) : records.length === 0 ? (
          <div className="emp-row-empty">
            No {entityLabel} found. Click + to create one.
          </div>
        ) : (
          records.map((record) => {
            const status = statusLabel(record);
            const active = status.toLowerCase() === 'active';

            return (
              <article key={record.userID} className="emp-row">
                <div className="emp-row-main">
                  <div className="emp-row-avatar" aria-hidden="true">
                    {initials(record)}
                  </div>

                  <div className="emp-row-identity">
                    <div className="emp-row-name">{displayName(record)}</div>
                    <div className="emp-row-code">
                      <UserRound size={13} />
                      {record.employeeCode || `ID-${record.userID}`}
                    </div>
                  </div>
                </div>

                <div className="emp-row-meta">
                  <div className="emp-row-meta-item">
                    <Phone size={14} />
                    <span>{record.phoneNumber || '-'}</span>
                  </div>
                  <div className="emp-row-meta-item">
                    <Mail size={14} />
                    <span>{record.email || '-'}</span>
                  </div>
                  <div className="emp-row-meta-item">
                    <Building2 size={14} />
                    <span>{record.department || '-'}</span>
                  </div>
                  <div className="emp-row-meta-item">
                    <Briefcase size={14} />
                    <span>{record.designation || '-'}</span>
                  </div>
                </div>

                <div className="emp-row-side">
                  <span className={`emp-status-pill${active ? ' is-active' : ' is-inactive'}`}>
                    {status}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    title="Delete"
                    onClick={() => {
                      void handleDelete(record);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} {entityLabel}
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
