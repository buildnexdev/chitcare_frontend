import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DcrNewRow,
} from '../../../services/collectionReportService';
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

const PAGE_PATH = '/reports/collections/dcr-new';

export default function DcrNewPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [groups, setGroups] = useState<Array<{ group: string; rows: DcrNewRow[]; total: number }>>(
    []
  );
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

  const generate = async () => {
    setError(null);
    if (!branchId || !date) {
      setError('Branch and Report Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.dcrNew({
        branchId: Number(branchId),
        date,
      });
      setGroups(result.groups ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate DCR (New).'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="D.C.R (New)"
        description="Reports → Collections → DCR Summary New"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Daily Collection Report">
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
              <span className="text-danger">*</span> Report Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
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
        <ReportCard title={`Daily Collection Report [${formatDate(date)}]`}>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : groups.length === 0 ? (
            <div className="text-center text-muted py-3">No records found.</div>
          ) : (
            groups.map((group) => (
              <div key={group.group} className="mb-4">
                <div className="table-responsive">
                  <table className="table table-bordered table-sm align-middle mb-0">
                    <thead className="table-primary">
                      <tr>
                        <th>Ref. No.</th>
                        <th>GSLNO</th>
                        <th>Type</th>
                        <th>Sn</th>
                        <th>Group</th>
                        <th>Subscriber Name</th>
                        <th className="text-end">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row, idx) => (
                        <tr key={`${row.refNo}-${idx}`}>
                          <td>{row.refNo}</td>
                          <td>{row.gslNo}</td>
                          <td>{row.type}</td>
                          <td>{row.sn}</td>
                          <td>{row.group}</td>
                          <td>{row.subscriberName}</td>
                          <td className="text-end">{money(row.amount)}</td>
                        </tr>
                      ))}
                      <tr className="fw-semibold">
                        <td colSpan={6}>GROUP TOTALS</td>
                        <td className="text-end">{money(group.total)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
