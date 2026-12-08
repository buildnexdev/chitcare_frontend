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

const PAGE_PATH = '/reports/accounts/vertical-balance-sheet';

type Section = {
  title: string;
  lines: Array<{ name: string; amount: number }>;
  total: number;
};

export default function VerticalBalanceSheetPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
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
      const result = await accountReportApi.verticalBalanceSheet({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        uptoDate,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setSections(result.sections ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate vertical balance sheet.'));
      setSections([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Vertical Balance Sheet"
        description="Reports → Accounts → Vertical Balance Sheet"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Vertical Balance Sheet">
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
        <ReportCard title="Statement">
          <div className="text-center mb-3">
            <div className="fw-bold">{company?.companyName}</div>
            <div className="small">{company?.companyAddress}</div>
            <div className="small">Branch: {branchName} | Date: {formatDate(uptoDate)}</div>
          </div>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="mx-auto" style={{ maxWidth: 720 }}>
              {sections.map((section) => (
                <div key={section.title} className="mb-4">
                  <div className="fw-bold mb-2">{section.title}</div>
                  {section.lines.map((line) => (
                    <div key={line.name} className="d-flex justify-content-between border-bottom py-1">
                      <em>{line.name}</em>
                      <span>{money(line.amount)}</span>
                    </div>
                  ))}
                  <div className="d-flex justify-content-between fw-semibold border-top border-dark pt-1 mt-1">
                    <span>Total</span>
                    <span style={{ borderBottom: '3px double #000' }}>{money(section.total)}</span>
                  </div>
                </div>
              ))}
              {!sections.length ? <div className="text-center text-muted">No records found.</div> : null}
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
