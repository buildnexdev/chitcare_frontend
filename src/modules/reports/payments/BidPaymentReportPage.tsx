import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type BidPaymentRow,
  type PaymentReportLookups,
} from '../../../services/paymentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/payments/bid-payment';

export default function BidPaymentReportPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [reportOrder, setReportOrder] = useState('Group Wise');
  const [reportMode, setReportMode] = useState('ALL');
  const [rows, setRows] = useState<BidPaymentRow[]>([]);
  const [totals, setTotals] = useState({ chitValue: 0, paidAmt: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await paymentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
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
      const result = await paymentReportApi.bidPayments({
        branchId: Number(branchId),
        dateRange,
        reportOrder,
        reportMode,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? { chitValue: 0, paidAmt: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bid payment report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Bid Payment Report"
        description="Reports → Payments → Bid Payment"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Bid Payment Report Filters">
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
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Report Order</label>
            <select
              className="form-select"
              value={reportOrder}
              onChange={(e) => setReportOrder(e.target.value)}
            >
              {(lookups?.reportOrders ?? ['Group Wise', 'Date Wise']).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Report Mode</label>
            <select
              className="form-select"
              value={reportMode}
              onChange={(e) => setReportMode(e.target.value)}
            >
              {(lookups?.reportModes ?? ['ALL', 'Paid', 'Unpaid']).map((m) => (
                <option key={m} value={m}>
                  {m}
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
        <ReportCard title="Bid Payment Report">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Bidder Name</th>
                  <th>Chit Reference</th>
                  <th>Acn No</th>
                  <th className="text-end">Chit Value</th>
                  <th>Max Discount</th>
                  <th className="text-end">Paid Amt</th>
                  <th>Surety Submit</th>
                  <th>Payment Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.chitReference}-${idx}`}>
                      <td>{row.bidderName}</td>
                      <td>{row.chitReference}</td>
                      <td>{row.auctionNumber || ''}</td>
                      <td className="text-end">{money(row.chitValue)}</td>
                      <td>{row.maxDiscount}</td>
                      <td className="text-end">{money(row.paidAmt)}</td>
                      <td>{formatDate(row.suretySubmitDate)}</td>
                      <td>{formatDate(row.paymentDate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(totals.chitValue)}</td>
                    <td />
                    <td className="text-end">{money(totals.paidAmt)}</td>
                    <td colSpan={2} />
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