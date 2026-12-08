import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionMonthWiseRow,
  type CollectionReportLookups,
} from '../../../services/collectionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/collection-month-wise';

const MONTHS = [
  ['apr', 'APR'],
  ['may', 'MAY'],
  ['jun', 'JUN'],
  ['jul', 'JUL'],
  ['aug', 'AUG'],
  ['sep', 'SEP'],
  ['oct', 'OCT'],
  ['nov', 'NOV'],
  ['dec', 'DEC'],
  ['jan', 'JAN'],
  ['feb', 'FEB'],
  ['mar', 'MAR'],
] as const;

export default function CollectionMonthWisePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [rows, setRows] = useState<CollectionMonthWiseRow[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [financialYear, setFinancialYear] = useState('');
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
      const result = await collectionReportApi.monthWise({
        branchId: Number(branchId),
        groupId: Number(groupId),
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? {});
      setFinancialYear(result.financialYear ?? '');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate collection month wise statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Collection Month Wise"
        description="Reports → Collections → Collection Month Wise"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Collection Month Wise Statement">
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
        <ReportCard
          title={`Collection Month Wise Statement${financialYear ? ` (FY ${financialYear})` : ''}`}
        >
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Ticket</th>
                  <th>Subscriber Name</th>
                  {MONTHS.map(([_, label]) => (
                    <th key={label} className="text-end">
                      {label}
                    </th>
                  ))}
                  <th className="text-end">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={15} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.ticketNumber}-${idx}`}>
                      <td>{row.ticketNumber}</td>
                      <td>{row.subscriberName}</td>
                      {MONTHS.map(([key]) => (
                        <td key={key} className="text-end">
                          {money(row[key])}
                        </td>
                      ))}
                      <td className="text-end">{money(row.total)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={2}>Total</td>
                    {MONTHS.map(([key]) => (
                      <td key={key} className="text-end">
                        {money(totals[key] ?? 0)}
                      </td>
                    ))}
                    <td className="text-end">{money(totals.total ?? 0)}</td>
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
