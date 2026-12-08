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

const PAGE_PATH = '/reports/accounts/balance-sheet';

export default function BalanceSheetPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [liabilities, setLiabilities] = useState<Array<{ particulars: string; amount: number }>>([]);
  const [assets, setAssets] = useState<Array<{ particulars: string; amount: number }>>([]);
  const [liabilityTotal, setLiabilityTotal] = useState(0);
  const [assetTotal, setAssetTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi
      .lookups()
      .then(setLookups)
      .catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.balanceSheet({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        uptoDate,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setLiabilities(result.liabilities ?? []);
      setAssets(result.assets ?? []);
      setLiabilityTotal(result.liabilityTotal ?? 0);
      setAssetTotal(result.assetTotal ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate balance sheet.'));
    } finally {
      setLoading(false);
    }
  };

  const maxRows = Math.max(liabilities.length, assets.length);

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Balance Sheet"
        description="Reports → Accounts → Balance Sheet"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Balance Sheet">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? [{ branchId: 0, branchName: 'All Branches', branchCode: 'ALL' }]).map(
                (b) => (
                  <option key={b.branchId} value={b.branchId === 0 ? '' : b.branchId}>
                    {b.branchName}
                  </option>
                )
              )}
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
        <ReportCard title="Balance Sheet">
          <div className="text-center mb-2">
            <div className="fw-bold">{company?.companyName}</div>
            <div className="small">{company?.companyAddress}</div>
            <div className="fw-semibold mt-1">Balance Sheet</div>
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
                    <th>Liabilities</th>
                    <th className="text-end">Amount</th>
                    <th>Assets</th>
                    <th className="text-end">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: maxRows || 1 }).map((_, idx) => (
                    <tr key={idx}>
                      <td>{liabilities[idx]?.particulars ?? ''}</td>
                      <td className="text-end">
                        {liabilities[idx] ? money(liabilities[idx].amount) : ''}
                      </td>
                      <td>{assets[idx]?.particulars ?? ''}</td>
                      <td className="text-end">{assets[idx] ? money(assets[idx].amount) : ''}</td>
                    </tr>
                  ))}
                  <tr className="fw-semibold">
                    <td>Total</td>
                    <td className="text-end">{money(liabilityTotal)}</td>
                    <td>Total</td>
                    <td className="text-end">{money(assetTotal)}</td>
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
