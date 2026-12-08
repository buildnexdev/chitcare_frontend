import { Save, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { wrongPostingApi, type WrongPostingRecord } from '../../services/wrongPostingService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const PAGE_PATH = '/utilities/wrong-postings';

const money = (value: number) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function WrongPostingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [records, setRecords] = useState<WrongPostingRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [viewed, setViewed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const result = await branchApi.list({ page: 1, pageSize: 200 });
        setBranches(result.data);
      } catch {
        setBranches([]);
      }
    })();
  }, []);

  const loadRecords = useCallback(async () => {
    setError(null);
    setSuccess(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setViewed(true);
    try {
      const result = await wrongPostingApi.list(Number(branchId));
      setRecords(result.data ?? []);
      setSelectedIds([]);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load wrong postings.'));
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  const toggleId = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
    );
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Wrong Postings"
        description="Utilities → Wrong Posting"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <h3 className="h6 mb-3 text-uppercase fw-bold text-center">
          Wrongly Posted Receipt Vouchers
        </h3>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(event) => {
                setBranchId(event.target.value);
                setViewed(false);
                setRecords([]);
              }}
            >
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button type="button" className="btn btn-success" onClick={() => void loadRecords()}>
              View
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate(nav?.backTo || '/')}
            >
              Back
            </button>
          </div>
        </div>

        {viewed ? (
          <>
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: 44 }} />
                    <th>Posted Date</th>
                    <th className="text-end">Credit Amount</th>
                    <th className="text-end">Debit Amount</th>
                    <th className="text-end">Difference</th>
                    <th>Voucher Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4">
                        <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-danger py-4">
                        Sorry there are no Results
                      </td>
                    </tr>
                  ) : (
                    records.map((row) => (
                      <tr key={row.wrongPostingId}>
                        <td>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row.wrongPostingId)}
                            onChange={() => toggleId(row.wrongPostingId)}
                            aria-label={`Select ${row.wrongPostingId}`}
                          />
                        </td>
                        <td>{formatDate(row.postedDate)}</td>
                        <td className="text-end">{money(row.creditAmount)}</td>
                        <td className="text-end">{money(row.debitAmount)}</td>
                        <td className="text-end">
                          {money(Math.abs(row.creditAmount - row.debitAmount))}
                        </td>
                        <td>{row.voucherRef || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={!selectedIds.length || busy}
                onClick={() => {
                  setBusy(true);
                  void wrongPostingApi
                    .correct(selectedIds)
                    .then(() => {
                      setSuccess('Wrong postings corrected successfully.');
                      return loadRecords();
                    })
                    .catch((err: unknown) =>
                      setError(getApiMessage(err, 'Unable to correct wrong postings.'))
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <Save size={15} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => {
                  setSelectedIds([]);
                  setSuccess(null);
                }}
              >
                <X size={15} />
                Cancel
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
