import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DayToDayForm2Row,
} from '../../../services/collectionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/day-to-day-register';

const emptyTotals: DayToDayForm2Row = {
  rectDate: null,
  chitCollection: 0,
  penalty: 0,
  postage: 0,
  bankCharges: 0,
  chitRegnReceipt: 0,
  total: 0,
  dailyChitSuspense: 0,
  monthlyChitSuspense: 0,
  dividend: 0,
};

export default function DayToDayCollectionRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<DayToDayForm2Row[]>([]);
  const [totals, setTotals] = useState<DayToDayForm2Row>(emptyTotals);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await collectionReportApi.lookups();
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
      const result = await collectionReportApi.dayToDayForm2({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? emptyTotals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate day to day collection register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Day To Day Register"
        description="Reports → Collections → Day To Day Collection Register Form II"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Day To Day Collection Register (Form2)">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-4">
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
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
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
        <ReportCard title="Day To Day Collection Register (Form2)">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>RectDate</th>
                  <th className="text-end">Chit Collection</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Postage</th>
                  <th className="text-end">Bank Charges</th>
                  <th className="text-end">Chit Regn Receipt</th>
                  <th className="text-end">Total</th>
                  <th className="text-end">Daily Chit Suspense</th>
                  <th className="text-end">Monthly Chit Suspense</th>
                  <th className="text-end">Dividend</th>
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
                    <tr key={row.rectDate ?? 'row'}>
                      <td>{formatDate(row.rectDate)}</td>
                      <td className="text-end">{money(row.chitCollection)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.postage)}</td>
                      <td className="text-end">{money(row.bankCharges)}</td>
                      <td className="text-end">{money(row.chitRegnReceipt)}</td>
                      <td className="text-end">{money(row.total)}</td>
                      <td className="text-end">{money(row.dailyChitSuspense)}</td>
                      <td className="text-end">{money(row.monthlyChitSuspense)}</td>
                      <td className="text-end">{money(row.dividend)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td>Total</td>
                    <td className="text-end">{money(totals.chitCollection)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.postage)}</td>
                    <td className="text-end">{money(totals.bankCharges)}</td>
                    <td className="text-end">{money(totals.chitRegnReceipt)}</td>
                    <td className="text-end">{money(totals.total)}</td>
                    <td className="text-end">{money(totals.dailyChitSuspense)}</td>
                    <td className="text-end">{money(totals.monthlyChitSuspense)}</td>
                    <td className="text-end">{money(totals.dividend)}</td>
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
