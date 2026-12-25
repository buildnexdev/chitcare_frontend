/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the profit and loss page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReceiptText, SlidersHorizontal, TrendingUp } from 'lucide-react';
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
  todayIso,
} from '../enrollments/reportShared';
import {
  CompanyReportHeader,
  fileSlug,
  lookupBranchName,
  StatementSideTable,
  type StatementLine,
} from './accountsReportShared';

const PAGE_PATH = '/reports/accounts/profit-and-loss';

/*
 * This function is used to define the isResultLine type.
*/
const isResultLine = (line: StatementLine) => /^net (profit|loss)$/i.test(line.particulars.trim());

/*
 * This function is used to define the ProfitAndLossPage type.
*/
export default function ProfitAndLossPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [left, setLeft] = useState<StatementLine[]>([]);
  const [right, setRight] = useState<StatementLine[]>([]);
  const [leftTotal, setLeftTotal] = useState(0);
  const [rightTotal, setRightTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const hasData = left.length > 0 || right.length > 0;

  const { income, expenses } = useMemo(
    () => ({
      income: left.filter((l) => !isResultLine(l)).reduce((n, l) => n + Number(l.amount || 0), 0),
      expenses: right.filter((l) => !isResultLine(l)).reduce((n, l) => n + Number(l.amount || 0), 0),
    }),
    [left, right]
  );
  const net = income - expenses;

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.profitLoss({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        uptoDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setLeft(result.left ?? []);
      setRight(result.right ?? []);
      setLeftTotal(result.leftTotal ?? 0);
      setRightTotal(result.rightTotal ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate profit and loss account.'));
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => {
    const maxRows = Math.max(left.length, right.length);
    return {
      title: 'Profit & Loss Account',
      fileName: fileSlug('profit-and-loss', displayBranch, uptoDate),
      meta: [
        ['Company', company?.companyName ?? '—'],
        ['Branch', displayBranch],
        ['As on', formatDate(uptoDate)],
        [net >= 0 ? 'Net Profit' : 'Net Loss', money(Math.abs(net))],
      ],
      columns: [
        { header: 'Income' },
        { header: 'Amount', align: 'right' },
        { header: 'Expenses' },
        { header: 'Amount', align: 'right' },
      ],
      rows: Array.from({ length: maxRows }).map((_, idx) => [
        left[idx]?.particulars ?? '',
        left[idx] ? money(left[idx].amount) : '',
        right[idx]?.particulars ?? '',
        right[idx] ? money(right[idx].amount) : '',
      ]),
      footer: ['Total', money(leftTotal), 'Total', money(rightTotal)],
      orientation: 'portrait',
    };
  };

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Profit and Loss Account"
        description="Income and expenses with the resulting net profit or loss up to a selected date."
        icon={TrendingUp}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date, then generate the profit and loss account."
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
          canPrint={generated && !loading && hasData}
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
          title="Profit & Loss Account"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · Up to {formatDate(uptoDate)}
            </>
          }
          icon={ReceiptText}
        >
          <CompanyReportHeader
            company={company}
            title="Profit & Loss Account"
            meta={`Up to ${formatDate(uptoDate)}`}
          />
          {!loading && hasData ? (
            <div className="rpt-stats">
              <ReportStat label="Total Income" value={money(income)} tone="primary" />
              <ReportStat label="Total Expenses" value={money(expenses)} tone="warning" />
              <ReportStat
                label={net >= 0 ? 'Net Profit' : 'Net Loss'}
                value={money(Math.abs(net))}
                tone={net >= 0 ? 'success' : 'warning'}
              />
            </div>
          ) : null}
          <div className="row g-3">
            <div className="col-lg-6">
              <StatementSideTable
                heading="Income"
                lines={left}
                total={leftTotal}
                loading={loading}
                emptyText="No income recorded up to the selected date."
                isTotalLine={isResultLine}
              />
            </div>
            <div className="col-lg-6">
              <StatementSideTable
                heading="Expenses"
                lines={right}
                total={rightTotal}
                loading={loading}
                emptyText="No expenses recorded up to the selected date."
                isTotalLine={isResultLine}
              />
            </div>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the profit and loss account." />
      )}
    </div>
  );
}
