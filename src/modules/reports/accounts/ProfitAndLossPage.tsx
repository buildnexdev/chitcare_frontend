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

const PAGE_PATH = '/reports/accounts/profit-and-loss';

export default function ProfitAndLossPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [left, setLeft] = useState<Array<{ particulars: string; amount: number }>>([]);
  const [right, setRight] = useState<Array<{ particulars: string; amount: number }>>([]);
  const [leftTotal, setLeftTotal] = useState(0);
  const [rightTotal, setRightTotal] = useState(0);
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
      const result = await accountReportApi.profitLoss({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        uptoDate,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setLeft(result.left ?? []);
      setRight(result.right ?? []);
      setLeftTotal(result.leftTotal ?? 0);
      setRightTotal(result.rightTotal ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate profit and loss account.'));
    } finally {
      setLoading(false);
    }
  };

  const maxRows = Math.max(left.length, right.length);

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Profit and Loss Account"
        description="Reports → Accounts → Profit and Loss Account"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Profit & Loss">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId === 0 ? '' : b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Upto Date</label>
            <input type="date" className="form-control" value={uptoDate} onChange={(e) => setUptoDate(e.target.value)} />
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
        <ReportCard title="Profit & Loss Account">
          <div className="text-center mb-2">
            <div className="fw-bold">{company?.companyName}</div>
            <div className="small">{company?.companyAddress}</div>
            <div className="fw-semibold">Profit & Loss Account</div>
            <div className="small d-flex justify-content-between px-2">
              <span>Branch: {branchName}</span>
              <span>Date: {formatDate(uptoDate)}</span>
            </div>
          </div>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>Particulars</th>
                    <th className="text-end">Amount</th>
                    <th>Particulars</th>
                    <th className="text-end">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: maxRows || 1 }).map((_, idx) => (
                    <tr key={idx}>
                      <td>{left[idx]?.particulars ?? ''}</td>
                      <td className="text-end">{left[idx] ? money(left[idx].amount) : ''}</td>
                      <td>{right[idx]?.particulars ?? ''}</td>
                      <td className="text-end">{right[idx] ? money(right[idx].amount) : ''}</td>
                    </tr>
                  ))}
                  <tr className="fw-semibold">
                    <td>Total</td>
                    <td className="text-end">{money(leftTotal)}</td>
                    <td>Total</td>
                    <td className="text-end">{money(rightTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
