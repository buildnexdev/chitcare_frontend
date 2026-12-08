import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  accountReportApi,
  type AccountReportLookups,
  type CompanyInfo,
} from '../../../services/accountReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { formatDate, money, ReportActions, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/accounts/trial-balance';

export default function TrialBalancePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [fromDate, setFromDate] = useState(`${new Date().getFullYear()}-04-01`);
  const [toDate, setToDate] = useState(todayIso());
  const [expandLevel, setExpandLevel] = useState('1 Level');
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [rows, setRows] = useState<Array<{ particulars: string; debit: number; credit: number }>>([]);
  const [totals, setTotals] = useState({ debit: 0, credit: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.trialBalance({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        fromDate,
        toDate,
        expandLevel,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setRows(result.rows ?? []);
      setTotals(result.totals ?? { debit: 0, credit: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate trial balance.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Trial Balance"
        description="Reports → Accounts → Trial Balance"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Trial Balance">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId === 0 ? '' : b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">From Date</label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">To Date</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Expand Up To</label>
            <select className="form-select" value={expandLevel} onChange={(e) => setExpandLevel(e.target.value)}>
              {(lookups?.expandLevels ?? ['1 Level', '2 Level', 'All']).map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>
        <ReportActions generating={loading} onGenerate={() => void generate()} onBack={() => navigate(nav?.backTo || '/')} onMainMenu={() => navigate('/')} />
      </ReportCard>
      {generated ? (
        <ReportCard title="TRIAL BALANCE">
          <div className="text-center mb-2">
            <div className="fw-bold">{company?.companyName}</div>
            <div className="small">Branch: {branchName} | Date: {formatDate(fromDate)} To {formatDate(toDate)}</div>
          </div>
          {loading ? <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div> : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>PARTICULARS</th>
                    <th className="text-end">DEBIT</th>
                    <th className="text-end">CREDIT</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? rows.map((row) => (
                    <tr key={row.particulars}>
                      <td>{row.particulars}</td>
                      <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={3} className="text-center text-muted">No records found.</td></tr>
                  )}
                </tbody>
                {rows.length ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td>TOTAL</td>
                      <td className="text-end">{money(totals.debit)}</td>
                      <td className="text-end">{money(totals.credit)}</td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
