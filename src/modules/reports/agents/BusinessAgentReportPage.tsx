import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  agentReportApi,
  type AgentReportLookups,
  type BusinessAgentRow,
} from '../../../services/agentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { formatDate, money, ReportActions, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/agents/business-agent-report';

export default function BusinessAgentReportPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AgentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [reportDate, setReportDate] = useState(todayIso());
  const [tdsPercent, setTdsPercent] = useState('5.1');
  const [businessFrom, setBusinessFrom] = useState(todayIso());
  const [businessTo, setBusinessTo] = useState(todayIso());
  const [rows, setRows] = useState<BusinessAgentRow[]>([]);
  const [totals, setTotals] = useState({ chitAmt: 0, amount: 0, tds: 0, netAmt: 0 });
  const [agentName, setAgentName] = useState('');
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

  useEffect(() => {
    if (!branchId) return;
    void agentReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setAgentId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const branchAgents = useMemo(
    () =>
      (lookups?.agents ?? []).filter(
        (a) => a.branchId == null || String(a.branchId) === branchId
      ),
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !agentId) {
      setError('Branch and Agent are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await agentReportApi.businessAgent({
        branchId: Number(branchId),
        agentId: Number(agentId),
        reportDate,
        tdsPercent: Number(tdsPercent) || 0,
        businessFrom,
        businessTo,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? { chitAmt: 0, amount: 0, tds: 0, netAmt: 0 });
      setAgentName(result.agentName || '');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate business agent report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Business Agent Report"
        description="Reports → Agents → Business Agent Report"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Agent Commission Bill List">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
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
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Agent
            </label>
            <select className="form-select" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              <option value="">Select Agent</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Report Date</label>
            <input type="date" className="form-control" value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">T.D.S. (%)</label>
            <input className="form-control" value={tdsPercent} onChange={(e) => setTdsPercent(e.target.value)} />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Business From</label>
            <input type="date" className="form-control" value={businessFrom} onChange={(e) => setBusinessFrom(e.target.value)} />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">To</label>
            <input type="date" className="form-control" value={businessTo} onChange={(e) => setBusinessTo(e.target.value)} />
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
        <ReportCard title="Business Agent Commission">
          <div className="small mb-2">
            Branch: {branchName} | Report Date: {formatDate(reportDate)} | Agent: {agentName}
            <br />
            Business: {formatDate(businessFrom)} To {formatDate(businessTo)}
          </div>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>ChitRef</th>
                    <th>Member Name</th>
                    <th>Rect Date</th>
                    <th>Rect Ref</th>
                    <th>Mode</th>
                    <th className="text-end">Chit_amt</th>
                    <th>Part</th>
                    <th className="text-end">Amount</th>
                    <th className="text-end">tds</th>
                    <th className="text-end">NetAmt</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row, idx) => (
                      <tr key={`${row.chitRef}-${idx}`}>
                        <td>{row.chitRef}</td>
                        <td>{row.memberName}</td>
                        <td>{formatDate(row.rectDate)}</td>
                        <td>{row.rectRef}</td>
                        <td>{row.mode}</td>
                        <td className="text-end">{money(row.chitAmt)}</td>
                        <td>{row.part}</td>
                        <td className="text-end">{money(row.amount)}</td>
                        <td className="text-end">{money(row.tds)}</td>
                        <td className="text-end">{money(row.netAmt)}</td>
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
                {rows.length ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={5}>Total</td>
                      <td className="text-end">{money(totals.chitAmt)}</td>
                      <td />
                      <td className="text-end">{money(totals.amount)}</td>
                      <td className="text-end">{money(totals.tds)}</td>
                      <td className="text-end">{money(totals.netAmt)}</td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
