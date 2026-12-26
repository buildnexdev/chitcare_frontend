/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the brs page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, ListChecks, SlidersHorizontal } from 'lucide-react';
import { PageHeader, StatusBadge } from '../../../components/ui';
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
  ReportDetails,
  ReportPlaceholder,
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader, fileSlug, lookupBranchName } from './accountsReportShared';

const PAGE_PATH = '/reports/accounts/brs';

const CHEQUE_TYPES = [
  'All',
  'On Hand',
  'Deposited',
  'Honored',
  'Returned',
  'Issued',
  'Cleared',
  'Dis Honored',
];

const RECONCILIATION_FIELDS: Array<[string, string]> = [
  ['Balance As Per Books', 'balanceAsPerBooks'],
  ['Deposited But Not Credited', 'depositedButNotCredited'],
  ['Issued But Not Debited', 'issuedButNotDebited'],
  ['Difference', 'difference'],
];

const CHEQUE_STATUS_FIELDS: Array<[string, string]> = [
  ['On Hand Cheques', 'onHandCheques'],
  ['Deposited (No Status)', 'depositedButNoStatus'],
  ['Honored Cheques', 'honoredCheques'],
  ['Returned Cheques', 'returnedCheques'],
  ['Issued (No Status)', 'issuedButNoStatus'],
  ['Cleared Cheques', 'clearedCheques'],
  ['Dis Honored', 'disHonoredCheques'],
];

/*
 * This function is used to define the BrsRow type.
*/
type BrsRow = {
  date: string | null;
  status: string;
  account: string;
  chequeNo: string;
  bank: string;
  deposits: number;
  withdrawals: number;
};

/*
 * This function is used to define the BrsPage type.
*/
export default function BrsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [chequeType, setChequeType] = useState('All');
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [rows, setRows] = useState<BrsRow[]>([]);
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(
    () => (branchId ? lookupBranchName(lookups, branchId) : ''),
    [lookups, branchId]
  );
  const displayBranch = resultBranch || branchName || '—';
  const asOn = formatDate(todayIso());
  const totalDeposits = useMemo(() => rows.reduce((n, r) => n + Number(r.deposits || 0), 0), [rows]);
  const totalWithdrawals = useMemo(() => rows.reduce((n, r) => n + Number(r.withdrawals || 0), 0), [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.brs({
        branchId: Number(branchId),
        ...(bankAccountId ? { bankAccountId: Number(bankAccountId) } : {}),
        dateRange,
        chequeType,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setBankAccountName(result.bankAccountName ?? '');
      setRows(result.data ?? []);
      setSummary(result.summary);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate B.R.S.'));
      setRows([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  const chequeTypes = lookups?.chequeTypes ?? CHEQUE_TYPES;
  const dateRanges = lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year'];
  const banks = lookups?.bankAccounts ?? lookups?.accounts?.filter((a) =>
    /bank/i.test(`${a.accountName} ${a.accountType}`)
  ) ?? [];

  const s = summary ?? {};
  const difference = s.difference ?? 0;

  const exportInput = (): ReportExportInput => ({
    title: 'Bank Reconciliation Statement',
    fileName: fileSlug('brs', displayBranch, bankAccountName || 'all-banks', todayIso()),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Bank Account', bankAccountName || 'All bank accounts'],
      ['Date Range', dateRange],
      ['Cheque Type', chequeType],
      ['As on', asOn],
      ...(summary
        ? [...RECONCILIATION_FIELDS, ...CHEQUE_STATUS_FIELDS].map(
            ([label, key]): [string, string] => [label, money(s[key] ?? 0)]
          )
        : []),
    ],
    columns: [
      { header: 'Date' },
      { header: 'Status' },
      { header: 'Account' },
      { header: 'Cheque No' },
      { header: 'Bank' },
      { header: 'Deposits', align: 'right' },
      { header: 'Withdrawals', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.date),
      row.status,
      row.account,
      row.chequeNo,
      row.bank,
      row.deposits ? money(row.deposits) : '',
      row.withdrawals ? money(row.withdrawals) : '',
    ]),
    footer: ['Total', '', '', '', '', money(totalDeposits), money(totalWithdrawals)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="B.R.S"
        description="Bank reconciliation of book balance against deposited, issued and cleared cheques."
        icon={Landmark}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, bank account, period and cheque type, then generate the reconciliation."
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
              {(lookups?.branches ?? [])
                .filter((b) => b.branchId !== 0)
                .map((b) => (
                  <option key={b.branchId} value={b.branchId}>
                    {b.branchName}
                  </option>
                ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Bank Account</label>
            <select
              className="form-select"
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
            >
              <option value="">All Bank Accounts</option>
              {banks.map((b) => (
                <option key={b.accountId} value={b.accountId}>
                  {b.accountName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {dateRanges.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12">
            <label className="form-label small mb-1">Cheque Type</label>
            <ReportSegment
              options={chequeTypes}
              value={chequeType}
              onChange={setChequeType}
              ariaLabel="Cheque type"
            />
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && (rows.length > 0 || summary !== null)}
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
          title="Bank Reconciliation Statement"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {bankAccountName || 'All bank accounts'} · {dateRange} ·
              As on {asOn}
            </>
          }
          icon={ListChecks}
        >
          <CompanyReportHeader
            company={company}
            title="Bank Reconciliation Statement"
            meta={`${bankAccountName ? `Bank: ${bankAccountName} · ` : ''}As on ${asOn}`}
          />
          {!loading && summary ? (
            <>
              <div className="rpt-stats">
                <ReportStat label="Balance As Per Books" value={money(s.balanceAsPerBooks ?? 0)} tone="primary" />
                <ReportStat label="Deposited Not Credited" value={money(s.depositedButNotCredited ?? 0)} />
                <ReportStat label="Issued Not Debited" value={money(s.issuedButNotDebited ?? 0)} />
                <ReportStat
                  label="Difference"
                  value={money(difference)}
                  tone={Math.abs(difference) < 0.005 ? 'success' : 'warning'}
                />
              </div>
              <ReportDetails
                items={CHEQUE_STATUS_FIELDS.map(([label, key]): [string, string] => [label, money(s[key] ?? 0)])}
              />
            </>
          ) : null}
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Account</th>
                  <th>Cheque No</th>
                  <th>Bank</th>
                  <th className="text-end">Deposits</th>
                  <th className="text-end">Withdrawals</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={8}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No cheques found for the selected bank account and cheque type."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chequeNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.date)}</td>
                      <td>{row.status ? <StatusBadge>{row.status}</StatusBadge> : null}</td>
                      <td>{row.account}</td>
                      <td className="fw-semibold">{row.chequeNo}</td>
                      <td>{row.bank}</td>
                      <td className="text-end">{row.deposits ? money(row.deposits) : ''}</td>
                      <td className="text-end">{row.withdrawals ? money(row.withdrawals) : ''}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totalDeposits)}</td>
                    <td className="text-end">{money(totalWithdrawals)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and bank options above, then click Generate to view the bank reconciliation statement." />
      )}
    </div>
  );
}
