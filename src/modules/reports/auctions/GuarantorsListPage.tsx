import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type GuarantorListRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/guarantors-list';

export default function GuarantorsListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [header, setHeader] = useState<{ town: string; group: string; date: string } | null>(
    null
  );
  const [rows, setRows] = useState<GuarantorListRow[]>([]);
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
      setError('Branch and Group Name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.guarantorsList({
        branchId: Number(branchId),
        groupId: Number(groupId),
      });
      setHeader(result.header);
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate guarantors list.'));
      setRows([]);
      setHeader(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Guarantors List"
        description="Reports → Auctions → Guarantors LIST"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Group Wise Guarantors List">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-4">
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
              <span className="text-danger">*</span> Group Name
            </label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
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
        <ReportCard title="Group Wise Guarantors List">
          {header ? (
            <div className="small mb-2">
              <strong>TOWN:</strong> {header.town || '—'} · <strong>GROUP:</strong>{' '}
              {header.group || '—'} · <strong>DATE:</strong> {formatDate(header.date)}
            </div>
          ) : null}
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Ticket No</th>
                  <th>Subscriber Name</th>
                  <th>Guarantor</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.ticketNo}>
                      <td>{row.ticketNo}</td>
                      <td>{row.subscriberName}</td>
                      <td style={{ whiteSpace: 'pre-line' }}>{row.guarantorText || '—'}</td>
                      <td style={{ whiteSpace: 'pre-line' }}>{row.addressText || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
