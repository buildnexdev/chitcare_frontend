/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the day book page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, NotebookText, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  accountReportApi,
  type AccountReportLookups,
  type CompanyInfo,
} from '../../../services/accountReportService';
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
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader, fileSlug, lookupBranchName } from './accountsReportShared';

const PAGE_PATH = '/reports/accounts/day-book';

/*
 * This function is used to define the DayBookRow type.
*/
type DayBookRow = {
  date: string | null;
  voucherNo: string;
  particulars: string;
  type: string;
  debit: number;
  credit: number;
};

/*
 * This function is used to define the DayBookPage type.
*/
export default function DayBookPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<DayBookRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const totalDebit = useMemo(() => rows.reduce((n, r) => n + Number(r.debit || 0), 0), [rows]);
  const totalCredit = useMemo(() => rows.reduce((n, r) => n + Number(r.credit || 0), 0), [rows]);
  const voucherCount = useMemo(() => new Set(rows.map((r) => r.voucherNo).filter(Boolean)).size, [rows]);

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.dayBook({
        ...(branchId && branchId !== '0' ? { branchId: Number(branchId) } : {}),
        uptoDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate day book.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Day Book',
    fileName: fileSlug('day-book', displayBranch, uptoDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Date', formatDate(uptoDate)],
    ],
    columns: [
      { header: 'Date' },
      { header: 'Voucher No' },
      { header: 'Particulars' },
      { header: 'Type' },
      { header: 'Debit', align: 'right' },
      { header: 'Credit', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.date),
      row.voucherNo,
      row.particulars,
      row.type,
      row.debit ? money(row.debit) : '',
      row.credit ? money(row.credit) : '',
    ]),
    footer: ['Total', '', '', '', money(totalDebit), money(totalCredit)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Day Book"
        description="All vouchers posted on a selected day with their debit and credit entries."
        icon={NotebookText}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date, then generate the day book."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId === 0 ? '' : b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Upto Date</label>
            <input type="date" className="form-control" value={uptoDate} onChange={(e) => setUptoDate(e.target.value)} />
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
          title="Day Book"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {formatDate(uptoDate)}
            </>
          }
          icon={CalendarDays}
        >
          <CompanyReportHeader company={company} title="Day Book" meta={formatDate(uptoDate)} />
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Vouchers" value={voucherCount} />
              <ReportStat label="Entries" value={rows.length} />
              <ReportStat label="Total Debit" value={money(totalDebit)} tone="primary" />
              <ReportStat label="Total Credit" value={money(totalCredit)} tone="warning" />
            </div>
          ) : null}
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Date</th>
                  <th>Voucher No</th>
                  <th>Particulars</th>
                  <th>Type</th>
                  <th className="text-end">Debit</th>
                  <th className="text-end">Credit</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={7}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No vouchers found for the selected date."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.voucherNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.date)}</td>
                      <td className="fw-semibold">{row.voucherNo}</td>
                      <td style={{ whiteSpace: 'pre-wrap' }}>{row.particulars}</td>
                      <td>{row.type ? <span className="rpt-pill">{row.type}</span> : null}</td>
                      <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(totalDebit)}</td>
                    <td className="text-end">{money(totalCredit)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the day book." />
      )}
    </div>
  );
}
