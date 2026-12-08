import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type SbListRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/sb-list';

export default function SbListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [month, setMonth] = useState('February');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [reportOrder, setReportOrder] = useState('Chit Amount');
  const [auctionDate, setAuctionDate] = useState('');
  const [rows, setRows] = useState<SbListRow[]>([]);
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
      const result = await auctionReportApi.sbList({
        branchId: Number(branchId),
        month: auctionDate ? undefined : month,
        year: auctionDate ? undefined : year,
        reportOrder,
        auctionDate: auctionDate || undefined,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate SB list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="S.B List"
        description="Reports → Auctions → SB LIST"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="SB List">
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
          <div className="col-md-3">
            <label className="form-label small mb-1">Auction Date</label>
            <input
              type="date"
              className="form-control"
              value={auctionDate}
              onChange={(e) => setAuctionDate(e.target.value)}
            />
            <div className="form-text">Leave blank for All</div>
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
        <ReportCard title="SB List — Successful Bidders (Unpaid)">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>SNO</th>
                  <th>Chit Ref</th>
                  <th className="text-end">Chit Amount</th>
                  <th>Auction Day</th>
                  <th>Auc. Time</th>
                  <th>Auc. No</th>
                  <th className="text-end">Bid Amount</th>
                  <th>Subscriber Name</th>
                  <th>Comm_Date</th>
                  <th>ByLaw.No</th>
                  <th>Inst.No</th>
                  <th className="text-end">Dividend</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={12} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.chitRef}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{row.chitRef}</td>
                      <td className="text-end">{money(row.chitAmount)}</td>
                      <td>{row.auctionDay}</td>
                      <td>{row.aucTime}</td>
                      <td>{row.aucNo}</td>
                      <td className="text-end">{money(row.bidAmount)}</td>
                      <td>{row.subscriberName}</td>
                      <td>{formatDate(row.commDate)}</td>
                      <td>{row.byeLawNo}</td>
                      <td>{row.instNo}</td>
                      <td className="text-end">{money(row.dividend)}</td>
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
