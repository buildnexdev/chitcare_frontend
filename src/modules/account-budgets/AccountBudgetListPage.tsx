/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description This file contains the account budget list page for the account budgets.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Power,
  Search,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
  statusClass,
} from '../../components/ui';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import {
  accountBudgetApi,
  BUDGET_PERIODS,
  BUDGET_STATUSES,
  type AccountBudgetRecord,
  type FinancialYearOption,
} from '../../services/accountBudgetService';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { costCenterApi, type CostCenterRecord } from '../../services/costCenterService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/account-budget-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/account-budgets';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the AccountBudgetListPage type.
*/
export default function AccountBudgetListPage() {
  const { canAdd, canEdit, canCancel } = useListPermissions(LIST_PATH);
  const navigate = useNavigate();
  const location = useLocation();
  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );

  /* Flash */
  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  /* Financial years */
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accountGroups, setAccountGroups] = useState<AccountGroupRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenterRecord[]>([]);
  const [records, setRecords] = useState<AccountBudgetRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [financialYearId, setFinancialYearId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [accountGroupId, setAccountGroupId] = useState('');
  const [ledgerAccountId, setLedgerAccountId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [period, setPeriod] = useState('');
  const [status, setStatus] = useState('');
  const [exceeded, setExceeded] = useState('');
  const [applied, setApplied] = useState({
    search: '',
    financialYearId: '',
    branchId: '',
    accountGroupId: '',
    ledgerAccountId: '',
    costCenterId: '',
    period: '',
    status: '',
    exceeded: '',
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<AccountBudgetRecord | null>(null);

  /* Load lookups */
  useEffect(() => {
    void Promise.all([
      accountBudgetApi.meta(),
      branchApi.list({ page: 1, pageSize: 200 }),
      accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
      accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      costCenterApi.list({ page: 1, pageSize: 200 }),
    ])
      .then(([meta, branchResult, groupResult, accountResult, centerResult]) => {
        setFinancialYears(meta.financialYears ?? []);
        setBranches(branchResult.data ?? []);
        setAccountGroups(groupResult.data ?? []);
        setAccounts(accountResult.data ?? []);
        setCostCenters(centerResult.data ?? []);
      })
      .catch(() => {
        setFinancialYears([]);
        setBranches([]);
        setAccountGroups([]);
        setAccounts([]);
        setCostCenters([]);
      });
  }, []);

  /* Load records */
  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await accountBudgetApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        financialYearId: applied.financialYearId ? Number(applied.financialYearId) : undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        accountGroupId: applied.accountGroupId ? Number(applied.accountGroupId) : undefined,
        ledgerAccountId: applied.ledgerAccountId ? Number(applied.ledgerAccountId) : undefined,
        costCenterId: applied.costCenterId ? Number(applied.costCenterId) : undefined,
        budgetPeriod: applied.period || undefined,
        status: applied.status || undefined,
        exceeded: applied.exceeded || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load account budgets.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  /* Load records */
  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  /* Total pages */
  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);

  /* Apply filters */
  const applyFilters = () => {
    setPage(1);
    setApplied({
      search: search.trim(),
      financialYearId,
      branchId,
      accountGroupId,
      ledgerAccountId,
      costCenterId,
      period,
      status,
      exceeded,
    });
  };

  /* Run toggle */
  const runToggle = async () => {
    if (!pendingToggle) return;
    const record = pendingToggle;
    const closing = record.status !== 'Closed';
    setBusyId(record.budgetId);
    try {
      await accountBudgetApi.toggleStatus(record.budgetId);
      notifySuccess(closing ? 'Budget closed.' : 'Budget reactivated.');
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        'Status update failed',
        getApiMessage(err, closing ? 'Unable to close budget.' : 'Unable to reactivate budget.')
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--account-budgets">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Wallet size={18} />
            </span>
            <h2 className="cg-list-title">Account Budgets List</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            <div className={`cg-list-search${searchOpen ? ' is-open' : ''}`}>
            <button
                type="button"
                className="cg-list-icon-btn"
                title="Search"
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((open) => !open)}
              >
                <Search size={16} />
              </button>
              {searchOpen ? (
                <input
                  className="cg-list-search-input"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Budget code / name / account"
                  aria-label="Search account budgets"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
            <button
              type="button"
              className="cg-list-add-btn"
              onClick={() => navigate(`${LIST_PATH}/add`)}
            >
              <Plus size={16} />
              Add Account Budget
            </button>
            ) : null}
          </div>
        </header>

        <div className="cg-list-filters account-budget-filters">
            <label className="cg-filter-field">
              <span>Financial Year</span>
              <select
                value={financialYearId}
                onChange={(event) => setFinancialYearId(event.target.value)}
              >
                <option value="">All Years</option>
                {financialYears.map((item) => (
                  <option key={item.financialYearId} value={item.financialYearId}>
                    {item.yearName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Branch</span>
              <select value={branchId} onChange={(event) => setBranchId(event.target.value)}>
                <option value="">All Branches</option>
                {branches.map((item) => (
                  <option key={item.branchID} value={item.branchID}>
                    {item.branchName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Account Group</span>
              <select
                value={accountGroupId}
                onChange={(event) => setAccountGroupId(event.target.value)}
              >
                <option value="">All Groups</option>
                {accountGroups.map((item) => (
                  <option key={item.groupId} value={item.groupId}>
                    {item.groupName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Ledger Account</span>
              <select
                value={ledgerAccountId}
                onChange={(event) => setLedgerAccountId(event.target.value)}
              >
                <option value="">All Accounts</option>
                {accounts.map((item) => (
                  <option key={item.accountId} value={item.accountId}>
                    {item.accountCode} — {item.accountName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Cost Center</span>
              <select
                value={costCenterId}
                onChange={(event) => setCostCenterId(event.target.value)}
              >
                <option value="">All Cost Centers</option>
                {costCenters.map((item) => (
                  <option key={item.costCenterId} value={item.costCenterId}>
                    {item.costCenterName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Period</span>
              <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                <option value="">All Periods</option>
                {BUDGET_PERIODS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All Status</option>
                {BUDGET_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Exceeded</span>
              <select value={exceeded} onChange={(event) => setExceeded(event.target.value)}>
                <option value="">All</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </label>
            <div className="cg-filter-actions">
              <button type="button" className="cg-view-btn" onClick={applyFilters}>
                View
              </button>
            </div>
        </div>

        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table cg-table--legacy lv-table enr-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                <th className="is-center">View</th>
                {canEdit ? <th className="is-center">Edit</th> : null}
                {canCancel ? <th className="is-center">Active</th> : null}
                <th>Budget</th>
                <th>Financial Year</th>
                <th>Account</th>
                <th>Branch</th>
                <th>Period</th>
                <th className="is-end">Budget</th>
                <th className="is-end">Actual</th>
                <th className="is-end">Available</th>
                <th>Utilization</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={14} className="cg-table-state">
                    <LoadingSpinner label="Loading account budgets…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={14} className="cg-table-state">
                    No account budgets found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  return (
                    <tr key={record.budgetId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          aria-label={`View ${record.budgetName}`}
                          onClick={() => navigate(`${LIST_PATH}/${record.budgetId}/view`)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      {canEdit ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title={
                            record.status === 'Closed'
                              ? 'Closed budgets cannot be edited'
                              : 'Edit'
                          }
                          aria-label={`Edit ${record.budgetName}`}
                          disabled={record.status === 'Closed'}
                          onClick={() => navigate(`${LIST_PATH}/${record.budgetId}/edit`)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      ) : null}
                      {canCancel ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className={`cg-action-btn ${record.status === 'Closed' ? 'is-edit' : 'is-close'}`}
                          title={record.status === 'Closed' ? 'Reactivate' : 'Close budget'}
                          disabled={busyId === record.budgetId}
                          onClick={() => setPendingToggle(record)}
                        >
                          <Power size={14} />
                        </button>
                      </td>
                      ) : null}
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{record.budgetName}</span>
                          <span className="enr-stack-sub">{record.budgetCode}</span>
                        </div>
                      </td>
                      <td>{record.financialYearName ?? '—'}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{record.ledgerAccountName ?? '—'}</span>
                          <span className="enr-stack-sub">
                            {record.accountGroupName ?? record.ledgerAccountCode ?? '—'}
                          </span>
                        </div>
                      </td>
                      <td>{record.branchName ?? '—'}</td>
                      <td>{record.budgetPeriod}</td>
                      <td className="is-end">{money(record.annualBudgetAmount)}</td>
                      <td className="is-end">{money(record.actualUtilized)}</td>
                      <td className="is-end">{money(record.availableAmount)}</td>
                      <td>
                        {record.utilizationPercent.toFixed(1)}%
                        {record.isExceeded ? ' Exceeded' : ''}
                      </td>
                      <td>
                        <span className={`enr-status ${statusClass(record.status)}`}>
                          {record.status || '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })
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
                aria-label="Rows per page"
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <div className="cg-pager">
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage(1)}
                title="First page"
              >
                <ChevronFirst size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                title="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                title="Next page"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage(totalPages)}
                title="Last page"
              >
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={pendingToggle?.status === 'Closed' ? 'Reactivate Budget' : 'Close Budget'}
        message={
          pendingToggle
            ? `${pendingToggle.status === 'Closed' ? 'Reactivate' : 'Close'} budget "${pendingToggle.budgetName}"?`
            : ''
        }
        confirmLabel={pendingToggle?.status === 'Closed' ? 'Reactivate' : 'Close Budget'}
        danger={pendingToggle?.status !== 'Closed'}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPendingToggle(null);
        }}
        onConfirm={() => {
          void runToggle();
        }}
      />
    </div>
  );
}
