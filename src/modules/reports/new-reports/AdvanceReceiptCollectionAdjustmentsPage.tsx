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

const PAGE_PATH = '/reports/new-reports/advance-receipt-collection-adjustments';

export default function AdvanceReceiptCollectionAdjustmentsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [subscriberName, setSubscriberName] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      receiptDate: string | null;
      receiptNo: string;
      amtCollection: number;
      amtAdjustment: number;
      balanceAmount: number;
      adjustDetails: string;
      highlight: boolean;
    }>
  >([]);
  const [totals, setTotals] = useState({ amtCollection: 0, amtAdjustment: 0, balanceAmount: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId || !subscriberName.trim()) {
      setError('Branch and subscriber name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.advanceReceiptAdjustments({
        branchId: Number(branchId),
        subscriberName: subscriberName.trim(),
        uptoDate,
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
        title="Advance Receipt Collection & Adjustment"
        description="Reports → New Reports → Advance Receipt Collection and Adjustment"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Advance Receipt Collection & Adjustment">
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
          <div className="col-md-4">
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
        <ReportCard title="Advance Receipt Collection & Adjustment">
          <CompanyReportHeader
            company={company}
            title="Advance Receipt Collection & Adjustment"
            meta={`${subscriberName} | Branch: ${branchName} | Upto ${formatDate(uptoDate)}`}
          />
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>S.No</th>
                    <th>Receipt Date</th>
                    <th>Receipt No</th>
                    <th className="text-end">Collection</th>
                    <th className="text-end">Adjustment</th>
                    <th className="text-end">Balance</th>
                    <th>Adjust Details</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={row.sno} style={row.highlight ? { background: '#d4edda' } : undefined}>
                        <td>{row.sno}</td>
                        <td>{formatDate(row.receiptDate)}</td>
                        <td>{row.receiptNo}</td>
                        <td className="text-end">{row.amtCollection ? money(row.amtCollection) : ''}</td>
                        <td className="text-end">{row.amtAdjustment ? money(row.amtAdjustment) : ''}</td>
                        <td className="text-end">{money(row.balanceAmount)}</td>
                        <td>{row.adjustDetails}</td>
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
                {rows.length ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={3} className="text-end">
                        Total
                      </td>
                      <td className="text-end">{money(totals.amtCollection)}</td>
                      <td className="text-end">{money(totals.amtAdjustment)}</td>
                      <td className="text-end">{money(totals.balanceAmount)}</td>
                      <td />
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