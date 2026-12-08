import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type BusinessAgentOutstandingRow,
  type MonthTotals,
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

const PAGE_PATH = '/reports/outstandings/agent-wise-outstanding';

const emptyTotals = (): MonthTotals => ({
  prevDue: 0,
  month1: 0,
  month2: 0,
  month3: 0,
  lessAtCr: 0,
  netDue: 0,
  penalty: 0,
});

export default function AgentWiseOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [memberStatus, setMemberStatus] = useState('All');
  const [printAddress, setPrintAddress] = useState(false);
  const [allBranches, setAllBranches] = useState(false);
  const [groups, setGroups] = useState<
    Array<{ groupCode: string; rows: BusinessAgentOutstandingRow[]; subtotal: MonthTotals }>
  >([]);
  const [monthHeaders, setMonthHeaders] = useState(['', '', '']);
  const [totals, setTotals] = useState(emptyTotals());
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
        (a) => !a.branchId || String(a.branchId) === branchId || allBranches
      ),
    [lookups, branchId, allBranches]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !agentId || !date) {
      setError('Branch, Business Agent and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.businessAgentWise({
        branchId: Number(branchId),
        agentId: Number(agentId),
        date,
        memberStatus,
        printAddress: printAddress ? 1 : 0,
        allBranches: allBranches ? 1 : 0,
      });
      setGroups(result.groups ?? []);
      setTotals(result.totals ?? emptyTotals());
      setMonthHeaders(result.monthHeaders ?? ['', '', '']);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate agent wise outstanding.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Agent Wise Outstanding"
        description="Reports → Out Standings → Agent Wise out Standing"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Business Agent Wise Outstanding Report">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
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
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Business Agent
            </label>
            <select
              className="form-select"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
            >
              <option value="">Select</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentCode} - {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <label className="form-check-label small mt-2">
              <input
                type="checkbox"
                className="form-check-input me-1"
                checked={printAddress}
                onChange={(e) => setPrintAddress(e.target.checked)}
              />
              Print Address
            </label>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Member Status</label>
            <div className="d-flex flex-wrap gap-3 pt-2">
              {(lookups?.memberStatuses ?? ['NPS', 'PS', 'All']).map((status) => (
                <label key={status} className="form-check-label small">
                  <input
                    type="radio"
                    className="form-check-input me-1"
                    checked={memberStatus === status}
                    onChange={() => setMemberStatus(status)}
                  />
                  {status}
                </label>
              ))}
            </div>
            <label className="form-check-label small mt-2">
              <input
                type="checkbox"
                className="form-check-input me-1"
                checked={allBranches}
                onChange={(e) => setAllBranches(e.target.checked)}
              />
              All Branches
            </label>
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
        <ReportCard title="Business Agent Wise Outstanding Report">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>S.No</th>
                  <th>Chit Ref</th>
                  <th>Subscriber Name</th>
                  <th>Status</th>
                  <th className="text-end">Prev. Due</th>
                  <th className="text-end">{monthHeaders[0] || 'M-2'}</th>
                  <th className="text-end">{monthHeaders[1] || 'M-1'}</th>
                  <th className="text-end">{monthHeaders[2] || 'M'}</th>
                  <th className="text-end">Less At Cr.</th>
                  <th className="text-end">Net Due</th>
                  <th>Phone</th>
                  <th className="text-end">Penalty</th>
                  <th>City Name</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={13} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : groups.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  groups.flatMap((group) => [
                    ...group.rows.map((row) => (
                      <tr key={`${group.groupCode}-${row.sno}`}>
                        <td>{row.sno}</td>
                        <td>{row.chitRef}</td>
                        <td>
                          {row.subscriberName}
                          {row.address ? (
                            <div className="small text-muted">{row.address}</div>
                          ) : null}
                        </td>
                        <td>{row.status}</td>
                        <td className="text-end">{money(row.prevDue)}</td>
                        <td className="text-end">{money(row.month1)}</td>
                        <td className="text-end">{money(row.month2)}</td>
                        <td className="text-end">{money(row.month3)}</td>
                        <td className="text-end">{money(row.lessAtCr)}</td>
                        <td className="text-end">{money(row.netDue)}</td>
                        <td>{row.phone}</td>
                        <td className="text-end">{money(row.penalty)}</td>
                        <td>{row.cityName || ''}</td>
                      </tr>
                    )),
                    <tr key={`${group.groupCode}-sub`} className="table-secondary fw-semibold">
                      <td colSpan={4}>Sub Total ({group.groupCode})</td>
                      <td className="text-end">{money(group.subtotal.prevDue)}</td>
                      <td className="text-end">{money(group.subtotal.month1)}</td>
                      <td className="text-end">{money(group.subtotal.month2)}</td>
                      <td className="text-end">{money(group.subtotal.month3)}</td>
                      <td className="text-end">{money(group.subtotal.lessAtCr)}</td>
                      <td className="text-end">{money(group.subtotal.netDue)}</td>
                      <td />
                      <td className="text-end">{money(group.subtotal.penalty)}</td>
                      <td />
                    </tr>,
                  ])
                )}
              </tbody>
              {groups.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={4}>Grand Total</td>
                    <td className="text-end">{money(totals.prevDue)}</td>
                    <td className="text-end">{money(totals.month1)}</td>
                    <td className="text-end">{money(totals.month2)}</td>
                    <td className="text-end">{money(totals.month3)}</td>
                    <td className="text-end">{money(totals.lessAtCr)}</td>
                    <td className="text-end">{money(totals.netDue)}</td>
                    <td />
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td />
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
