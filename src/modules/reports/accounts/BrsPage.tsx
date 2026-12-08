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
import { CompanyReportHeader } from './accountsReportShared';
import { formatDate, money, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/accounts/brs';

const CHEQUE_TYPES = [
  'All',
  'On Hand',
  'Deposited',
  'Honored',
  'Returned',
  'Issued',
  'Cleared',
  'Dis Honored',
];

export default function BrsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [chequeType, setChequeType] = useState('All');
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [rows, setRows] = useState<
    Array<{
      date: string | null;
      status: string;
      account: string;
      chequeNo: string;
      bank: string;
      deposits: number;
      withdrawals: number;
    }>
  >([]);
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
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
      const result = await accountReportApi.brs({
        branchId: Number(branchId),
        ...(bankAccountId ? { bankAccountId: Number(bankAccountId) } : {}),
        dateRange,
        chequeType,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setBankAccountName(result.bankAccountName ?? '');
      setRows(result.data ?? []);
      setSummary(result.summary);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate B.R.S.'));
      setRows([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  const chequeTypes = lookups?.chequeTypes ?? CHEQUE_TYPES;
  const dateRanges = lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year'];
  const banks = lookups?.bankAccounts ?? lookups?.accounts?.filter((a) =>
    /bank/i.test(`${a.accountName} ${a.accountType}`)
  ) ?? [];

  const s = summary ?? {};

  return (
    <div className="emp-list-page">
      <PageHeader
        title="B.R.S"
        description="Reports → Accounts → Bank Reconciliation Statement"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Bank Reconciliation Statement">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select</option>
              {(lookups?.branches ?? [])
                .filter((b) => b.branchId !== 0)
                .map((b) => (
                  <option key={b.branchId} value={b.branchId}>
                    {b.branchName}
                  </option>
                ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Bank Account</label>
            <select
              className="form-select"
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
            >
              <option value="">All Bank Accounts</option>
              {banks.map((b) => (
                <option key={b.accountId} value={b.accountId}>
                  {b.accountName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {dateRanges.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="form-label small mb-1 d-block mt-2">Cheque Type</label>
        <div className="d-flex flex-wrap gap-3 mb-2">
          {chequeTypes.map((type) => (
            <label key={type} className="form-check form-check-inline small mb-0">
              <input
                className="form-check-input"
                type="radio"
                name="chequeType"
                checked={chequeType === type}
                onChange={() => setChequeType(type)}
              />
              <span className="form-check-label">{type}</span>
            </label>
          ))}
        </div>
        <div className="d-flex flex-wrap gap-2 justify-content-center my-3">
          <button type="button" className="btn btn-primary px-4" onClick={() => void generate()} disabled={loading}>
            {loading ? 'Loading…' : 'View'}
          </button>
          <button type="button" className="btn btn-outline-primary px-4" onClick={() => void generate()} disabled={loading}>
            Refresh
          </button>
          <button type="button" className="btn btn-outline-secondary px-4" onClick={() => navigate(nav?.backTo || '/')}>
            Back
          </button>
          <button type="button" className="btn btn-success px-4" onClick={() => navigate('/')}>
            Main Menu
          </button>
        </div>
      </ReportCard>

      {generated ? (
        <ReportCard title="B.R.S">
          <CompanyReportHeader
            company={company}
            title="Bank Reconciliation Statement"
            meta={`Branch: ${branchName}${bankAccountName ? ` | Bank: ${bankAccountName}` : ''} | As on ${formatDate(todayIso())}`}
          />
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-bordered table-sm mb-0">
                  <thead>
                    <tr style={{ background: '#c5b3d9' }}>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Account</th>
                      <th>Cheque No.</th>
                      <th>Bank</th>
                      <th className="text-end">Deposits</th>
                      <th className="text-end">Withdrawals</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length ? (
                      rows.map((row, idx) => (
                        <tr key={`${row.chequeNo}-${idx}`}>
                          <td>{formatDate(row.date)}</td>
                          <td>{row.status}</td>
                          <td>{row.account}</td>
                          <td>{row.chequeNo}</td>
                          <td>{row.bank}</td>
                          <td className="text-end">{row.deposits ? money(row.deposits) : ''}</td>
                          <td className="text-end">{row.withdrawals ? money(row.withdrawals) : ''}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="text-center text-muted">
                          No records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {summary ? (
                <div className="row g-2 mt-3 small border-top pt-3">
                  <div className="col-md-4">
                    <div className="d-flex justify-content-between">
                      <span>Balance As Per Books</span>
                      <span>{money(s.balanceAsPerBooks ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Deposited But Not Credited</span>
                      <span>{money(s.depositedButNotCredited ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Issued But Not Debited</span>
                      <span>{money(s.issuedButNotDebited ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between fw-semibold">
                      <span>Difference</span>
                      <span>{money(s.difference ?? 0)}</span>
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="d-flex justify-content-between">
                      <span>On Hand Cheques</span>
                      <span>{money(s.onHandCheques ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Deposited (No Status)</span>
                      <span>{money(s.depositedButNoStatus ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Honored Cheques</span>
                      <span>{money(s.honoredCheques ?? 0)}</span>
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="d-flex justify-content-between">
                      <span>Returned Cheques</span>
                      <span>{money(s.returnedCheques ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Issued (No Status)</span>
                      <span>{money(s.issuedButNoStatus ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Cleared Cheques</span>
                      <span>{money(s.clearedCheques ?? 0)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Dis Honored</span>
                      <span>{money(s.disHonoredCheques ?? 0)}</span>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
