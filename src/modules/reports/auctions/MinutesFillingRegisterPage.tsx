import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type MinutesFillingRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/minutes-filling-register';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function MinutesFillingRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [month, setMonth] = useState(MONTHS[new Date().getMonth()]);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [rows, setRows] = useState<MinutesFillingRow[]>([]);
  const [totals, setTotals] = useState({ chitAmount: 0, bidAmt: 0, bidPayable: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.months?.length) setMonth(data.months[new Date().getMonth()] || data.months[0]);
        if (data.years?.[0]) setYear(data.years[0]);
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void auctionReportApi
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
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.minutesFillingRegister({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        month,
        year: Number(year),
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate minutes filling register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Minutes Filling Register"
        description="Reports → Auctions → Minutes Filling Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Registered Office Minutes Report">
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
            <label className="form-label small mb-1">Group</label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">All Groups</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Month</label>
            <select className="form-select" value={month} onChange={(e) => setMonth(e.target.value)}>
              {(lookups?.months?.length ? lookups.months : MONTHS).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Year</label>
            <select className="form-select" value={year} onChange={(e) => setYear(e.target.value)}>
              {(lookups?.years?.length
                ? lookups.years
                : Array.from({ length: 12 }, (_, i) => String(new Date().getFullYear() - i))
              ).map((y) => (
                <option key={y} value={y}>
                  {y}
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
        <ReportCard title="Minutes Filling Register">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>GroupName</th>
                  <th>BLawNo</th>
                  <th>AcnNo</th>
                  <th>ChitNo</th>
                  <th>SubName</th>
                  <th>AcnDate</th>
                  <th className="text-end">ChitAmount</th>
                  <th className="text-end">BidAmt</th>
                  <th className="text-end">BidPayable</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.groupName}-${row.acnNo}-${idx}`}>
                      <td>{row.groupName}</td>
                      <td>{row.blawNo}</td>
                      <td>{row.acnNo || ''}</td>
                      <td>{row.chitNo}</td>
                      <td>{row.subName}</td>
                      <td>{formatDate(row.acnDate)}</td>
                      <td className="text-end">{money(row.chitAmount)}</td>
                      <td className="text-end">{money(row.bidAmt)}</td>
                      <td className="text-end">{money(row.bidPayable)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totals.chitAmount)}</td>
                    <td className="text-end">{money(totals.bidAmt)}</td>
                    <td className="text-end">{money(totals.bidPayable)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <div className="row text-center mt-4 pt-3 border-top small">
            {['Regn.Asst', 'Accountant', 'Br.Manager', 'D.M', 'A.G.M.'].map((label) => (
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
