import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type ObcCollectionRow,
  type ObcTotals,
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

type Mode = 'our-at-other' | 'other-at-our';

const config: Record<
  Mode,
  { path: string; title: string; cardTitle: string; description: string }
> = {
  'our-at-other': {
    path: '/reports/collections/obc-at-other-branch',
    title: 'O.B.C at Other Branch',
    cardTitle: 'OBC Collection of Our Branch at Other Branches',
    description: 'Reports → Collections → Our Branch Collection at Other Branch',
  },
  'other-at-our': {
    path: '/reports/collections/obc-at-our-branch',
    title: 'O.B.C at Our Branch',
    cardTitle: 'OBC Collection of Other Branches at Our Branch',
    description: 'Reports → Collections → Other Branch Collection at Our Branch',
  },
};

const emptyTotals: ObcTotals = {
  cash: 0,
  cheque: 0,
  bpAdj: 0,
  discount: 0,
  others: 0,
  totalAmt: 0,
};

export default function ObcCollectionPage({ mode }: { mode: Mode }) {
  const meta = config[mode];
  const navigate = useNavigate();
  const nav = resolveBackNavigation(meta.path);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [ourBranchId, setOurBranchId] = useState('');
  const [otherBranchId, setOtherBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<ObcCollectionRow[]>([]);
  const [totals, setTotals] = useState<ObcTotals>(emptyTotals);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await collectionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setOurBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const otherBranches = useMemo(
    () => (lookups?.branches ?? []).filter((b) => String(b.branchId) !== ourBranchId),
    [lookups, ourBranchId]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, ObcCollectionRow[]>();
    for (const row of rows) {
      const key = row.branchName || 'Branch';
      const list = map.get(key) ?? [];
      list.push(row);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [rows]);

  const generate = async () => {
    setError(null);
    if (!ourBranchId) {
      setError('Accessible branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const api =
        mode === 'our-at-other'
          ? collectionReportApi.obcOurAtOther
          : collectionReportApi.obcOtherAtOur;
      const result = await api({
        ourBranchId: Number(ourBranchId),
        otherBranchId: otherBranchId ? Number(otherBranchId) : undefined,
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? emptyTotals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate OBC report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title={meta.title}
        description={meta.description}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title={meta.cardTitle}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Accessable Branches
            </label>
            <select
              className="form-select"
              value={ourBranchId}
              onChange={(e) => {
                setOurBranchId(e.target.value);
                setOtherBranchId('');
              }}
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
              <span className="text-danger">*</span> All Branches
            </label>
            <select
              className="form-select"
              value={otherBranchId}
              onChange={(e) => setOtherBranchId(e.target.value)}
            >
              <option value="">All</option>
              {otherBranches.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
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
        <ReportCard title={meta.cardTitle}>
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : grouped.length === 0 ? (
            <div className="text-center text-muted py-3">No records found.</div>
          ) : (
            grouped.map(([branchName, branchRows]) => (
              <div key={branchName} className="mb-4">
                <div className="fw-semibold mb-2">{branchName}</div>
                <div className="table-responsive">
                  <table className="table table-bordered table-sm align-middle mb-0">
                    <thead className="table-primary">
                      <tr>
                        <th>ReceiptNo</th>
                        <th>Rect. Date</th>
                        <th>Chit Reference</th>
                        <th>Subscriber Name</th>
                        <th className="text-end">Cash</th>
                        <th className="text-end">Cheque</th>
                        <th>Cheque No</th>
                        <th className="text-end">B.P.Adj.</th>
                        <th className="text-end">Discount</th>
                        <th className="text-end">Others</th>
                        <th className="text-end">Total Amt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {branchRows.map((row, idx) => (
                        <tr key={`${row.receiptNo}-${idx}`}>
                          <td>{row.receiptNo}</td>
                          <td>{formatDate(row.rectDate)}</td>
                          <td>{row.chitReference}</td>
                          <td>{row.subscriberName}</td>
                          <td className="text-end">{money(row.cash)}</td>
                          <td className="text-end">{money(row.cheque)}</td>
                          <td>{row.chequeNo || ''}</td>
                          <td className="text-end">{money(row.bpAdj)}</td>
                          <td className="text-end">{money(row.discount)}</td>
                          <td className="text-end">{money(row.others)}</td>
                          <td className="text-end">{money(row.totalAmt)}</td>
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
              Total: Cash {money(totals.cash)} · Cheque {money(totals.cheque)} · Total Amt{' '}
              {money(totals.totalAmt)}
            </div>
          ) : null}
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}

export function ObcOurAtOtherPage() {
  return <ObcCollectionPage mode="our-at-other" />;
}

export function ObcOtherAtOurPage() {
  return <ObcCollectionPage mode="other-at-our" />;
}
