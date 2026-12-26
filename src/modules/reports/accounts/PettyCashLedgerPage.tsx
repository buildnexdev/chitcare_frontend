/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the petty cash ledger page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NotebookTabs, SlidersHorizontal, Wallet } from 'lucide-react';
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
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader, fileSlug, lookupBranchName } from './accountsReportShared';

const PAGE_PATH = '/reports/accounts/petty-cash-ledger';

/*
 * This function is used to define the LedgerLine type.
*/
type LedgerLine = {
  date: string | null;
  particulars: string;
  voucherNo: string;
  debit: number;
  credit: number;
  closingBalance: string;
};

/*
 * This function is used to define the LedgerGroup type.
*/
type LedgerGroup = { accountName: string; lines: LedgerLine[] };

/*
 * This function is used to define the sumBy type.
*/
const sumBy = (lines: LedgerLine[], key: 'debit' | 'credit') =>
  lines.reduce((n, l) => n + Number(l[key] || 0), 0);

/*
 * This function is used to define the PettyCashLedgerPage type.
*/
export default function PettyCashLedgerPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('0');
  const [mode, setMode] = useState('All Accounts');
  const [accountId, setAccountId] = useState('');
  const [fromDate, setFromDate] = useState(`${new Date().getFullYear()}-04-01`);
  const [toDate, setToDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [groups, setGroups] = useState<LedgerGroup[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const period = `${formatDate(fromDate)} to ${formatDate(toDate)}`;
  const allLines = useMemo(() => groups.flatMap((g) => g.lines), [groups]);
  const totalDebit = useMemo(() => sumBy(allLines, 'debit'), [allLines]);
  const totalCredit = useMemo(() => sumBy(allLines, 'credit'), [allLines]);

  const generate = async () => {
    setError(null);
    if (!fromDate || !toDate) {
      setError('From Date and To Date are required.');
      return;
    }
    if (mode === 'Single Account' && !accountId) {
      setError('Select an account.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.pettyCashLedger({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        fromDate,
        toDate,
        accountId: mode === 'Single Account' && accountId ? Number(accountId) : undefined,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setGroups(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate petty cash ledger.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Petty Cash Ledger',
    fileName: fileSlug('petty-cash-ledger', displayBranch, fromDate, toDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Period', period],
      ['Type', mode],
    ],
    columns: [
      { header: 'Account' },
      { header: 'Date' },
      { header: 'Particulars' },
      { header: 'Voucher No' },
      { header: 'Debit', align: 'right' },
      { header: 'Credit', align: 'right' },
      { header: 'Closing Balance', align: 'right' },
    ],
    rows: groups.flatMap((group) => [
      ...group.lines.map((row) => [
        group.accountName,
        formatDate(row.date),
        row.particulars,
        row.voucherNo,
        row.debit ? money(row.debit) : '',
        row.credit ? money(row.credit) : '',
        row.closingBalance,
      ]),
      [
        `${group.accountName} Total`,
        '',
        '',
        '',
        money(sumBy(group.lines, 'debit')),
        money(sumBy(group.lines, 'credit')),
        group.lines[group.lines.length - 1]?.closingBalance ?? '',
      ],
    ]),
    footer: ['Grand Total', '', '', '', money(totalDebit), money(totalCredit), ''],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Petty Cash Ledger"
        description="Account-wise petty cash entries with running closing balances for a period."
        icon={Wallet}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, accounts and period, then generate the ledger."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-8 col-md-6">
            <label className="form-label small mb-1">Type</label>
            <ReportSegment
              options={lookups?.accountSelectModes ?? ['All Accounts', 'Selected Accounts', 'Single Account']}
              value={mode}
              onChange={setMode}
              ariaLabel="Account selection type"
            />
          </div>
          {mode === 'Single Account' ? (
            <div className="col-lg-4 col-md-6">
              <label className="form-label small mb-1">
                <span className="text-danger">*</span> Account
              </label>
              <select className="form-select" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                <option value="">Select account</option>
                {(lookups?.accounts ?? []).map((a) => (
                  <option key={a.accountId} value={a.accountId}>
                    {a.accountName}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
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
          canPrint={generated && !loading && groups.length > 0}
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
          title="Petty Cash Ledger"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {period} · {mode}
            </>
          }
          icon={NotebookTabs}
        >
          <CompanyReportHeader company={company} title="Petty Cash Ledger" meta={period} />
          {loading || groups.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={2}
                    loading={loading}
                    empty={groups.length === 0}
                    emptyText="No petty cash entries found for the selected period."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Accounts" value={groups.length} />
                <ReportStat label="Entries" value={allLines.length} />
                <ReportStat label="Total Debit" value={money(totalDebit)} tone="primary" />
                <ReportStat label="Total Credit" value={money(totalCredit)} tone="warning" />
              </div>
              {groups.map((group) => (
                <div key={group.accountName} className="rpt-group-block">
                  <h4 className="rpt-section-title">
                    {group.accountName}
                    <span className="rpt-pill">{group.lines.length} entries</span>
                  </h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Date</th>
                          <th>Particulars</th>
                          <th>Voucher No</th>
                          <th className="text-end">Debit</th>
                          <th className="text-end">Credit</th>
                          <th className="text-end">Closing Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.lines.map((row, idx) => (
                          <tr key={`${group.accountName}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td>{formatDate(row.date)}</td>
                            <td>{row.particulars}</td>
                            <td>{row.voucherNo}</td>
                            <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                            <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                            <td className="text-end fw-semibold">{row.closingBalance}</td>
                          </tr>
                        ))}
                        <tr className="rpt-row-total">
                          <td colSpan={4}>Account Total</td>
                          <td className="text-end">{money(sumBy(group.lines, 'debit'))}</td>
                          <td className="text-end">{money(sumBy(group.lines, 'credit'))}</td>
                          <td className="text-end">{group.lines[group.lines.length - 1]?.closingBalance ?? ''}</td>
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
        <ReportPlaceholder message="Select the branch, accounts and period above, then click Generate to view the petty cash ledger." />
      )}
    </div>
  );
}
