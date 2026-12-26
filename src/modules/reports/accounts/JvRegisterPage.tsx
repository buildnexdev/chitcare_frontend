/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the jv register page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, NotebookPen, SlidersHorizontal } from 'lucide-react';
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

const PAGE_PATH = '/reports/accounts/jv-register';

/*
 * This function is used to define the JvRow type.
*/
type JvRow = {
  date: string | null;
  voucherNo: string;
  accountNarration: string;
  debit: number;
  credit: number;
};

/*
 * This function is used to define the JvRegisterPage type.
*/
export default function JvRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<JvRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const period = `${formatDate(fromDate)} to ${formatDate(toDate)}`;
  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, row) => ({ debit: acc.debit + row.debit, credit: acc.credit + row.credit }),
        { debit: 0, credit: 0 }
      ),
    [rows]
  );
  const voucherCount = useMemo(() => new Set(rows.map((r) => r.voucherNo).filter(Boolean)).size, [rows]);
  const difference = totals.debit - totals.credit;

  const generate = async () => {
    setError(null);
    if (!fromDate) {
      setError('From Date is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.jvRegister({
        ...(branchId && branchId !== '0' ? { branchId: Number(branchId) } : {}),
        fromDate,
        toDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate JV register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Journal Register',
    fileName: fileSlug('jv-register', displayBranch, fromDate, toDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Period', period],
    ],
    columns: [
      { header: 'Date' },
      { header: 'Voucher No' },
      { header: 'Account / Narration' },
      { header: 'Debit', align: 'right' },
      { header: 'Credit', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.date),
      row.voucherNo,
      row.accountNarration,
      row.debit ? money(row.debit) : '',
      row.credit ? money(row.credit) : '',
    ]),
    footer: ['Total', '', '', money(totals.debit), money(totals.credit)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="JV Register"
        description="Journal vouchers with account, narration and debit/credit amounts for a period."
        icon={ArrowLeftRight}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the journal register."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> From Date
            </label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-lg-4 col-md-6">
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
          title="Journal Register"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {period}
            </>
          }
          icon={NotebookPen}
        >
          <CompanyReportHeader company={company} title="Journal Register" meta={period} />
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Vouchers" value={voucherCount} />
              <ReportStat label="Total Debit" value={money(totals.debit)} tone="primary" />
              <ReportStat label="Total Credit" value={money(totals.credit)} tone="warning" />
              <ReportStat
                label="Difference"
                value={money(Math.abs(difference))}
                tone={Math.abs(difference) < 0.005 ? 'success' : 'warning'}
              />
            </div>
          ) : null}
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Date</th>
                  <th>Voucher No</th>
                  <th>Account / Narration</th>
                  <th className="text-end">Debit</th>
                  <th className="text-end">Credit</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No journal vouchers found for the selected period."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.voucherNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.date)}</td>
                      <td className="fw-semibold">{row.voucherNo}</td>
                      <td style={{ whiteSpace: 'pre-wrap' }}>{row.accountNarration}</td>
                      <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(totals.debit)}</td>
                    <td className="text-end">{money(totals.credit)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the journal register." />
      )}
    </div>
  );
}
