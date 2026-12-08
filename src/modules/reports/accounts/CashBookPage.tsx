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
import { formatDate, money, ReportActions, ReportCard, ReportSignatures, todayIso } from '../enrollments/reportShared';
import { branchQuery, CompanyReportHeader } from './accountsReportShared';

const PAGE_PATH = '/reports/accounts/cash-book';

type CashBookRow = {
  particulars: string;
  openingBalance: string;
  debit: number;
  credit: number;
  closingBalance: string;
};

export default function CashBookPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [rows, setRows] = useState<CashBookRow[]>([]);
  const [totals, setTotals] = useState({
    openingBalance: '',
    debit: 0,
    credit: 0,
    closingBalance: '',
  });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!fromDate) {
      setError('From Date is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.cashBook({
        ...branchQuery(branchId),
        fromDate,
        toDate,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setRows(result.data ?? []);
      setTotals(
        result.totals ?? {
          openingBalance: '',
          debit: 0,
          credit: 0,
          closingBalance: '',
        }
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate cash book.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Cash Book"
        description="Reports → Accounts → Cash Book"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Cash Book Filters">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> From Date
            </label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">To Date</label>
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
        <ReportCard title="Cash Book">
          <CompanyReportHeader
            company={company}
            title="Cash Book"
            meta={`${branchName} · ${formatDate(fromDate)} to ${formatDate(toDate)}`}
          />
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Particulars</th>
                  <th>Opening Balance</th>
                  <th className="text-end">Debit</th>
                  <th className="text-end">Credit</th>
                  <th>Closing Balance</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.particulars}>
                      <td>{row.particulars}</td>
                      <td>{row.openingBalance}</td>
                      <td className="text-end">{row.debit > 0 ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit > 0 ? money(row.credit) : ''}</td>
                      <td>{row.closingBalance}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td>Total</td>
                    <td>{totals.openingBalance}</td>
                    <td className="text-end">{money(totals.debit)}</td>
                    <td className="text-end">{money(totals.credit)}</td>
                    <td>{totals.closingBalance}</td>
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