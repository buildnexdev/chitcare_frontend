import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type AgentWiseOutstandingRow,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  money,
  ReportActions,
  ReportCard,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/outstandings/self-chit-wise-outstanding';

export default function SelfChitWiseOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [selfChitId, setSelfChitId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [memberStatus, setMemberStatus] = useState('All');
  const [printAddress, setPrintAddress] = useState(false);
  const [allBranches, setAllBranches] = useState(false);
  const [rows, setRows] = useState<AgentWiseOutstandingRow[]>([]);
  const [monthHeaders, setMonthHeaders] = useState(['', '', '']);
  const [totals, setTotals] = useState({
    prevDue: 0,
    month1: 0,
    month2: 0,
    month3: 0,
    lessAtCr: 0,
    netDue: 0,
    penalty: 0,
  });
  const [breakup, setBreakup] = useState({
    nps: 0,
    sb: 0,
    ps: 0,
    sf: 0,
    total: 0,
  });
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
        setSelfChitId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const persons = useMemo(
    () =>
      (lookups?.selfChitPersons ?? []).filter(
        (p) => allBranches || String(p.branchId) === branchId
      ),
    [lookups, branchId, allBranches]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !selfChitId || !date) {
      setError('Branch, Person Name and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.selfChitWise({
        branchId: Number(branchId),
        selfChitId: Number(selfChitId),
        date,
        memberStatus,
        printAddress: printAddress ? 1 : 0,
        allBranches: allBranches ? 1 : 0,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
      setMonthHeaders(result.monthHeaders ?? ['', '', '']);
      setBreakup(result.breakup);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate self chit wise outstanding.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Self Chit Wise Outstanding"
        description="Reports → Out Standings → Self chit Wise out Standings"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Self Chit Wise Outstanding Report">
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Person Name
            </label>
            <select
              className="form-select"
              value={selfChitId}
              onChange={(e) => setSelfChitId(e.target.value)}
            >
              <option value="">Select</option>
              {persons.map((p) => (
                <option key={p.selfChitId} value={p.selfChitId}>
                  {p.memberName}
                </option>
              ))}
            </select>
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
        <ReportCard title="Collection Agent Wise Outstanding Report">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>S.No.</th>
                  <th>Chit Ref.</th>
                  <th>Subscriber Name</th>
                  <th>Status</th>
                  <th>Inst</th>
                  <th className="text-end">Prev. Due</th>
                  <th className="text-end">{monthHeaders[0] || 'M-2'}</th>
                  <th className="text-end">{monthHeaders[1] || 'M-1'}</th>
                  <th className="text-end">{monthHeaders[2] || 'M'}</th>
                  <th className="text-end">Less At Cr.</th>
                  <th className="text-end">Net Due</th>
                  <th>Phone</th>
                  <th className="text-end">Pen</th>
                  <th>Rinst</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={14} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.chitRef}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{row.chitRef}</td>
                      <td>
                        {row.subscriberName}
                        {row.address ? (
                          <div className="small text-muted">{row.address}</div>
                        ) : null}
                      </td>
                      <td>{row.status}</td>
                      <td>{row.inst}</td>
                      <td className="text-end">{money(row.prevDue)}</td>
                      <td className="text-end">{money(row.month1)}</td>
                      <td className="text-end">{money(row.month2)}</td>
                      <td className="text-end">{money(row.month3)}</td>
                      <td className="text-end">{money(row.lessAtCr)}</td>
                      <td className="text-end">{money(row.netDue)}</td>
                      <td>{row.phone}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td>{row.rinst}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={5}>Total</td>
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

          <div className="mt-4" style={{ maxWidth: 360 }}>
            <h4 className="h6 fw-bold">Enrolment Position Wise Breakup</h4>
            <table className="table table-bordered table-sm mb-0">
              <tbody>
                <tr>
                  <td>N.P.S.</td>
                  <td className="text-end">{money(breakup.nps)}</td>
                </tr>
                <tr>
                  <td>S.B.</td>
                  <td className="text-end">{money(breakup.sb)}</td>
                </tr>
                <tr>
                  <td>P.S.</td>
                  <td className="text-end">{money(breakup.ps)}</td>
                </tr>
                <tr>
                  <td>S.F.</td>
                  <td className="text-end">{money(breakup.sf)}</td>
                </tr>
                <tr className="fw-semibold">
                  <td>TOTAL</td>
                  <td className="text-end">{money(breakup.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="row text-center mt-4 pt-3 border-top small">
            {['Accountant', 'A.B.M.', 'Br.Manager', 'A.O.', 'A.G.M.'].map((label) => (
              <div className="col" key={label}>
                <div className="pt-4">________________</div>
                <div>{label}</div>
              </div>
            ))}
          </div>
        </ReportCard>
      ) : null}
    </div>
  );
}
