/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank book page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Landmark, SlidersHorizontal } from 'lucide-react';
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
import { branchQuery, CompanyReportHeader, fileSlug, lookupBranchName } from './accountsReportShared';

const PAGE_PATH = '/reports/accounts/bank-book';

/*
 * This function is used to define the BankBookRow type.
*/
type BankBookRow = {
  particulars: string;
  openingBalance: string;
  debit: number;
  credit: number;
  closingBalance: string;
};

/*
 * This function is used to define the BankBookPage type.
*/
export default function BankBookPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<BankBookRow[]>([]);
  const [totals, setTotals] = useState({
    openingBalance: '',
    debit: 0,
    credit: 0,
    closingBalance: '',
  });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const period = `${formatDate(fromDate)} to ${formatDate(toDate)}`;

  const generate = async () => {
    setError(null);
    if (!fromDate) {
      setError('From Date is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.bankBook({
        ...branchQuery(branchId),
        fromDate,
        toDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
      setTotals(
        result.totals ?? {
          openingBalance: '',
          debit: 0,
          credit: 0,
          closingBalance: '',
        }
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bank book.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Bank Book',
    fileName: fileSlug('bank-book', displayBranch, fromDate, toDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Period', period],
    ],
    columns: [
      { header: 'Particulars' },
      { header: 'Opening Balance', align: 'right' },
      { header: 'Debit', align: 'right' },
      { header: 'Credit', align: 'right' },
      { header: 'Closing Balance', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.particulars,
      row.openingBalance,
      row.debit > 0 ? money(row.debit) : '',
      row.credit > 0 ? money(row.credit) : '',
      row.closingBalance,
    ]),
    footer: ['Total', totals.openingBalance, money(totals.debit), money(totals.credit), totals.closingBalance],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Bank Book"
        description="Opening balance, deposits, withdrawals and closing balance of bank accounts for a period."
        icon={Landmark}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the bank book."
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
          title="Bank Book"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {period}
            </>
          }
          icon={BookOpen}
        >
          <CompanyReportHeader company={company} title="Bank Book" meta={period} />
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Bank Accounts" value={rows.length} />
              <ReportStat label="Opening Balance" value={totals.openingBalance || '—'} />
              <ReportStat label="Total Debit" value={money(totals.debit)} tone="primary" />
              <ReportStat label="Total Credit" value={money(totals.credit)} tone="warning" />
              <ReportStat label="Closing Balance" value={totals.closingBalance || '—'} tone="success" />
            </div>
          ) : null}
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Particulars</th>
                  <th className="text-end">Opening Balance</th>
                  <th className="text-end">Debit</th>
                  <th className="text-end">Credit</th>
                  <th className="text-end">Closing Balance</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No bank transactions found for the selected period."
                />
                {!loading &&
                  rows.map((row, index) => (
                    <tr key={row.particulars}>
                      <td className="is-center">{index + 1}</td>
                      <td className="fw-semibold">{row.particulars}</td>
                      <td className="text-end">{row.openingBalance}</td>
                      <td className="text-end">{row.debit > 0 ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit > 0 ? money(row.credit) : ''}</td>
                      <td className="text-end fw-semibold">{row.closingBalance}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td>Total</td>
                    <td className="text-end">{totals.openingBalance}</td>
                    <td className="text-end">{money(totals.debit)}</td>
                    <td className="text-end">{money(totals.credit)}</td>
                    <td className="text-end">{totals.closingBalance}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the bank book." />
      )}
    </div>
  );
}
