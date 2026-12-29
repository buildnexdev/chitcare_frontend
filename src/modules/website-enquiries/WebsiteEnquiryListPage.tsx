/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 26/12/2026
 * @description Website Join Now enquiries from the public site.
 */
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Inbox, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { LoadingSpinner, notifyError } from '../../components/ui';
import {
  websiteEnquiryApi,
  type WebsiteEnquiryRecord,
} from '../../services/websiteEnquiryService';
import '../../styles/chit-group-list.css';
import '../../styles/list-views.css';

const money = (value: number) =>
  value ? value.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '—';

const formatWhen = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 16);
  return date.toLocaleString('en-GB');
};

export default function WebsiteEnquiryListPage() {
  const [records, setRecords] = useState<WebsiteEnquiryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await websiteEnquiryApi.list({
        page: safePage,
        pageSize,
        search: appliedSearch || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Unable to load enquiries.';
      notifyError('Enquiries', message);
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, pageSize, safePage]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="cg-list-page cg-list-page--chit-groups">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Inbox size={18} />
            </span>
            <h2 className="cg-list-title">Website Enquiries</h2>
            <span className="lv-head-sep" aria-hidden="true">
              |
            </span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            <div className="cg-list-search is-open">
              <Search size={16} />
              <input
                className="cg-list-search-input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name / phone / group / branch / location"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    setPage(1);
                    setAppliedSearch(search.trim());
                  }
                }}
              />
            </div>
          </div>
        </header>

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table lv-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Branch</th>
                <th>Location</th>
                <th>Group name</th>
                <th className="is-end">Chit amount</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                    <td colSpan={7} className="cg-table-state">
                    <LoadingSpinner label="Loading enquiries…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                    <td colSpan={7} className="cg-table-state">
                    No website enquiries yet.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr key={row.enquiryId} className="cg-table-row">
                    <td>{row.memberName}</td>
                    <td>{row.mobileNumber}</td>
                    <td>{row.branchName || '—'}</td>
                    <td>{row.location || '—'}</td>
                    <td>{row.groupName || '—'}</td>
                    <td className="is-end cg-amount">{money(row.chitAmount)}</td>
                    <td>{formatWhen(row.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing Page {safePage} of {totalPages} Pages
          </div>
          <div className="cg-footer-controls">
            <label className="cg-per-page">
              <span>Per page</span>
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <div className="cg-pager">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage(1)}>
                <ChevronFirst size={16} />
              </button>
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(totalPages)}
              >
                <ChevronLast size={16} />
              </button>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
