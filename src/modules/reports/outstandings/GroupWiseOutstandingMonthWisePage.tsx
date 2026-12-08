import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type MonthWiseOutstandingRow,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/outstandings/group-wise-outstanding-month-wise';

export default function GroupWiseOutstandingMonthWisePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [header, setHeader] = useState<{
    groupName: string;
    auctionDay: string | null;
    auctionTime: string | null;
    chitAmount: number;
    runningInst: string;
    byeLawNo: string | null;
    installments: number;
    termDate: string | null;
    byeLawDate: string | null;
    commencementDate: string | null;
    reportDate: string;
  } | null>(null);
  const [rows, setRows] = useState<MonthWiseOutstandingRow[]>([]);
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
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId || !dueDate) {
      setError('Branch, Group and Due Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.groupWiseMonth({
        branchId: Number(branchId),
        groupId: Number(groupId),
        dueDate,
      });
      setHeader(result.header);
      setRows(result.data ?? []);
      setTotals(result.totals);
      setMonthHeaders(result.monthHeaders ?? ['', '', '']);
      setBreakup(result.positionBreakup);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate group wise outstanding (month wise).'));
      setRows([]);
      setHeader(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Group Wise Outstanding (Month Wise)"
        description="Reports → Out Standings → Group Wise outstanding (Month Wise)"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Group Wise Outstanding Report">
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
              <span className="text-danger">*</span> Group
            </label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Select</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Due Date
            </label>
            <input
              type="date"
              className="form-control"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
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
        <ReportCard title="Group Wise Outstanding Report">
          {header ? (
            <div className="table-responsive mb-3">
              <table className="table table-bordered table-sm mb-0">
                <tbody>
                  <tr>
                    <td>
                      <strong>Group Name:</strong> {header.groupName}
                    </td>
                    <td>
                      <strong>Auction Day:</strong> {header.auctionDay || ''}
                    </td>
                    <td>
                      <strong>Auction Time:</strong> {header.auctionTime || ''}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Chit Amount:</strong> {money(header.chitAmount)}
                    </td>
                    <td>
                      <strong>Running Inst.:</strong> {header.runningInst}
                    </td>
                    <td>
                      <strong>Bye-Law No.:</strong> {header.byeLawNo || ''}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Installments:</strong> {header.installments || ''}
                    </td>
                    <td>
                      <strong>Term. Date:</strong> {formatDate(header.termDate)}
                    </td>
                    <td>
                      <strong>Bye-Law Date:</strong> {formatDate(header.byeLawDate)}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Comm. Date:</strong> {formatDate(header.commencementDate)}
                    </td>
                    <td colSpan={2}>
                      <strong>Report Date:</strong>{' '}
                      {header.reportDate
                        ? new Date(header.reportDate).toLocaleString('en-IN')
                        : ''}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : null}

          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>S.No</th>
                  <th>Tkt</th>
                  <th>Subscriber Name</th>
                  <th>Status</th>
                  <th>DueInst</th>
                  <th className="text-end">Prev. Due</th>
                  <th className="text-end">{monthHeaders[0] || 'M-2'}</th>
                  <th className="text-end">{monthHeaders[1] || 'M-1'}</th>
                  <th className="text-end">{monthHeaders[2] || 'M'}</th>
                  <th className="text-end">Less At Cr.</th>
                  <th className="text-end">Net Due</th>
                  <th>Phone</th>
                  <th className="text-end">Penalty</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={13} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.tkt}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{row.tkt}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.status}</td>
                      <td>{row.dueInst}</td>
                      <td className="text-end">{money(row.prevDue)}</td>
                      <td className="text-end">{money(row.month1)}</td>
                      <td className="text-end">{money(row.month2)}</td>
                      <td className="text-end">{money(row.month3)}</td>
                      <td className="text-end">{money(row.lessAtCr)}</td>
                      <td className="text-end">{money(row.netDue)}</td>
                      <td>{row.phone}</td>
                      <td className="text-end">{money(row.penalty)}</td>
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
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>

          <div className="mt-4" style={{ maxWidth: 360 }}>
            <table className="table table-bordered table-sm mb-0">
              <thead>
                <tr>
                  <th>Position</th>
                  <th className="text-end">Outstanding</th>
                </tr>
              </thead>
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
        </ReportCard>
      ) : null}
    </div>
  );
}
