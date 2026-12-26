/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the collection month wise page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarRange, SlidersHorizontal, TableProperties } from 'lucide-react';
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
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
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

/*
 * This function is used to define the CollectionMonthWisePage type.
*/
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
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const groupCode = useMemo(
    () => branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode ?? '',
    [branchGroups, groupId]
  );
  const bestMonth = useMemo(() => {
    const ranked = MONTHS.map(([key, label]) => ({ label, value: totals[key] ?? 0 })).sort(
      (a, b) => b.value - a.value
    );
    return ranked[0]?.value ? ranked[0] : null;
  }, [totals]);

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

  const exportInput = (): ReportExportInput => ({
    title: `Collection Month Wise Statement${financialYear ? ` (FY ${financialYear})` : ''}`,
    fileName: `collection-month-wise-${groupCode || groupId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Group', groupCode || '—'],
      ['Financial Year', financialYear || '—'],
    ],
    columns: [
      { header: 'Ticket' },
      { header: 'Subscriber' },
      ...MONTHS.map(([, label]) => ({ header: label, align: 'right' as const })),
      { header: 'TOTAL', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.ticketNumber,
      row.subscriberName,
      ...MONTHS.map(([key]) => money(row[key])),
      money(row.total),
    ]),
    footer: [
      'Total',
      '',
      ...MONTHS.map(([key]) => money(totals[key] ?? 0)),
      money(totals.total ?? 0),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Collection Month Wise"
        description="Ticket-wise collections for a group, month by month across the financial year."
        icon={CalendarRange}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and group, then generate the statement."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Group Name
            </label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">Select group</option>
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
          title={`Collection Month Wise Statement${financialYear ? ` (FY ${financialYear})` : ''}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Group <strong>{groupCode || '—'}</strong>
            </>
          }
          icon={TableProperties}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Tickets" value={rows.length} />
              <ReportStat label="Total Collection" value={money(totals.total ?? 0)} tone="success" />
              {bestMonth ? (
                <ReportStat
                  label={`Best Month (${bestMonth.label})`}
                  value={money(bestMonth.value)}
                  tone="primary"
                />
              ) : null}
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Ticket</th>
                  <th>Subscriber</th>
                  {MONTHS.map(([key, label]) => (
                    <th key={key} className="text-end">
                      {label}
                    </th>
                  ))}
                  <th className="text-end">Total</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={16}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No collections found for this group."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.ticketNumber}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.ticketNumber}</td>
                      <td>{row.subscriberName}</td>
                      {MONTHS.map(([key]) => (
                        <td key={key} className={`text-end${row[key] ? '' : ' text-muted'}`}>
                          {money(row[key])}
                        </td>
                      ))}
                      <td className="text-end fw-semibold">{money(row.total)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={3}>Total</td>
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
      ) : (
        <ReportPlaceholder message="Select the branch and group above, then click Generate to view month wise collections." />
      )}
    </div>
  );
}
