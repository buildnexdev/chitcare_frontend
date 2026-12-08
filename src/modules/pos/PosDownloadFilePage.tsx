import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { posApi, type PosAgentRecord } from '../../services/posService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-form.css';

const PAGE_PATH = '/transactions/pos/download-file';

export default function PosDownloadFilePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<PosAgentRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    if (!branchId) {
      setAgents([]);
      setAgentId('');
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const rows = await posApi.listAgents(Number(branchId));
        if (!cancelled) {
          setAgents(rows);
          setAgentId('');
        }
      } catch {
        if (!cancelled) {
          setAgents([]);
          setAgentId('');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  const handleGenerate = async () => {
    setError(null);
    setSuccess(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    if (!agentId) {
      setError('Select a collection agent.');
      return;
    }
    setBusy(true);
    try {
      await posApi.downloadOutstanding(Number(branchId), Number(agentId));
      setSuccess('Outstanding file generated and downloaded.');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate POS download file.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-page">
      <PageHeader
        title="Download File (POS)"
        description="Transactions → POS → Download File"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3">
        <h3 className="h6 text-uppercase fw-bold mb-3">
          Collection Agent Wise Outstanding Report
        </h3>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        <div className="row g-3 align-items-end mb-4">
          <div className="col-12 col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label small mb-1">Collection Agent</label>
            <select
              className="form-select"
              value={agentId}
              onChange={(event) => setAgentId(event.target.value)}
              disabled={!branchId}
            >
              <option value="">Select Coll. Agent</option>
              {agents.map((agent) => (
                <option key={agent.agentId} value={String(agent.agentId)}>
                  {agent.agentName}
                  {agent.agentCode ? ` (${agent.agentCode})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 justify-content-end">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void handleGenerate()}
          >
            Generate
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => navigate(nav?.backTo || '/transactions/pos/upload-file')}
          >
            Go To Back
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/')}>
            Go To Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
