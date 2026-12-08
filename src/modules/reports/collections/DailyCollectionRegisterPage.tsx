import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DailyCollectionRow,
} from '../../../services/collectionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/daily-collection-register';

export default function DailyCollectionRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [reportOrder, setReportOrder] = useState('Receipts');
  const [collectionMode, setCollectionMode] = useState('ALL');
  const [rows, setRows] = useState<DailyCollectionRow[]>([]);
  const [totals, setTotals] = useState({
    cash: 0,
    chequeDd: 0,
    adjust: 0,
    discount: 0,
    subscription: 0,
    penalty: 0,
    others: 0,
    grand: 0,
  });
  const [count, setCount] = useState(0);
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
    if (!branchId || !date) {
      setError('Branch and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.dailyRegister({
        branchId: Number(branchId),
        date,
        reportOrder,
        collectionMode,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
      setCount(result.count ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate daily collection register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Daily Collection Register"
        description="Reports → Collections → Daily Collection Register (D.C.R)"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Daily Collection Register (D.C.R)">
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Report Order</label>
            <select className="form-select" value={reportOrder} onChange={(e) => setReportOrder(e.target.value)}>
              {(lookups?.reportOrders ?? ['Receipts']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Collection Mode</label>
            <select
              className="form-select"
              value={collectionMode}
              onChange={(e) => setCollectionMode(e.target.value)}
            >
              {(lookups?.collectionModes ?? ['ALL']).map((item) => (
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
        <ReportCard title={`D.C.R as on ${formatDate(date)}`}>
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>TRNo</th>
                  <th>Rect No</th>
                  <th>Chit Ref</th>
                  <th>SubName</th>
                  <th className="text-end">Cash</th>
                  <th className="text-end">ChequeDD</th>
                  <th className="text-end">Adjust</th>
                  <th>Chq_No</th>
                  <th className="text-end">Discount</th>
                  <th className="text-end">Subscription</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Others</th>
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
                  rows.map((row, idx) => (
                    <tr key={`${row.rectNo}-${idx}`}>
                      <td>{row.trNo || '—'}</td>
                      <td>{row.rectNo}</td>
                      <td>{row.chitRef}</td>
                      <td>{row.subName}</td>
                      <td className="text-end">{money(row.cash)}</td>
                      <td className="text-end">{money(row.chequeDd)}</td>
                      <td className="text-end">{money(row.adjust)}</td>
                      <td>{row.chqNo || ''}</td>
                      <td className="text-end">{money(row.discount)}</td>
                      <td className="text-end">{money(row.subscription)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.others)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={4}>Count: {count} · Grand Total: {money(totals.grand)}</td>
                    <td className="text-end">{money(totals.cash)}</td>
                    <td className="text-end">{money(totals.chequeDd)}</td>
                    <td className="text-end">{money(totals.adjust)}</td>
                    <td />
                    <td className="text-end">{money(totals.discount)}</td>
                    <td className="text-end">{money(totals.subscription)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.others)}</td>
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
