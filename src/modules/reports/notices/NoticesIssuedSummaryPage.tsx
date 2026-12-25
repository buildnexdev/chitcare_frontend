/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the notices issued summary page for the reports notices.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, PieChart, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { noticeReportApi, type NoticeReportLookups } from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from '../enrollments/reportExport';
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

const PAGE_PATH = '/reports/notices/notices-issued-summary';

/*
 * This function is used to define the Row type.
*/
type Row = {
  sno: number;
  chargeName: string;
  noOfIssues: number;
  noticeDate: string | null;
  amount: number;
};

/*
 * This function is used to define the NoticesIssuedSummaryPage type.
*/
export default function NoticesIssuedSummaryPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<Row[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void noticeReportApi
      .lookups()
      .then((data) => {
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      })
      .catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({ issues: acc.issues + Number(r.noOfIssues || 0), amount: acc.amount + Number(r.amount || 0) }),
        { issues: 0, amount: 0 }
      ),
    [rows]
  );
  const chargeTypes = useMemo(() => new Set(rows.map((r) => r.chargeName)).size, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await noticeReportApi.noticesIssuedSummary({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate notices issued summary.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Notices Issued Summary',
    fileName: `notices-issued-summary-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Charge Name' },
      { header: 'No. of Issues', align: 'right' },
      { header: 'Notice Date' },
      { header: 'Amount', align: 'right' },
    ],
    rows: rows.map((row) => [row.sno, row.chargeName, row.noOfIssues, formatDate(row.noticeDate), money(row.amount)]),
    footer: ['Total', '', totals.issues, '', money(totals.amount)],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Notices Issued Summary"
        description="Count and charges of notices issued, grouped by charge type and date."
        icon={PieChart}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the summary."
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
              {['All', 'Current Month', 'Current Year'].map((item) => (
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
          title="Notices Summary"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={ClipboardList}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Charge Types" value={chargeTypes} />
              <ReportStat label="Notices Issued" value={totals.issues} />
              <ReportStat label="Total Charges" value={money(totals.amount)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>S.No</th>
                  <th>Charge Name</th>
                  <th className="text-end">No. of Issues</th>
                  <th>Notice Date</th>
                  <th className="text-end">Amount</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={5}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No notices issued for the selected period."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.chargeName}-${row.noticeDate}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>
                        <span className="rpt-pill">{row.chargeName}</span>
                      </td>
                      <td className="text-end">{row.noOfIssues}</td>
                      <td>{formatDate(row.noticeDate)}</td>
                      <td className="text-end fw-semibold">{money(row.amount)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total</td>
                    <td className="text-end">{totals.issues}</td>
                    <td />
                    <td className="text-end">{money(totals.amount)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the notices issued summary." />
      )}
    </div>
  );
}
