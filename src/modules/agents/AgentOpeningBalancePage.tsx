import { Save, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/agent-management';

type BalanceRow = {
  branchId: number;
  branchName: string;
  branchCode: string;
  openingBalance: string;
  balanceType: 'Dr' | 'Cr';
};

export default function AgentOpeningBalancePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [agentId, setAgentId] = useState('');
  const [rows, setRows] = useState<BalanceRow[]>([]);
  const [loadedAgentName, setLoadedAgentName] = useState<string | null>(null);
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

  const loadBalances = async () => {
    if (!agentId) {
      setError('Agent name is required.');
      return;
    }
    setLoadingBalances(true);
    setError(null);
    setSuccess(null);
    try {
      const data = await agentApi.getOpeningBalances(Number(agentId));
      setLoadedAgentName(data.agentName);
      setRows(
        (data.branches ?? []).map((item) => ({
          branchId: item.branchId,
          branchName: item.branchName,
          branchCode: item.branchCode,
          openingBalance: String(item.openingBalance ?? 0),
          balanceType: item.balanceType === 'Dr' ? 'Dr' : 'Cr',
        }))
      );
    } catch (err: unknown) {
      setRows([]);
      setLoadedAgentName(null);
      setError(getApiMessage(err, 'Unable to load agent branch balances.'));
    } finally {
      setLoadingBalances(false);
    }
  };

  const updateRow = (branchId: number, patch: Partial<BalanceRow>) => {
    setRows((current) =>
      current.map((row) => (row.branchId === branchId ? { ...row, ...patch } : row))
    );
  };

  const handleSave = async () => {
    if (!agentId || !rows.length) {
      setError('Select an agent and load branch details before saving.');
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
      setSuccess('Agent opening balances saved successfully.');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save opening balances.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setRows([]);
    setLoadedAgentName(null);
    setAgentId('');
    setError(null);
    setSuccess(null);
  };

  return (
    <div className="emp-page">
      <PageHeader
        title="Agent Opening Balance Entry"
        description="Enter agent credit/debit opening balances for each branch."
        backTo={nav?.backTo ?? LIST_PATH}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back to agents'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-6">
            <label className="form-label">
              Agent name <span className="text-danger">*</span>
            </label>
            <select
              className="form-select"
              value={agentId}
              disabled={loadingAgents || loadingBalances || saving}
              onChange={(event) => {
                setAgentId(event.target.value);
                setRows([]);
                setLoadedAgentName(null);
                setSuccess(null);
              }}
            >
              <option value="">Select agent</option>
              {agents.map((agent) => (
                <option key={agent.agentId} value={agent.agentId}>
                  {agent.agentName} ({agent.agentCode})
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto">
            <button
              type="button"
              className="btn btn-success d-inline-flex align-items-center gap-2"
              disabled={!agentId || loadingBalances}
              onClick={() => void loadBalances()}
            >
              <Search size={15} />
              View
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        <h3 className="h6 text-danger text-uppercase mb-3">
          Agents Details{loadedAgentName ? ` — ${loadedAgentName}` : ''}
        </h3>

        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Branch</th>
                <th style={{ width: 180 }}>Opening Balance</th>
                <th style={{ width: 120 }}>Dr/Cr</th>
              </tr>
            </thead>
            <tbody>
              {loadingBalances ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    Select an agent and click View to load branch balances.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.branchId}>
                    <td>
                      <div className="fw-semibold">{row.branchName}</div>
                      <div className="text-muted small">{row.branchCode}</div>
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control"
                        value={row.openingBalance}
                        disabled={saving}
                        onChange={(event) =>
                          updateRow(row.branchId, { openingBalance: event.target.value })
                        }
                      />
                    </td>
                    <td>
                      <select
                        className="form-select"
                        value={row.balanceType}
                        disabled={saving}
                        onChange={(event) =>
                          updateRow(row.branchId, {
                            balanceType: event.target.value === 'Dr' ? 'Dr' : 'Cr',
                          })
                        }
                      >
                        <option value="Cr">Cr</option>
                        <option value="Dr">Dr</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-center gap-2">
        <button
          type="button"
          className="btn btn-primary d-inline-flex align-items-center gap-2"
          disabled={saving || !rows.length}
          onClick={() => void handleSave()}
        >
          <Save size={15} />
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
          disabled={saving}
          onClick={handleCancel}
        >
          <X size={15} />
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={() => navigate(nav?.backTo ?? '/dashboard/overview')}
        >
          GoTo Menu
        </button>
        <Link to={LIST_PATH} className="btn btn-link">
          Agent List
        </Link>
      </div>
    </div>
  );
}
