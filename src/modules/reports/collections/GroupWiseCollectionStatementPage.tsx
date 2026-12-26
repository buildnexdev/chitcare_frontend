/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise collection statement page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, SlidersHorizontal, UsersRound } from 'lucide-react';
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

const PAGE_PATH = '/reports/collections/group-wise-collection-statement';

/*
 * This function is used to define the sum type.
*/
const sum = (rows: GroupWiseCollectionRow[], key: 'subAmt' | 'others' | 'rectAmt') =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);

/*
 * This function is used to define the GroupWiseCollectionStatementPage type.
*/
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
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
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
      setTotals(result.totals ?? { subAmt: 0, others: 0, rectAmt: 0 });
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

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Collection Statement',
    fileName: `group-wise-collection-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
      ['Group Type', groupType],
    ],
    columns: [
      { header: 'Group' },
      { header: 'Rect Date' },
      { header: 'Rect No' },
      { header: 'Mode' },
      { header: 'Subscriber' },
      { header: 'Sub Amt', align: 'right' },
      { header: 'Others', align: 'right' },
      { header: 'Rect Amt', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.groupCode,
      formatDate(row.rectDate),
      row.rectNo,
      row.mode,
      row.subscriberName,
      money(row.subAmt),
      money(row.others),
      money(row.rectAmt),
    ]),
    footer: ['Total', '', '', '', '', money(totals.subAmt), money(totals.others), money(totals.rectAmt)],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Group Wise Collection Statement"
        description="Receipt-level collection details grouped by chit group."
        icon={UsersRound}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, period and group, then generate the statement."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select branch</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Group Type</label>
            <select
              className="form-select"
              value={groupType}
              onChange={(e) => {
                setGroupType(e.target.value);
                setGroupId('');
              }}
            >
              {(lookups?.groupTypes ?? ['All']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Group</label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">All groups</option>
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
          title="Group Wise Collection Statement"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange} · {groupType} groups
            </>
          }
          icon={ClipboardList}
        >
          {loading || grouped.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={2}
                    loading={loading}
                    empty
                    emptyText="No collections found for the selected filters."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Groups" value={grouped.length} />
                <ReportStat label="Receipts" value={rows.length} />
                <ReportStat label="Subscription" value={money(totals.subAmt)} tone="primary" />
                <ReportStat label="Others" value={money(totals.others)} />
                <ReportStat label="Receipt Total" value={money(totals.rectAmt)} tone="success" />
              </div>

              {grouped.map(([groupCode, groupRows]) => (
                <div key={groupCode} className="rpt-group-block">
                  <h4 className="rpt-section-title">
                    {groupCode}
                    <span className="rpt-pill rpt-pill--success">{groupRows.length} receipts</span>
                  </h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Rect Date</th>
                          <th>Rect No</th>
                          <th>Mode</th>
                          <th>Subscriber</th>
                          <th className="text-end">Sub Amt</th>
                          <th className="text-end">Others</th>
                          <th className="text-end">Rect Amt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupRows.map((row, idx) => (
                          <tr key={`${row.rectNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td>{formatDate(row.rectDate)}</td>
                            <td className="fw-semibold">{row.rectNo}</td>
                            <td>{row.mode}</td>
                            <td>{row.subscriberName}</td>
                            <td className="text-end">{money(row.subAmt)}</td>
                            <td className="text-end">{money(row.others)}</td>
                            <td className="text-end fw-semibold">{money(row.rectAmt)}</td>
                          </tr>
                        ))}
                        <tr className="rpt-row-total">
                          <td colSpan={5}>Group Total</td>
                          <td className="text-end">{money(sum(groupRows, 'subAmt'))}</td>
                          <td className="text-end">{money(sum(groupRows, 'others'))}</td>
                          <td className="text-end">{money(sum(groupRows, 'rectAmt'))}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              <div className="rpt-table-wrap mt-3">
                <table className="table rpt-table">
                  <tbody>
                    <tr className="rpt-row-total">
                      <td>Grand Total</td>
                      <td className="text-end">Sub Amt {money(totals.subAmt)}</td>
                      <td className="text-end">Others {money(totals.others)}</td>
                      <td className="text-end">Rect Amt {money(totals.rectAmt)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the group wise collection statement." />
      )}
    </div>
  );
}
