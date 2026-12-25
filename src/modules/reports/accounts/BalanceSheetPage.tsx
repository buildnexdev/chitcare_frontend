/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the balance sheet page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, Scale, SlidersHorizontal } from 'lucide-react';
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

const PAGE_PATH = '/reports/accounts/balance-sheet';

/*
 * This function is used to define the Line type.
*/
type Line = StatementLine;

/*
 * This function is used to define the BalanceSheetPage type.
*/
export default function BalanceSheetPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [liabilities, setLiabilities] = useState<Line[]>([]);
  const [assets, setAssets] = useState<Line[]>([]);
  const [liabilityTotal, setLiabilityTotal] = useState(0);
  const [assetTotal, setAssetTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi
      .lookups()
      .then(setLookups)
      .catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const difference = liabilityTotal - assetTotal;
  const hasData = liabilities.length > 0 || assets.length > 0;

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.balanceSheet({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        uptoDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setLiabilities(result.liabilities ?? []);
      setAssets(result.assets ?? []);
      setLiabilityTotal(result.liabilityTotal ?? 0);
      setAssetTotal(result.assetTotal ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate balance sheet.'));
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => {
    const maxRows = Math.max(liabilities.length, assets.length);
    return {
      title: 'Balance Sheet',
      fileName: fileSlug('balance-sheet', displayBranch, uptoDate),
      meta: [
        ['Company', company?.companyName ?? '—'],
        ['Branch', displayBranch],
        ['As on', formatDate(uptoDate)],
      ],
      columns: [
        { header: 'Liabilities' },
        { header: 'Amount', align: 'right' },
        { header: 'Assets' },
        { header: 'Amount', align: 'right' },
      ],
      rows: Array.from({ length: maxRows }).map((_, idx) => [
        liabilities[idx]?.particulars ?? '',
        liabilities[idx] ? money(liabilities[idx].amount) : '',
        assets[idx]?.particulars ?? '',
        assets[idx] ? money(assets[idx].amount) : '',
      ]),
      footer: ['Total', money(liabilityTotal), 'Total', money(assetTotal)],
      orientation: 'portrait',
    };
  };

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Balance Sheet"
        description="Liabilities and assets of the company as on a selected date."
        icon={Scale}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date, then generate the balance sheet."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {(lookups?.branches ?? [{ branchId: 0, branchName: 'All Branches', branchCode: 'ALL' }]).map(
                (b) => (
                  <option key={b.branchId} value={b.branchId === 0 ? '' : b.branchId}>
                    {b.branchName}
                  </option>
                )
              )}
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
          title="Balance Sheet"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · As on {formatDate(uptoDate)}
            </>
          }
          icon={Landmark}
        >
          <CompanyReportHeader company={company} title="Balance Sheet" meta={`As on ${formatDate(uptoDate)}`} />
          {!loading && hasData ? (
            <div className="rpt-stats">
              <ReportStat label="Total Liabilities" value={money(liabilityTotal)} tone="warning" />
              <ReportStat label="Total Assets" value={money(assetTotal)} tone="primary" />
              <ReportStat
                label="Difference"
                value={money(Math.abs(difference))}
                tone={Math.abs(difference) < 0.005 ? 'success' : 'warning'}
              />
            </div>
          ) : null}
          <div className="row g-3">
            <div className="col-lg-6">
              <StatementSideTable
                heading="Liabilities"
                lines={liabilities}
                total={liabilityTotal}
                loading={loading}
                emptyText="No liabilities found as on the selected date."
              />
            </div>
            <div className="col-lg-6">
              <StatementSideTable
                heading="Assets"
                lines={assets}
                total={assetTotal}
                loading={loading}
                emptyText="No assets found as on the selected date."
              />
            </div>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the balance sheet." />
      )}
    </div>
  );
}
