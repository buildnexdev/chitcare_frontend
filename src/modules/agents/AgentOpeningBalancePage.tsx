/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent opening balance page for the agents.
 */
import {
  Building2,
  Handshake,
  Home,
  IndianRupee,
  List,
  RefreshCw,
  RotateCcw,
  Save,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoadingSpinner } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';
import '../../styles/agent-opening-balance.css';

const LIST_PATH = '/masters/agent-management';
const AMOUNT_RE = /^\d{0,12}(\.\d{0,2})?$/;

/*
 * This function is used to define the BalanceType type.
*/
type BalanceType = 'Dr' | 'Cr';

/*
 * This function is used to define the BalanceRow type.
*/
type BalanceRow = {
  branchId: number;
  branchName: string;
  branchCode: string;
  openingBalance: string;
  balanceType: BalanceType;
};

/*
 * This function is used to define the formatMoney type.
*/
const formatMoney = (value: number) =>
  value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * This function is used to define the AgentOpeningBalancePage type.
*/
export default function AgentOpeningBalancePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [agentId, setAgentId] = useState('');
  const [rows, setRows] = useState<BalanceRow[]>([]);
  const [savedRows, setSavedRows] = useState<BalanceRow[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedAgent = useMemo(
    () => agents.find((agent) => String(agent.agentId) === agentId) ?? null,
    [agents, agentId]
  );

  const loadAgents = useCallback(async () => {
    setLoadingAgents(true);
    try {
      const result = await agentApi.list({ page: 1, pageSize: 200, agentStatus: 'Active' });
      setAgents(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load agents.'));
      setAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  const loadBalances = useCallback(async (id: string) => {
    if (!id) return;
    setLoadingBalances(true);
    setError(null);
    try {
      const data = await agentApi.getOpeningBalances(Number(id));
      const mapped: BalanceRow[] = (data.branches ?? []).map((item) => ({
        branchId: item.branchId,
        branchName: item.branchName,
        branchCode: item.branchCode,
        openingBalance: Number(item.openingBalance ?? 0) ? String(item.openingBalance) : '',
        balanceType: item.balanceType === 'Dr' ? 'Dr' : 'Cr',
      }));
      setRows(mapped);
      setSavedRows(mapped);
    } catch (err: unknown) {
      setRows([]);
      setSavedRows([]);
      setError(getApiMessage(err, 'Unable to load agent branch balances.'));
    } finally {
      setLoadingBalances(false);
    }
  }, []);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(null), 4000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const selectAgent = (id: string) => {
    setAgentId(id);
    setRows([]);
    setSavedRows([]);
    setSuccess(null);
    setError(null);
    if (id) void loadBalances(id);
  };

  const updateRow = (branchId: number, patch: Partial<BalanceRow>) => {
    setRows((current) =>
      current.map((row) => (row.branchId === branchId ? { ...row, ...patch } : row))
    );
  };

  const totals = useMemo(() => {
    let cr = 0;
    let dr = 0;
    for (const row of rows) {
      const value = Number(row.openingBalance || 0);
      if (row.balanceType === 'Dr') dr += value;
      else cr += value;
    }
    const net = cr - dr;
    return { cr, dr, net: Math.abs(net), netType: (net < 0 ? 'Dr' : 'Cr') as BalanceType };
  }, [rows]);

  const dirty = useMemo(
    () => JSON.stringify(rows) !== JSON.stringify(savedRows),
    [rows, savedRows]
  );

  const handleSave = async () => {
    if (!agentId || !rows.length) {
      setError('Select an agent to load branch balances before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await agentApi.saveOpeningBalances(
        Number(agentId),
        rows.map((row) => ({
          branchId: row.branchId,
          openingBalance: Number(row.openingBalance || 0),
          balanceType: row.balanceType,
        }))
      );
      setSavedRows(rows);
      setSuccess(`Opening balances saved for ${selectedAgent?.agentName ?? 'agent'}.`);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save opening balances.'));
    } finally {
      setSaving(false);
    }
  };

  const busy = loadingBalances || saving;

  return (
    <div className="sc-page">
      <section className="sc-card">
        <header className="sc-head">
          <span className="lv-head-icon" aria-hidden="true">
            <Wallet size={18} />
          </span>
          <div className="sc-head-text">
            <h1 className="sc-title">Agent Opening Balance Entry</h1>
            <p className="sc-subtitle">Enter agent credit / debit opening balances for each branch.</p>
          </div>
          <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
            <List size={15} />
            <span>Agent List</span>
          </Link>
        </header>

        <section className="sc-section">
          <h6 className="sc-section-title">
            <UserRound size={14} />
            Select Agent
          </h6>
          <div className="row g-2 g-md-3 align-items-end">
            <div className="col-12 col-lg-6">
              <label className="form-label branch-form-label" htmlFor="ob-agent">
                Agent Name <span className="req">*</span>
              </label>
              <div className="sc-picker">
                <div className="sc-picker-field">
                  <select
                    id="ob-agent"
                    className="form-select"
                    value={agentId}
                    disabled={loadingAgents || busy}
                    onChange={(event) => selectAgent(event.target.value)}
                  >
                    <option value="">{loadingAgents ? 'Loading agents…' : 'Select agent'}</option>
                    {agents.map((agent) => (
                      <option key={agent.agentId} value={agent.agentId}>
                        {agent.agentName} ({agent.agentCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sc-picker-actions">
                  <button
                    type="button"
                    className="sc-btn sc-btn--soft-primary"
                    disabled={!agentId || busy}
                    onClick={() => void loadBalances(agentId)}
                    title="Reload balances"
                  >
                    <RefreshCw size={15} className={loadingBalances ? 'ob-spin' : undefined} />
                    <span>Reload</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="col-12 col-lg-6">
              {selectedAgent ? (
                <div className="ob-agent-card">
                  <span className="ob-agent-avatar" aria-hidden="true">
                    <Handshake size={16} />
                  </span>
                  <div className="ob-agent-meta">
                    <strong>{selectedAgent.agentName}</strong>
                    <span>
                      {selectedAgent.agentCode}
                      {selectedAgent.mobileNumber ? ` · ${selectedAgent.mobileNumber}` : ''}
                      {selectedAgent.branchName ? ` · ${selectedAgent.branchName}` : ''}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="sc-info">
                  <UserRound size={15} />
                  <span className="sc-info-empty">
                    Choose an agent to view and edit branch-wise opening balances.
                  </span>
                </div>
              )}
            </div>
          </div>

          {error ? <div className="alert alert-danger py-2 mt-3 mb-0">{error}</div> : null}
          {success ? <div className="alert alert-success py-2 mt-3 mb-0">{success}</div> : null}
        </section>

        <section className="sc-section">
          <h6 className="sc-section-title">
            <Building2 size={14} />
            Branch Opening Balances
            {rows.length ? <span className="sc-count">{rows.length}</span> : null}
          </h6>

          <div className="ob-summary">
            <div className="ob-stat is-cr">
              <span>Total Credit</span>
              <strong>
                <IndianRupee size={13} />
                {formatMoney(totals.cr)}
              </strong>
            </div>
            <div className="ob-stat is-dr">
              <span>Total Debit</span>
              <strong>
                <IndianRupee size={13} />
                {formatMoney(totals.dr)}
              </strong>
            </div>
            <div className="ob-stat is-net">
              <span>Net Balance</span>
              <strong>
                <IndianRupee size={13} />
                {formatMoney(totals.net)}
                <em className={totals.netType === 'Dr' ? 'is-dr' : 'is-cr'}>{totals.netType}</em>
              </strong>
            </div>
          </div>

          <div className="sc-table-wrap">
            <table className="sc-table ob-table">
              <thead>
                <tr>
                  <th className="is-center" style={{ width: 64 }}>S.No</th>
                  <th>Branch</th>
                  <th style={{ width: 120 }}>Code</th>
                  <th style={{ width: 220 }}>Opening Balance</th>
                  <th className="is-center" style={{ width: 150 }}>Dr / Cr</th>
                </tr>
              </thead>
              <tbody>
                {loadingBalances ? (
                  <tr>
                    <td colSpan={5} className="sc-table-empty">
                      <LoadingSpinner label="Loading branch balances…" size="sm" />
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="sc-table-empty">
                      {agentId
                        ? 'No active branches found.'
                        : 'Select an agent to load branch balances.'}
                    </td>
                  </tr>
                ) : (
                  rows.map((row, index) => (
                    <tr key={row.branchId}>
                      <td className="is-center">{index + 1}</td>
                      <td className="fw-semibold">{row.branchName}</td>
                      <td className="text-muted">{row.branchCode || '—'}</td>
                      <td>
                        <div className="input-group input-group-sm ob-amount">
                          <span className="input-group-text">
                            <IndianRupee size={13} />
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            className="form-control text-end"
                            placeholder="0.00"
                            value={row.openingBalance}
                            disabled={saving}
                            aria-label={`Opening balance for ${row.branchName}`}
                            onChange={(event) => {
                              const value = event.target.value.replace(/,/g, '');
                              if (AMOUNT_RE.test(value)) {
                                updateRow(row.branchId, { openingBalance: value });
                              }
                            }}
                          />
                        </div>
                      </td>
                      <td className="is-center">
                        <div className="ob-toggle" role="group" aria-label="Balance type">
                          {(['Cr', 'Dr'] as BalanceType[]).map((type) => (
                            <button
                              key={type}
                              type="button"
                              className={`ob-toggle-btn is-${type.toLowerCase()} ${
                                row.balanceType === type ? 'is-selected' : ''
                              }`}
                              aria-pressed={row.balanceType === type}
                              disabled={saving}
                              onClick={() => updateRow(row.branchId, { balanceType: type })}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 && !loadingBalances ? (
                <tfoot>
                  <tr>
                    <td colSpan={3} className="text-end fw-bold">
                      Net Balance
                    </td>
                    <td className="text-end fw-bold">₹ {formatMoney(totals.net)}</td>
                    <td className="is-center">
                      <span className={`ob-badge is-${totals.netType.toLowerCase()}`}>
                        {totals.netType}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </section>

        <footer className="sc-actions sc-actions--wrap">
          <button
            type="button"
            className="sc-btn sc-btn--ghost"
            onClick={() => navigate(nav?.backTo ?? '/dashboard/overview')}
          >
            <Home size={15} />
            Go To Menu
          </button>
          <button
            type="button"
            className="sc-btn sc-btn--ghost"
            disabled={busy || !dirty}
            onClick={() => setRows(savedRows)}
          >
            <RotateCcw size={15} />
            Reset
          </button>
          <button
            type="button"
            className="sc-btn sc-btn--success"
            disabled={busy || !rows.length}
            onClick={() => void handleSave()}
          >
            <Save size={15} />
            {saving ? 'Saving...' : 'Save'}
          </button>
        </footer>
      </section>
    </div>
  );
}
