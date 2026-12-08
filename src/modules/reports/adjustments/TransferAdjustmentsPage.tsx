import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  adjustmentReportApi,
  type AdjustmentReportLookups,
  type TransferAdjustmentRow,
} from '../../../services/adjustmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/adjustments/transfer-adjustments';

export default function TransferAdjustmentsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AdjustmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<TransferAdjustmentRow[]>([]);
  const [count, setCount] = useState(0);
  const [totals, setTotals] = useState({
    rectAmt: 0,
    subAmt: 0,
    penalty: 0,
    incCharges: 0,
  });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await adjustmentReportApi.lookups();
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
      const result = await adjustmentReportApi.transferAdjustments({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
      setCount(result.count ?? result.data?.length ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate transfer adjustments report.'));
      setRows([]);
      setCount(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Transfer Adjustments"
        description="Reports → Adjustments → Transfer Adjustments"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Transfer Adjustment Report">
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
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              {(lookups?.dateRanges ?? ['Current Year']).map((item) => (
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
        <ReportCard title="Transfer Adjustment Report">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th rowSpan={2}>SNo.</th>
                  <th colSpan={2} className="text-center">
                    Receipts
                  </th>
                  <th rowSpan={2}>Chit Reference</th>
                  <th rowSpan={2}>SubName</th>
                  <th rowSpan={2} className="text-end">
                    Rect.Amt.
                  </th>
                  <th rowSpan={2}>Transfer From</th>
                  <th rowSpan={2} className="text-end">
                    Sub.Amt.
                  </th>
                  <th rowSpan={2} className="text-end">
                    Penalty
                  </th>
                  <th rowSpan={2} className="text-end">
                    Inc Charges
                  </th>
                </tr>
                <tr>
                  <th>Date</th>
                  <th>No</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.receiptNo}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td>{row.receiptNo}</td>
                      <td>{row.chitReference}</td>
                      <td>{row.subName}</td>
                      <td className="text-end">{money(row.rectAmt)}</td>
                      <td>{row.transferFrom}</td>
                      <td className="text-end">{money(row.subAmt)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.incCharges)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={2}>Count: {count}</td>
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(totals.rectAmt)}</td>
                    <td />
                    <td className="text-end">{money(totals.subAmt)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.incCharges)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <div className="row text-center mt-4 pt-3 border-top small">
            {['Accountant', 'A.B.M.', 'Br. Manager', 'A.O.', 'A.G.M.'].map((label) => (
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
