import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type GroupWiseCollectionRow,
} from '../../../services/collectionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/group-wise-collection-statement';

export default function GroupWiseCollectionStatementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [groupType, setGroupType] = useState('All');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<GroupWiseCollectionRow[]>([]);
  const [totals, setTotals] = useState({ subAmt: 0, others: 0, rectAmt: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await collectionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void collectionReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () =>
      (lookups?.groups ?? []).filter((g) => {
        if (String(g.branchId) !== branchId) return false;
        if (groupType !== 'All' && g.chitType !== groupType) return false;
        return true;
      }),
    [lookups, branchId, groupType]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.groupWise({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        groupType,
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate group wise collection statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<string, GroupWiseCollectionRow[]>();
    for (const row of rows) {
      const key = row.groupCode || 'UNKNOWN';
      const list = map.get(key) ?? [];
      list.push(row);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [rows]);

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Group Wise Collection Statement"
        description="Reports → Collections → Group Wise Collection Statement"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Groupwise Collection Statement Detailed">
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
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Group Type</label>
            <select className="form-select" value={groupType} onChange={(e) => setGroupType(e.target.value)}>
              {(lookups?.groupTypes ?? ['All']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Group</label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">All Groups</option>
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
        <ReportCard title="Groupwise Collection Statement Detailed">
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : grouped.length === 0 ? (
            <div className="text-center text-muted py-3">No records found.</div>
          ) : (
            grouped.map(([groupCode, groupRows]) => (
              <div key={groupCode} className="mb-4">
                <div className="fw-semibold mb-2">{groupCode}</div>
                <div className="table-responsive">
                  <table className="table table-bordered table-sm align-middle mb-0">
                    <thead className="table-primary">
                      <tr>
                        <th>Rect.Date</th>
                        <th>Rect. No.</th>
                        <th>Mode</th>
                        <th>Subscriber Name</th>
                        <th className="text-end">Sub.Amt.</th>
                        <th className="text-end">Others</th>
                        <th className="text-end">Rect.Amt.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupRows.map((row, idx) => (
                        <tr key={`${row.rectNo}-${idx}`}>
                          <td>{formatDate(row.rectDate)}</td>
                          <td>{row.rectNo}</td>
                          <td>{row.mode}</td>
                          <td>{row.subscriberName}</td>
                          <td className="text-end">{money(row.subAmt)}</td>
                          <td className="text-end">{money(row.others)}</td>
                          <td className="text-end">{money(row.rectAmt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
          {rows.length > 0 ? (
            <div className="small fw-semibold text-end">
              Total Sub.Amt: {money(totals.subAmt)} · Others: {money(totals.others)} · Rect.Amt:{' '}
              {money(totals.rectAmt)}
            </div>
          ) : null}
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
