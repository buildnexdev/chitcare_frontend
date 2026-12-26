/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trial balance page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scale, SlidersHorizontal, TableProperties } from 'lucide-react';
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

const PAGE_PATH = '/reports/accounts/trial-balance';

/*
 * This function is used to define the TrialBalancePage type.
*/
export default function TrialBalancePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [fromDate, setFromDate] = useState(`${new Date().getFullYear()}-04-01`);
  const [toDate, setToDate] = useState(todayIso());
  const [expandLevel, setExpandLevel] = useState('1 Level');
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<Array<{ particulars: string; debit: number; credit: number }>>([]);
  const [totals, setTotals] = useState({ debit: 0, credit: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const difference = totals.debit - totals.credit;
  const period = `${formatDate(fromDate)} to ${formatDate(toDate)}`;

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.trialBalance({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        fromDate,
        toDate,
        expandLevel,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.rows ?? []);
      setTotals(result.totals ?? { debit: 0, credit: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate trial balance.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Trial Balance',
    fileName: fileSlug('trial-balance', displayBranch, fromDate, toDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['Period', period],
      ['Expand Up To', expandLevel],
    ],
    columns: [
      { header: 'Particulars' },
      { header: 'Debit', align: 'right' },
      { header: 'Credit', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.particulars,
      row.debit ? money(row.debit) : '',
      row.credit ? money(row.credit) : '',
    ]),
    footer: ['Total', money(totals.debit), money(totals.credit)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Trial Balance"
        description="Debit and credit balances of all ledger accounts for a period."
        icon={Scale}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, period and detail level, then generate the trial balance."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId === 0 ? '' : b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">From Date</label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">To Date</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Expand Up To</label>
            <ReportSegment
              options={lookups?.expandLevels ?? ['1 Level', '2 Level', 'All']}
              value={expandLevel}
              onChange={setExpandLevel}
              ariaLabel="Expand up to"
            />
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
          title="Trial Balance"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · {period} · {expandLevel}
            </>
          }
          icon={TableProperties}
        >
          <CompanyReportHeader company={company} title="Trial Balance" meta={period} />
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Accounts" value={rows.length} />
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
                  <th>Particulars</th>
                  <th className="text-end">Debit</th>
                  <th className="text-end">Credit</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={4}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No ledger balances found for the selected period."
                />
                {!loading &&
                  rows.map((row, index) => (
                    <tr key={row.particulars}>
                      <td className="is-center">{index + 1}</td>
                      <td>{row.particulars}</td>
                      <td className="text-end">{row.debit ? money(row.debit) : ''}</td>
                      <td className="text-end">{row.credit ? money(row.credit) : ''}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td>Total</td>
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
        <ReportPlaceholder message="Select the branch, period and detail level above, then click Generate to view the trial balance." />
      )}
    </div>
  );
}
