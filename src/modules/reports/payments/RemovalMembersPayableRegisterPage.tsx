import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type PaymentReportLookups,
  type RemovalMembersPayableRow,
} from '../../../services/paymentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/payments/removal-members-payable-register';

export default function RemovalMembersPayableRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [rows, setRows] = useState<RemovalMembersPayableRow[]>([]);
  const [totals, setTotals] = useState({
    subscriptionAmount: 0,
    charges: 0,
    boc: 0,
    fortified: 0,
    netPayable: 0,
    paid: 0,
    outstanding: 0,
  });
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
    setLoading(true);
    setGenerated(true);
    try {
      const result = await paymentReportApi.removalMembersPayable({
        branchId: Number(branchId),
      });
      setRows(result.data ?? []);
      setTotals(
        result.totals ?? {
          subscriptionAmount: 0,
          charges: 0,
          boc: 0,
          fortified: 0,
          netPayable: 0,
          paid: 0,
          outstanding: 0,
        }
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate removal members payable register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Removal Members Payable Register"
        description="Reports → Payments → Removal Members Payable Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Removal Members Payable Filters">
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
        </div>
        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard title="Removal Members Payable Register">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Subscriber Name</th>
                  <th>Chit Reference</th>
                  <th>Removal Date</th>
                  <th className="text-end">Subscription</th>
                  <th className="text-end">Charges</th>
                  <th className="text-end">BOC</th>
                  <th className="text-end">Fortified</th>
                  <th className="text-end">Net Payable</th>
                  <th className="text-end">Paid</th>
                  <th className="text-end">Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.chitReference}-${idx}`}>
                      <td>{row.subscriberName}</td>
                      <td>{row.chitReference}</td>
                      <td>{formatDate(row.removalDate)}</td>
                      <td className="text-end">{money(row.subscriptionAmount)}</td>
                      <td className="text-end">{money(row.charges)}</td>
                      <td className="text-end">{money(row.boc)}</td>
                      <td className="text-end">{money(row.fortified)}</td>
                      <td className="text-end">{money(row.netPayable)}</td>
                      <td className="text-end">{money(row.paid)}</td>
                      <td className="text-end">{money(row.outstanding)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(totals.subscriptionAmount)}</td>
                    <td className="text-end">{money(totals.charges)}</td>
                    <td className="text-end">{money(totals.boc)}</td>
                    <td className="text-end">{money(totals.fortified)}</td>
                    <td className="text-end">{money(totals.netPayable)}</td>
                    <td className="text-end">{money(totals.paid)}</td>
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