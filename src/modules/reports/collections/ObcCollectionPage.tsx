/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the obc collection page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Landmark, SlidersHorizontal } from 'lucide-react';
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
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

/*
 * This function is used to define the Mode type.
*/
type Mode = 'our-at-other' | 'other-at-our';

const config: Record<
  Mode,
  { path: string; title: string; cardTitle: string; description: string; fileName: string }
> = {
  'our-at-other': {
    path: '/reports/collections/obc-at-other-branch',
    title: 'O.B.C at Other Branch',
    cardTitle: 'OBC Collection of Our Branch at Other Branches',
    description: "Our branch members' dues collected at other branches.",
    fileName: 'obc-our-at-other',
  },
  'other-at-our': {
    path: '/reports/collections/obc-at-our-branch',
    title: 'O.B.C at Our Branch',
    cardTitle: 'OBC Collection of Other Branches at Our Branch',
    description: "Other branches' member dues collected at our branch.",
    fileName: 'obc-other-at-our',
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

/*
 * This function is used to define the sumRows type.
*/
const sumRows = (rows: ObcCollectionRow[], key: keyof ObcTotals) =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);

/*
 * This function is used to define the ObcCollectionPage type.
*/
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
  const ourBranchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === ourBranchId)?.branchName ?? '',
    [lookups, ourBranchId]
  );
  const otherBranchName = useMemo(
    () => otherBranches.find((b) => String(b.branchId) === otherBranchId)?.branchName ?? 'All',
    [otherBranches, otherBranchId]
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

  const exportInput = (): ReportExportInput => ({
    title: meta.cardTitle,
    fileName: `${meta.fileName}-${ourBranchName || ourBranchId}`,
    meta: [
      ['Our Branch', ourBranchName || '—'],
      ['Other Branch', otherBranchName],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Branch' },
      { header: 'Receipt No' },
      { header: 'Rect Date' },
      { header: 'Chit Reference' },
      { header: 'Subscriber' },
      { header: 'Cash', align: 'right' },
      { header: 'Cheque', align: 'right' },
      { header: 'Cheque No' },
      { header: 'B.P. Adj', align: 'right' },
      { header: 'Discount', align: 'right' },
      { header: 'Others', align: 'right' },
      { header: 'Total Amt', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.branchName,
      row.receiptNo,
      formatDate(row.rectDate),
      row.chitReference,
      row.subscriberName,
      money(row.cash),
      money(row.cheque),
      row.chequeNo || '',
      money(row.bpAdj),
      money(row.discount),
      money(row.others),
      money(row.totalAmt),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      money(totals.cash),
      money(totals.cheque),
      '',
      money(totals.bpAdj),
      money(totals.discount),
      money(totals.others),
      money(totals.totalAmt),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title={meta.title}
        description={meta.description}
        icon={Building2}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose your branch, the other branch and period, then generate the report."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Our Branch
            </label>
            <select
              className="form-select"
              value={ourBranchId}
              onChange={(e) => {
                setOurBranchId(e.target.value);
                setOtherBranchId('');
              }}
            >
              <option value="">Select branch</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Other Branch</label>
            <select
              className="form-select"
              value={otherBranchId}
              onChange={(e) => setOtherBranchId(e.target.value)}
            >
              <option value="">All branches</option>
              {otherBranches.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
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
          canPrint={generated && !loading && rows.length > 0}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard
          title={meta.cardTitle}
          subtitle={
            <>
              Our branch <strong>{ourBranchName || '—'}</strong> · Other branch{' '}
              <strong>{otherBranchName}</strong> · {dateRange}
            </>
          }
          icon={Landmark}
        >
          {loading || grouped.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={2}
                    loading={loading}
                    empty
                    emptyText="No inter-branch collections found for the selected filters."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Receipts" value={rows.length} />
                <ReportStat label="Cash" value={money(totals.cash)} tone="success" />
                <ReportStat label="Cheque" value={money(totals.cheque)} tone="primary" />
                <ReportStat label="B.P. Adj" value={money(totals.bpAdj)} />
                <ReportStat label="Total Amount" value={money(totals.totalAmt)} tone="warning" />
              </div>

              {grouped.map(([branchName, branchRows]) => (
                <div key={branchName} className="rpt-group-block">
                  <h4 className="rpt-section-title">
                    {branchName}
                    <span className="rpt-pill rpt-pill--success">{branchRows.length} receipts</span>
                  </h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Receipt No</th>
                          <th>Rect Date</th>
                          <th>Chit Reference</th>
                          <th>Subscriber</th>
                          <th className="text-end">Cash</th>
                          <th className="text-end">Cheque</th>
                          <th>Cheque No</th>
                          <th className="text-end">B.P. Adj</th>
                          <th className="text-end">Discount</th>
                          <th className="text-end">Others</th>
                          <th className="text-end">Total Amt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {branchRows.map((row, idx) => (
                          <tr key={`${row.receiptNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td className="fw-semibold">{row.receiptNo}</td>
                            <td>{formatDate(row.rectDate)}</td>
                            <td>{row.chitReference}</td>
                            <td>{row.subscriberName}</td>
                            <td className="text-end">{money(row.cash)}</td>
                            <td className="text-end">{money(row.cheque)}</td>
                            <td>{row.chequeNo || '—'}</td>
                            <td className="text-end">{money(row.bpAdj)}</td>
                            <td className="text-end">{money(row.discount)}</td>
                            <td className="text-end">{money(row.others)}</td>
                            <td className="text-end fw-semibold">{money(row.totalAmt)}</td>
                          </tr>
                        ))}
                        <tr className="rpt-row-total">
                          <td colSpan={5}>Branch Total</td>
                          <td className="text-end">{money(sumRows(branchRows, 'cash'))}</td>
                          <td className="text-end">{money(sumRows(branchRows, 'cheque'))}</td>
                          <td />
                          <td className="text-end">{money(sumRows(branchRows, 'bpAdj'))}</td>
                          <td className="text-end">{money(sumRows(branchRows, 'discount'))}</td>
                          <td className="text-end">{money(sumRows(branchRows, 'others'))}</td>
                          <td className="text-end">{money(sumRows(branchRows, 'totalAmt'))}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </>
          )}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branches and period above, then click Generate to view inter-branch collections." />
      )}
    </div>
  );
}

/*
 * This function is used to define the ObcOurAtOtherPage type.
*/
export function ObcOurAtOtherPage() {
  return <ObcCollectionPage mode="our-at-other" />;
}

/*
 * This function is used to define the ObcOtherAtOurPage type.
*/
export function ObcOtherAtOurPage() {
  return <ObcCollectionPage mode="other-at-our" />;
}
