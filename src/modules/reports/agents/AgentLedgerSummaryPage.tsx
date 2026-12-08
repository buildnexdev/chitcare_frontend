import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  agentReportApi,
  type AgentLedgerSummaryRow,
  type AgentReportLookups,
} from '../../../services/agentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { formatDate, money, ReportActions, ReportCard } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/agents/agent-ledger-summary';

export default function AgentLedgerSummaryPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AgentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<AgentLedgerSummaryRow[]>([]);
  const [fromDate, setFromDate] = useState<string | null>(null);
  const [toDate, setToDate] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void agentReportApi
      .lookups()
      .then((data) => {
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      })
      .catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await agentReportApi.ledgerSummary({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setFromDate(result.fromDate);
      setToDate(result.toDate);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate agent ledger summary.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Agent Ledger Summary"
        description="Reports → Agents → Agent Ledger Summary"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Agent Ledger Summary">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>
      {generated ? (
        <ReportCard title={`${branchName} — Agent Ledger Summary`}>
          <div className="small mb-2">
            Date: {formatDate(fromDate)} To {formatDate(toDate)}
          </div>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>S.No</th>
                    <th>AGENT NAME</th>
                    <th className="text-end">OPENING BALANCE PROVISION</th>
                    <th className="text-end">OPENING BILLING</th>
                    <th className="text-end">CURRENT PROVISION</th>
                    <th className="text-end">T.D.S.</th>
                    <th className="text-end">BILLING</th>
                    <th className="text-end">PAYMENTS</th>
                    <th className="text-end">CLOSING PROVISION</th>
                    <th className="text-end">CLOSING BILLING</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={row.sno}>
                        <td>{row.sno}</td>
                        <td>{row.agentName}</td>
                        <td className="text-end">{money(row.openingBalanceProvision)}</td>
                        <td className="text-end">{money(row.openingBilling)}</td>
                        <td className="text-end">{money(row.currentProvision)}</td>
                        <td className="text-end">{money(row.tds)}</td>
                        <td className="text-end">{money(row.billing)}</td>
                        <td className="text-end">{money(row.payments)}</td>
                        <td className="text-end">{money(row.closingProvision)}</td>
                        <td className="text-end">{money(row.closingBilling)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} className="text-center text-muted">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
