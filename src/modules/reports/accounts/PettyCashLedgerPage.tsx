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

const PAGE_PATH = '/reports/accounts/petty-cash-ledger';

export default function PettyCashLedgerPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('0');
  const [mode, setMode] = useState('All Accounts');
  const [accountId, setAccountId] = useState('');
  const [fromDate, setFromDate] = useState(`${new Date().getFullYear()}-04-01`);
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [groups, setGroups] = useState<
    Array<{
      accountName: string;
      lines: Array<{
        date: string | null;
        particulars: string;
        voucherNo: string;
        debit: number;
        credit: number;
        closingBalance: string;
      }>;
    }>
  >([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!fromDate || !toDate) {
      setError('From Date and To Date are required.');
      return;
    }
    if (mode === 'Single Account' && !accountId) {
      setError('Select an account.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.pettyCashLedger({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        fromDate,
        toDate,
        accountId: mode === 'Single Account' && accountId ? Number(accountId) : undefined,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setGroups(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate petty cash ledger.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader title="Petty Cash Ledger" description="Reports → Accounts → Petty Cash Ledger" backTo={nav?.backTo} backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'} />
      <ReportCard title="Petty Cash Ledger">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>{b.branchName}</option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1 d-block">Type</label>
            {(lookups?.accountSelectModes ?? ['All Accounts', 'Selected Accounts', 'Single Account']).map((item) => (
              <label key={item} className="form-check form-check-inline">
                <input type="radio" className="form-check-input" checked={mode === item} onChange={() => setMode(item)} />
                <span className="form-check-label">{item}</span>
              </label>
            ))}
          </div>
          {mode === 'Single Account' ? (
            <div className="col-md-3">
              <label className="form-label small mb-1">Account</label>
              <select className="form-select" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                <option value="">Select</option>
                {(lookups?.accounts ?? []).map((a) => (
                  <option key={a.accountId} value={a.accountId}>{a.accountName}</option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="col-md-3">
            <label className="form-label small mb-1">From Date</label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">To Date</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>
        <ReportActions generating={loading} onGenerate={() => void generate()} onBack={() => navigate(nav?.backTo || '/')} onMainMenu={() => navigate('/')} />
      </ReportCard>
      {generated ? (
        <ReportCard title="PETTY CASH LEDGER">
          <div className="text-center mb-2">
            <div className="fw-bold">{company?.companyName}</div>
            <div className="small">{company?.companyAddress}</div>
            <div className="small">Branch: {branchName} | Date: {formatDate(fromDate)} To {formatDate(toDate)}</div>
          </div>
          {loading ? <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div> : groups.length ? (
            groups.map((group) => (
              <div key={group.accountName} className="mb-4">
                <div className="fst-italic fw-semibold mb-1">{group.accountName}</div>
                <div className="table-responsive">
                  <table className="table table-bordered table-sm mb-0">
                    <thead>
                      <tr style={{ background: '#c5b3d9' }}>
                        <th>Date</th>
                        <th>Particulars</th>
                        <th>Voucher No.</th>
                        <th className="text-end">Debit</th>
                        <th className="text-end">Credit</th>
                        <th className="text-end">Closing Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.lines.map((row, idx) => (
                        <tr key={`${group.accountName}-${idx}`}>
                          <td>{formatDate(row.date)}</td>
                          <td>{row.particulars}</td>
                          <td>{row.voucherNo}</td>
                          <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                          <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                          <td className="text-end">{row.closingBalance}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center text-muted py-3">No records found.</div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
