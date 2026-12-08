import { Fragment, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type BidPayableOutstandingGroup,
  type PaymentReportLookups,
} from '../../../services/paymentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/payments/bid-payable-outstanding';

export default function BidPayableOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [groups, setGroups] = useState<BidPayableOutstandingGroup[]>([]);
  const [totals, setTotals] = useState({ chitAmt: 0, payable: 0, outstanding: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await paymentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    if (!asOnDate) {
      setError('As on date is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await paymentReportApi.bidPayableOutstanding({
        branchId: Number(branchId),
        asOnDate,
      });
      setGroups(result.groups ?? []);
      setTotals(result.totals ?? { chitAmt: 0, payable: 0, outstanding: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bid payable outstanding report.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Bid Payable Outstanding"
        description="Reports → Payments → Bid Payable Outstanding"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Bid Payable Outstanding Filters">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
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
              <span className="text-danger">*</span> As On Date
            </label>
            <input
              type="date"
              className="form-control"
              value={asOnDate}
              onChange={(e) => setAsOnDate(e.target.value)}
            />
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
        <ReportCard title={`Bid Payable Outstanding (as on ${formatDate(asOnDate)})`}>
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>SNO</th>
                  <th>Subscriber Name</th>
                  <th>Chit Referenc</th>
                  <th>Acn. Date</th>
                  <th className="text-end">Chit Amt.</th>
                  <th className="text-end">Bid Amt</th>
                  <th className="text-end">Payable</th>
                  <th className="text-end">Paid</th>
                  <th className="text-end">Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : groups.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  groups.map((group) => (
                    <Fragment key={group.monthLabel}>
                      <tr className="table-secondary fw-semibold">
                        <td colSpan={9}>{group.monthLabel}</td>
                      </tr>
                      {group.rows.map((row, idx) => (
                        <tr key={`${group.monthLabel}-${idx}`}>
                          <td>{idx + 1}</td>
                          <td>{row.subscriberName}</td>
                          <td>{row.chitReference}</td>
                          <td>{formatDate(row.auctionDate)}</td>
                          <td className="text-end">{money(row.chitAmt)}</td>
                          <td className="text-end">{money(row.bidAmt)}</td>
                          <td className="text-end">{money(row.payable)}</td>
                          <td className="text-end">{money(row.paid)}</td>
                          <td className="text-end">{money(row.outstanding)}</td>
                        </tr>
                      ))}
                      <tr className="fw-semibold">
                        <td colSpan={4}>Subtotal — {group.monthLabel}</td>
                        <td className="text-end">{money(group.subtotals.chitAmt)}</td>
                        <td />
                        <td className="text-end">{money(group.subtotals.payable)}</td>
                        <td />
                        <td className="text-end">{money(group.subtotals.outstanding)}</td>
                      </tr>
                    </Fragment>
                  ))
                )}
              </tbody>
              {groups.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={4}>Grand Total</td>
                    <td className="text-end">{money(totals.chitAmt)}</td>
                    <td />
                    <td className="text-end">{money(totals.payable)}</td>
                    <td />
                    <td className="text-end">{money(totals.outstanding)}</td>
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