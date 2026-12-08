import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type FdrReleaseRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/fdr-release-statement';

export default function FdrReleaseStatementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [rows, setRows] = useState<FdrReleaseRow[]>([]);
  const [totals, setTotals] = useState({ bidAmount: 0, bidPayable: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void auctionReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId) {
      setError('Branch and Group are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.fdrReleaseStatement({
        branchId: Number(branchId),
        groupId: Number(groupId),
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate FDR release statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="F.D.R Release Statement"
        description="Reports → Auctions → F.D.R Release Statement"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="F.D.R Release Statement">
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
              <span className="text-danger">*</span> Group
            </label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Select</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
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
        <ReportCard title="F.D.R Release Statement">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th colSpan={2} className="text-center">
                    Auction
                  </th>
                  <th rowSpan={2}>Subscriber Name</th>
                  <th rowSpan={2}>Chit No</th>
                  <th colSpan={2} className="text-center">
                    Bid
                  </th>
                  <th colSpan={3} className="text-center">
                    Cheque
                  </th>
                  <th rowSpan={2}>MF Date</th>
                </tr>
                <tr>
                  <th>Date</th>
                  <th>No</th>
                  <th className="text-end">Amount</th>
                  <th className="text-end">Payable</th>
                  <th>Number</th>
                  <th>Date</th>
                  <th>Bank</th>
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
                    <tr key={`${row.auctionNo}-${row.chitNo}-${idx}`}>
                      <td>{formatDate(row.auctionDate)}</td>
                      <td>{row.auctionNo || ''}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.chitNo}</td>
                      <td className="text-end">{money(row.bidAmount)}</td>
                      <td className="text-end">{money(row.bidPayable)}</td>
                      <td>{row.chequeNumber || ''}</td>
                      <td>{formatDate(row.chequeDate)}</td>
                      <td>{row.bank || ''}</td>
                      <td>{formatDate(row.mfDate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(totals.bidAmount)}</td>
                    <td className="text-end">{money(totals.bidPayable)}</td>
                    <td colSpan={4} />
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
