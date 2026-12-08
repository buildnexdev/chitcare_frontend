import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  removalReportApi,
  type RemovalMemberListRow,
  type RemovalReportLookups,
} from '../../../services/removalReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/removal-members/removal-member-list';

export default function RemovalMemberListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<RemovalReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [reportOrder, setReportOrder] = useState('Group');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<RemovalMemberListRow[]>([]);
  const [paidTotal, setPaidTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await removalReportApi.lookups();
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
      const result = await removalReportApi.memberList({
        branchId: Number(branchId),
        reportOrder,
        dateRange,
      });
      setRows(result.data ?? []);
      setPaidTotal(result.totals?.paid ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate removal member list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Removal Member List"
        description="Reports → Removal Members → Removal Members List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Removal Member List">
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
              <span className="text-danger">*</span> Report Order
            </label>
            <select
              className="form-select"
              value={reportOrder}
              onChange={(e) => setReportOrder(e.target.value)}
            >
              {(lookups?.reportOrders ?? ['Group']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              {(lookups?.dateRanges ?? ['Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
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
        <ReportCard title="Removal Member List">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Group Name</th>
                  <th>ChitNo</th>
                  <th>Enrol Date</th>
                  <th>Cancel Date</th>
                  <th>Subscriber Name</th>
                  <th>Agent Name</th>
                  <th className="text-end">Paid</th>
                  <th>Authorize</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.groupName}-${row.chitNo}-${idx}`}>
                      <td>{row.groupName}</td>
                      <td>{row.chitNo}</td>
                      <td>{formatDate(row.enrolDate)}</td>
                      <td>{formatDate(row.cancelDate)}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.agentName}</td>
                      <td className="text-end">{money(row.paid)}</td>
                      <td>{row.authorize}</td>
                      <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>{row.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(paidTotal)}</td>
                    <td colSpan={2} />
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
