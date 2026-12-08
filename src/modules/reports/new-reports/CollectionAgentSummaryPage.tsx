import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { formatDate, money, ReportActions, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/new-reports/collection-agent-summary';

export default function CollectionAgentSummaryPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [collectionAgentName, setCollectionAgentName] = useState('');
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [branchName, setBranchName] = useState('');
  const [cashRows, setCashRows] = useState<
    Array<{ sno: number; agentName: string; daily: number; monthly: number; total: number }>
  >([]);
  const [chequeRows, setChequeRows] = useState<
    Array<{ sno: number; agentName: string; daily: number; monthly: number; total: number }>
  >([]);
  const [cashTotals, setCashTotals] = useState({ daily: 0, monthly: 0, total: 0 });
  const [chequeTotals, setChequeTotals] = useState({ daily: 0, monthly: 0, total: 0 });
  const [grandTotal, setGrandTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId || !fromDate) {
      setError('Branch and from date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.collectionAgentSummary({
        branchId: Number(branchId),
        ...(collectionAgentName.trim() ? { collectionAgentName: collectionAgentName.trim() } : {}),
        fromDate,
        toDate,
      });
      setBranchName(result.branchName);
      setCashRows(result.cashRows ?? []);
      setChequeRows(result.chequeRows ?? []);
      setCashTotals(result.cashTotals);
      setChequeTotals(result.chequeTotals);
      setGrandTotal(result.grandTotal);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setCashRows([]);
      setChequeRows([]);
    } finally {
      setLoading(false);
    }
  };

  const renderTable = (
    title: string,
    rows: Array<{ sno: number; agentName: string; daily: number; monthly: number; total: number }>,
    totals: { daily: number; monthly: number; total: number }
  ) => (
    <div className="mb-4">
      <h4 className="h6 fw-bold text-center mb-2">{title}</h4>
      <div className="table-responsive">
        <table className="table table-bordered table-sm mb-0">
          <thead>
            <tr style={{ background: '#c5b3d9' }}>
              <th>S.No</th>
              <th>Collection Agent</th>
              <th className="text-end">Daily</th>
              <th className="text-end">Monthly</th>
              <th className="text-end">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={`${title}-${row.sno}`}>
                  <td>{row.sno}</td>
                  <td>{row.agentName}</td>
                  <td className="text-end">{money(row.daily)}</td>
                  <td className="text-end">{money(row.monthly)}</td>
                  <td className="text-end">{money(row.total)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="text-center text-muted">
                  No records found.
                </td>
              </tr>
            )}
          </tbody>
          {rows.length ? (
            <tfoot>
              <tr className="fw-semibold">
                <td colSpan={2} className="text-end">
                  Total
                </td>
                <td className="text-end">{money(totals.daily)}</td>
                <td className="text-end">{money(totals.monthly)}</td>
                <td className="text-end">{money(totals.total)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Collection Agent Summary"
        description="Reports → New Reports → Collection Agent Summary"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Collection Agent Summary">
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
            <label className="form-label small mb-1">Agent Name</label>
            <input
              className="form-control"
              value={collectionAgentName}
              onChange={(e) => setCollectionAgentName(e.target.value)}
              placeholder="Optional filter"
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> From
            </label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">To</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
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
        <ReportCard title="Collection Agent Summary">
          <div className="text-center small mb-3">
            Branch: {branchName} | {formatDate(fromDate)} to {formatDate(toDate)}
          </div>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <>
              {renderTable('Cash Collections', cashRows, cashTotals)}
              {renderTable('Cheque Collections', chequeRows, chequeTotals)}
              <div className="text-end fw-bold">Grand Total: {money(grandTotal)}</div>
            </>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}