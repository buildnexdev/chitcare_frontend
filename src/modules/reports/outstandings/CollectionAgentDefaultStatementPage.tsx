import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type AgentDefaultStatementRow,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/outstandings/collection-agent-wise-default-statement';

export default function CollectionAgentDefaultStatementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [rows, setRows] = useState<AgentDefaultStatementRow[]>([]);
  const [meta, setMeta] = useState({
    zone: '',
    groups: 'Both',
    order: 'NAME',
    reportOptions: 'Including Last Installment',
  });
  const [totals, setTotals] = useState({ netDue: 0, penalty: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await outstandingReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void outstandingReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setAgentId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchAgents = useMemo(
    () =>
      (lookups?.agents ?? []).filter(
        (a) => !a.branchId || String(a.branchId) === branchId
      ),
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !agentId || !uptoDate) {
      setError('Branch, Agent Name and Upto Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.agentDefaultStatement({
        branchId: Number(branchId),
        agentId: Number(agentId),
        uptoDate,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
      setMeta(result.meta);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate default statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Collection Agent Wise Default Statement"
        description="Reports → Out Standings → Collection Agent Wise Default Statement"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Collection Agent Wise Default Statement">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Agent Name
            </label>
            <select
              className="form-select"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
            >
              <option value="">Select</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Upto Date
            </label>
            <input
              type="date"
              className="form-control"
              value={uptoDate}
              onChange={(e) => setUptoDate(e.target.value)}
            />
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
        <ReportCard title="Default Statement">
          <div className="d-flex flex-wrap gap-4 small mb-3 border-bottom pb-2">
            <div>
              <strong>ZONE:</strong> {meta.zone}
            </div>
            <div>
              <strong>GROUPS:</strong> {meta.groups}
            </div>
            <div>
              <strong>ORDER:</strong> {meta.order}
            </div>
            <div>
              <strong>REPORT OPTIONS:</strong> {meta.reportOptions}
            </div>
          </div>
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>S.No</th>
                  <th>Chit Ref</th>
                  <th>Name of Subscriber</th>
                  <th>Inst</th>
                  <th className="text-end">NetDue</th>
                  <th className="text-end">Penalty</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.chitRef}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>
                        {row.chitRef}
                        {row.address ? (
                          <div className="small">
                            <strong>Address</strong> {row.address}
                          </div>
                        ) : null}
                      </td>
                      <td>{row.subscriberName}</td>
                      <td>{row.inst}</td>
                      <td className="text-end">{money(row.netDue)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(totals.netDue)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
