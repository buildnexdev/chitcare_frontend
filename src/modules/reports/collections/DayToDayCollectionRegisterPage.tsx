/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the day to day collection register page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, SlidersHorizontal, TableProperties } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DayToDayForm2Row,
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

const PAGE_PATH = '/reports/collections/day-to-day-register';

const emptyTotals: DayToDayForm2Row = {
  rectDate: null,
  chitCollection: 0,
  penalty: 0,
  postage: 0,
  bankCharges: 0,
  chitRegnReceipt: 0,
  total: 0,
  dailyChitSuspense: 0,
  monthlyChitSuspense: 0,
  dividend: 0,
};

const amountKeys = [
  ['chitCollection', 'Chit Collection'],
  ['penalty', 'Penalty'],
  ['postage', 'Postage'],
  ['bankCharges', 'Bank Charges'],
  ['chitRegnReceipt', 'Chit Regn Receipt'],
  ['total', 'Total'],
  ['dailyChitSuspense', 'Daily Chit Suspense'],
  ['monthlyChitSuspense', 'Monthly Chit Suspense'],
  ['dividend', 'Dividend'],
] as const;

/*
 * This function is used to define the DayToDayCollectionRegisterPage type.
*/
export default function DayToDayCollectionRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<DayToDayForm2Row[]>([]);
  const [totals, setTotals] = useState<DayToDayForm2Row>(emptyTotals);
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
      const result = await collectionReportApi.dayToDayForm2({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? emptyTotals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate day to day collection register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Day To Day Collection Register (Form II)',
    fileName: `day-to-day-register-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Rect Date' },
      ...amountKeys.map(([, label]) => ({ header: label, align: 'right' as const })),
    ],
    rows: rows.map((row) => [
      formatDate(row.rectDate),
      ...amountKeys.map(([key]) => money(row[key])),
    ]),
    footer: ['Total', ...amountKeys.map(([key]) => money(totals[key]))],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Day To Day Register"
        description="Date-wise summary of chit collections, charges and suspense (Form II)."
        icon={BookOpen}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date range, then generate the register."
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
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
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
          title="Day To Day Collection Register (Form II)"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={TableProperties}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Days" value={rows.length} />
              <ReportStat
                label="Chit Collection"
                value={money(totals.chitCollection)}
                tone="success"
              />
              <ReportStat label="Penalty" value={money(totals.penalty)} />
              <ReportStat label="Dividend" value={money(totals.dividend)} tone="primary" />
              <ReportStat label="Total" value={money(totals.total)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Rect Date</th>
                  {amountKeys.map(([key, label]) => (
                    <th key={key} className="text-end">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No collections found for the selected range."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={row.rectDate ?? idx}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{formatDate(row.rectDate)}</td>
                      {amountKeys.map(([key]) => (
                        <td key={key} className={`text-end${key === 'total' ? ' fw-semibold' : ''}`}>
                          {money(row[key])}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td>Total</td>
                    {amountKeys.map(([key]) => (
                      <td key={key} className="text-end">
                        {money(totals[key])}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date range above, then click Generate to view the day to day register." />
      )}
    </div>
  );
}
