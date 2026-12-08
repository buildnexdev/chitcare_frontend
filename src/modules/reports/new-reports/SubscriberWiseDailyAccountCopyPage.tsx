import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import type { CompanyInfo } from '../../../services/accountReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { CompanyReportHeader } from '../accounts/accountsReportShared';
import { formatDate, money, ReportActions, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/new-reports/subscriber-wise-daily-account-copy';

export default function SubscriberWiseDailyAccountCopyPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [subscriberName, setSubscriberName] = useState('');
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      rectDate: string | null;
      recNo: string;
      amountCollection: number;
      groupName: string;
      balanceAmount: number;
    }>
  >([]);
  const [totals, setTotals] = useState({ amountCollection: 0, balanceAmount: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId || !subscriberName.trim() || !fromDate) {
      setError('Branch, subscriber name and from date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.subscriberDailyAccountCopy({
        branchId: Number(branchId),
        subscriberName: subscriberName.trim(),
        fromDate,
        toDate,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Subscriber Wise Daily Account Copy"
        description="Reports → New Reports → Subscribers Wise Daily Member Account Copy"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Daily Member Account Copy">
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
              <span className="text-danger">*</span> Subscriber Name
            </label>
            <input
              className="form-control"
              value={subscriberName}
              onChange={(e) => setSubscriberName(e.target.value)}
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
        <ReportCard title="Daily Member Account Copy">
          <CompanyReportHeader
            company={company}
            title="Subscriber Wise Daily Account Copy"
            meta={`${subscriberName} | Branch: ${branchName} | ${formatDate(fromDate)} to ${formatDate(toDate)}`}
          />
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>S.No</th>
                    <th>Rect. Date</th>
                    <th>Rec. No</th>
                    <th className="text-end">Collection</th>
                    <th>Group</th>
                    <th className="text-end">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={row.sno}>
                        <td>{row.sno}</td>
                        <td>{formatDate(row.rectDate)}</td>
                        <td>{row.recNo}</td>
                        <td className="text-end">{money(row.amountCollection)}</td>
                        <td>{row.groupName}</td>
                        <td className="text-end">{money(row.balanceAmount)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center text-muted">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
                {rows.length ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={3} className="text-end">
                        Total
                      </td>
                      <td className="text-end">{money(totals.amountCollection)}</td>
                      <td />
                      <td className="text-end">{money(totals.balanceAmount)}</td>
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