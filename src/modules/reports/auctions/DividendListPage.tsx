import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type DividendListRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/dividend-list';

export default function DividendListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [month, setMonth] = useState('February');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [reportOrder, setReportOrder] = useState('Chit Amount');
  const [rows, setRows] = useState<DividendListRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.years[0]) setYear(data.years[0]);
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.dividendList({
        branchId: Number(branchId),
        month,
        year,
        reportOrder,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate dividend list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Dividend List"
        description="Reports → Auctions → Dividend List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Dividend List">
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
          <div className="col-md-4">
            <label className="form-label small mb-1">Month & Year</label>
            <div className="d-flex gap-2">
              <select className="form-select" value={month} onChange={(e) => setMonth(e.target.value)}>
                {(lookups?.months ?? []).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select className="form-select" value={year} onChange={(e) => setYear(e.target.value)}>
                {(lookups?.years ?? []).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Report Order</label>
            <select
              className="form-select"
              value={reportOrder}
              onChange={(e) => setReportOrder(e.target.value)}
            >
              {(lookups?.reportOrders ?? ['Chit Amount']).map((item) => (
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
        <ReportCard title={`Dividend List for ${month} ${year}`}>
          <div className="table-responsive">
            <table className="table table-bordered table-sm table-striped align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>SNo.</th>
                  <th>Group Name</th>
                  <th className="text-end">RunIns</th>
                  <th className="text-end">Chit Amt</th>
                  <th className="text-end">Gross Inst.</th>
                  <th className="text-end">Inst. Dvnd.</th>
                  <th className="text-end">Net Amount</th>
                  <th className="text-end">Current Bid</th>
                  <th className="text-end">CumDividend</th>
                  <th className="text-end">CumSubscription</th>
                  <th>AuctionTime</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.groupName}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{row.groupName}</td>
                      <td className="text-end">{row.runIns}</td>
                      <td className="text-end">{money(row.chitAmt)}</td>
                      <td className="text-end">{money(row.grossInst)}</td>
                      <td className="text-end">{money(row.instDvnd)}</td>
                      <td className="text-end">{money(row.netAmount)}</td>
                      <td className="text-end">{money(row.currentBid)}</td>
                      <td className="text-end">{money(row.cumDividend)}</td>
                      <td className="text-end">{money(row.cumSubscription)}</td>
                      <td>{row.auctionTime}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
