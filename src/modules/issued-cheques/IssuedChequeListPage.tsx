import { Pencil, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  ISSUED_CHEQUE_STATUSES,
  issuedChequeApi,
  type IssuedChequeRecord,
} from '../../services/issuedChequeService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/transactions/members/issued-cheques-list';
const ENTRY_PATH = '/transactions/members/issued-cheques';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function IssuedChequeListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [records, setRecords] = useState<IssuedChequeRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterBankAccountId, setFilterBankAccountId] = useState('');
  const [filterBankName, setFilterBankName] = useState('');
  const [filterPlace, setFilterPlace] = useState('');
  const [filterSubscriber, setFilterSubscriber] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [applied, setApplied] = useState({
    branchId: '',
    bankAccountId: '',
    bankName: '',
    placeName: '',
    subscriber: '',
    chequeStatus: '',
    dateRange: 'current-year',
  });

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'previous-year' || range === 'last-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const bankAccounts = useMemo(
    () => accounts.filter((account) => account.isBankAccount || /bank/i.test(account.accountName)),
    [accounts]
  );

  const bankNameOptions = useMemo(() => {
    const names = new Set<string>();
    for (const account of bankAccounts) {
      if (account.accountName) names.add(account.accountName);
    }
    for (const row of records) {
      if (row.bankName) names.add(row.bankName);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [bankAccounts, records]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, accountResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAccounts(accountResult.data);
    } catch {
      setBranches([]);
      setAccounts([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!applied.branchId) {
      setRecords([]);
      setTotal(0);
      setSelectedId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const dates = dateParams(applied.dateRange);
      const result = await issuedChequeApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        bankAccountId: applied.bankAccountId ? Number(applied.bankAccountId) : undefined,
        bankName: applied.bankName || undefined,
        placeName: applied.placeName || undefined,
        subscriber: applied.subscriber || undefined,
        chequeStatus: applied.chequeStatus || undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load issued cheques.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.issuedChequeId === selectedId) ?? null;

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list issued cheques.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      bankAccountId: filterBankAccountId,
      bankName: filterBankName.trim(),
      placeName: filterPlace.trim(),
      subscriber: filterSubscriber.trim(),
      chequeStatus: filterStatus,
      dateRange,
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterBranchId('');
    setFilterBankAccountId('');
    setFilterBankName('');
    setFilterPlace('');
    setFilterSubscriber('');
    setFilterStatus('');
    setDateRange('current-year');
    setPage(1);
    setApplied({
      branchId: '',
      bankAccountId: '',
      bankName: '',
      placeName: '',
      subscriber: '',
      chequeStatus: '',
      dateRange: 'current-year',
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`${ENTRY_PATH}/${selected.issuedChequeId}/edit`);
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Issued Cheques List"
        description="Transactions → Members → Issued Cheque List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Dispatched Cheques Management</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-sm-6 col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="form-label small mb-1">Bank A/C</label>
            <select
              className="form-select"
              value={filterBankAccountId}
              onChange={(event) => setFilterBankAccountId(event.target.value)}
            >
              <option value="">All</option>
              {bankAccounts.map((account) => (
                <option key={account.accountId} value={String(account.accountId)}>
                  {account.accountName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="form-label small mb-1">Bank Name</label>
            <input
              className="form-control"
              list="issued-cheque-bank-names"
              value={filterBankName}
              onChange={(event) => setFilterBankName(event.target.value)}
              placeholder="Bank name"
            />
            <datalist id="issued-cheque-bank-names">
              {bankNameOptions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="form-label small mb-1">Place</label>
            <input
              className="form-control"
              value={filterPlace}
              onChange={(event) => setFilterPlace(event.target.value)}
              placeholder="Place"
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="form-label small mb-1">Subscriber</label>
            <input
              className="form-control"
              value={filterSubscriber}
              onChange={(event) => setFilterSubscriber(event.target.value)}
              placeholder="Subscriber"
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <label className="form-label small mb-1">Cheque Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              {ISSUED_CHEQUE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="current-year">Current Year</option>
              <option value="previous-year">Previous Year</option>
              <option value="all">All</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Page Size</label>
            <select
              className="form-select"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button type="button" className="btn btn-success" onClick={applyFilters}>
              View
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
              Back
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }} />
                <th>Subscriber</th>
                <th>Chit No</th>
                <th>Chq. Number</th>
                <th>Dated</th>
                <th>A/c Name</th>
                <th>Bank Name</th>
                <th>Place</th>
                <th>Status</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    Select a branch and click View to load issued cheques.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    No issued cheques found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.issuedChequeId}
                    className={selectedId === row.issuedChequeId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.issuedChequeId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-issued-cheque"
                        checked={selectedId === row.issuedChequeId}
                        onChange={() => setSelectedId(row.issuedChequeId)}
                        aria-label={`Select cheque ${row.chequeNumber}`}
                      />
                    </td>
                    <td>{row.subscriberName || '—'}</td>
                    <td>{row.ticketNumber || '—'}</td>
                    <td>{row.chequeNumber}</td>
                    <td>{formatDate(row.chequeDate)}</td>
                    <td>{row.bankAccountName || '—'}</td>
                    <td>{row.bankName || '—'}</td>
                    <td>{row.placeName || '—'}</td>
                    <td>{row.chequeStatus}</td>
                    <td className="text-end">{money(row.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary d-inline-flex align-items-center gap-2"
              onClick={openCreate}
            >
              <Plus size={15} />
              New
            </button>
            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={openEdit}
            >
              <Pencil size={15} />
              Edit
            </button>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              Prev
            </button>
            <span className="small text-muted">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
