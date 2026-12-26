/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the petty cash book page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coins, SlidersHorizontal, Wallet } from 'lucide-react';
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

const PAGE_PATH = '/reports/accounts/petty-cash-book';

/*
 * This function is used to define the PettyCashRow type.
*/
type PettyCashRow = {
  date: string | null;
  particulars: string;
  voucherType: string;
  voucherNo: string;
  debit: number;
  credit: number;
  closingBalance: string;
};

/*
 * This function is used to define the PettyCashBookPage type.
*/
export default function PettyCashBookPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [fromDate, setFromDate] = useState(`${new Date().getFullYear()}-04-01`);
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<PettyCashRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const period = `${formatDate(fromDate)} to ${formatDate(toDate)}`;
  const totalDebit = useMemo(() => rows.reduce((n, r) => n + Number(r.debit || 0), 0), [rows]);
  const totalCredit = useMemo(() => rows.reduce((n, r) => n + Number(r.credit || 0), 0), [rows]);
  const closingBalance = rows[rows.length - 1]?.closingBalance ?? '';

  const generate = async () => {
    setError(null);
    if (!fromDate || !toDate) {
      setError('From Date and To Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.pettyCashBook({
        ...(branchId && branchId !== '0' ? { branchId: Number(branchId) } : {}),
        fromDate,
        toDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate petty cash book.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Petty Cash Book',
    fileName: fileSlug('petty-cash-book', displayBranch, fromDate, toDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Period', period],
    ],
    columns: [
      { header: 'Date' },
      { header: 'Particulars' },
      { header: 'Vou. Type' },
      { header: 'Voucher No' },
      { header: 'Debit', align: 'right' },
      { header: 'Credit', align: 'right' },
      { header: 'Closing Balance', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.date),
      row.particulars,
      row.voucherType,
      row.voucherNo,
      row.debit ? money(row.debit) : '',
      row.credit ? money(row.credit) : '',
      row.closingBalance,
    ]),
    footer: ['Total', '', '', '', money(totalDebit), money(totalCredit), closingBalance],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Petty Cash Book"
        description="Day-to-day petty cash receipts and payments with running balance for a period."
        icon={Wallet}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the petty cash book."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> To Date
            </label>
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
          title="Petty Cash Book"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {period}
            </>
          }
          icon={Coins}
        >
          <CompanyReportHeader company={company} title="Petty Cash Book" meta={period} />
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Entries" value={rows.length} />
              <ReportStat label="Total Debit" value={money(totalDebit)} tone="primary" />
              <ReportStat label="Total Credit" value={money(totalCredit)} tone="warning" />
              <ReportStat label="Closing Balance" value={closingBalance || '—'} tone="success" />
            </div>
          ) : null}
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Date</th>
                  <th>Particulars</th>
                  <th>Vou. Type</th>
                  <th>Voucher No</th>
                  <th className="text-end">Debit</th>
                  <th className="text-end">Credit</th>
                  <th className="text-end">Closing Balance</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={8}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No petty cash entries found for the selected period."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.voucherNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.date)}</td>
                      <td>{row.particulars}</td>
                      <td>{row.voucherType ? <span className="rpt-pill">{row.voucherType}</span> : null}</td>
                      <td className="fw-semibold">{row.voucherNo}</td>
                      <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                      <td className="text-end fw-semibold">{row.closingBalance}</td>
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
                    <td className="text-end">{closingBalance}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the petty cash book." />
      )}
    </div>
  );
}
