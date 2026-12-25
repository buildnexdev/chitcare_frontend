/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the subscriber wise daily account copy page for the reports new reports.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, FileText, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import type { CompanyInfo } from '../../../services/accountReportService';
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
  ReportDetails,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader } from '../accounts/accountsReportShared';

const PAGE_PATH = '/reports/new-reports/subscriber-wise-daily-account-copy';

/*
 * This function is used to define the SubscriberWiseDailyAccountCopyPage type.
*/
export default function SubscriberWiseDailyAccountCopyPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [subscriberName, setSubscriberName] = useState('');
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      rectDate: string | null;
      recNo: string;
      amountCollection: number;
      groupName: string;
      balanceAmount: number;
    }>
  >([]);
  const [totals, setTotals] = useState({ amountCollection: 0, balanceAmount: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const selectedBranch = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const branchName = resultBranch || selectedBranch;
  const groupCount = useMemo(() => new Set(rows.map((r) => r.groupName)).size, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId || !subscriberName.trim() || !fromDate) {
      setError('Branch, subscriber name and from date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.subscriberDailyAccountCopy({
        branchId: Number(branchId),
        subscriberName: subscriberName.trim(),
        fromDate,
        toDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Subscriber Wise Daily Account Copy',
    fileName: `subscriber-daily-account-copy-${subscriberName.trim()}-${fromDate}`,
    meta: [
      ['Company', company?.companyName || '—'],
      ['Branch', branchName || '—'],
      ['Subscriber', subscriberName.trim() || '—'],
      ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Rect Date' },
      { header: 'Receipt No' },
      { header: 'Collection', align: 'right' },
      { header: 'Group' },
      { header: 'Balance', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      formatDate(row.rectDate),
      row.recNo,
      money(row.amountCollection),
      row.groupName,
      money(row.balanceAmount),
    ]),
    footer: ['Total', '', '', money(totals.amountCollection), '', money(totals.balanceAmount)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Subscriber Wise Daily Account Copy"
        description="Day-by-day receipts and running balance of a daily-collection subscriber."
        icon={CalendarDays}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, subscriber and period, then generate the account copy."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Subscriber Name
            </label>
            <input
              className="form-control"
              value={subscriberName}
              onChange={(e) => setSubscriberName(e.target.value)}
              placeholder="Enter subscriber name"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> From Date
            </label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">To Date</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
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
          title="Daily Account Copy"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {formatDate(fromDate)} to {formatDate(toDate)}
            </>
          }
          icon={FileText}
        >
          {!loading ? <CompanyReportHeader company={company} title="Subscriber Wise Daily Account Copy" /> : null}
          {!loading ? (
            <>
              <h4 className="rpt-section-title">Subscriber</h4>
              <ReportDetails
                items={[
                  ['Subscriber Name', subscriberName.trim() || '—'],
                  ['Branch', branchName || '—'],
                  ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
                ]}
              />
            </>
          ) : null}

          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Receipts" value={rows.length} />
              <ReportStat label="Groups" value={groupCount} />
              <ReportStat label="Total Collection" value={money(totals.amountCollection)} tone="success" />
              <ReportStat label="Balance" value={money(totals.balanceAmount)} tone="warning" />
            </div>
          ) : null}

          <h4 className="rpt-section-title">Receipts</h4>
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Rect Date</th>
                  <th>Receipt No</th>
                  <th className="text-end">Collection</th>
                  <th>Group</th>
                  <th className="text-end">Balance</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No receipts found for this subscriber in the selected period."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={row.sno}>
                      <td className="text-end">{row.sno}</td>
                      <td>{formatDate(row.rectDate)}</td>
                      <td className="fw-semibold">{row.recNo}</td>
                      <td className="text-end fw-semibold">{money(row.amountCollection)}</td>
                      <td>{row.groupName || '—'}</td>
                      <td className="text-end">{money(row.balanceAmount)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(totals.amountCollection)}</td>
                    <td />
                    <td className="text-end">{money(totals.balanceAmount)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and enter a subscriber name above, then click Generate to view the daily account copy." />
      )}
    </div>
  );
}
