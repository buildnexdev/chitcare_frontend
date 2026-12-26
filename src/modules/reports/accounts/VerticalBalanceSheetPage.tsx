/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the vertical balance sheet page for the reports accounts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, Rows3, SlidersHorizontal } from 'lucide-react';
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

const PAGE_PATH = '/reports/accounts/vertical-balance-sheet';

/*
 * This function is used to define the Section type.
*/
type Section = {
  title: string;
  lines: Array<{ name: string; amount: number }>;
  total: number;
};

const STAT_TONES = ['primary', 'success', 'warning', 'default'] as const;

/*
 * This function is used to define the VerticalBalanceSheetPage type.
*/
export default function VerticalBalanceSheetPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AccountReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void accountReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => lookupBranchName(lookups, branchId), [lookups, branchId]);
  const displayBranch = resultBranch || branchName || 'All branches';
  const accountCount = useMemo(() => sections.reduce((n, s) => n + s.lines.length, 0), [sections]);

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await accountReportApi.verticalBalanceSheet({
        branchId: branchId && branchId !== '0' ? Number(branchId) : undefined,
        uptoDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setSections(result.sections ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate vertical balance sheet.'));
      setSections([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Vertical Balance Sheet',
    fileName: fileSlug('vertical-balance-sheet', displayBranch, uptoDate),
    meta: [
      ['Company', company?.companyName ?? '—'],
      ['Branch', displayBranch],
      ['As on', formatDate(uptoDate)],
    ],
    columns: [{ header: 'Section' }, { header: 'Particulars' }, { header: 'Amount', align: 'right' }],
    rows: sections.flatMap((section) => [
      ...section.lines.map((line) => [section.title, line.name, money(line.amount)]),
      [section.title, 'Total', money(section.total)],
    ]),
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Vertical Balance Sheet"
        description="Section-wise account balances in vertical statement form as on a selected date."
        icon={Rows3}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date, then generate the vertical balance sheet."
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
          canPrint={generated && !loading && sections.length > 0}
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
          title="Vertical Balance Sheet"
          subtitle={
            <>
              Branch <strong>{displayBranch}</strong> · As on {formatDate(uptoDate)}
            </>
          }
          icon={Landmark}
        >
          <CompanyReportHeader
            company={company}
            title="Vertical Balance Sheet"
            meta={`As on ${formatDate(uptoDate)}`}
          />
          {loading || sections.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={2}
                    loading={loading}
                    empty={sections.length === 0}
                    emptyText="No balances found as on the selected date."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Sections" value={sections.length} />
                <ReportStat label="Accounts" value={accountCount} />
                {sections.slice(0, 3).map((section, idx) => (
                  <ReportStat
                    key={section.title}
                    label={section.title}
                    value={money(section.total)}
                    tone={STAT_TONES[idx % STAT_TONES.length]}
                  />
                ))}
              </div>
              {sections.map((section) => (
                <div key={section.title} className="rpt-group-block">
                  <h4 className="rpt-section-title">
                    {section.title}
                    <span className="rpt-pill">{section.lines.length} accounts</span>
                  </h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Particulars</th>
                          <th className="text-end">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {section.lines.map((line, idx) => (
                          <tr key={`${section.title}-${line.name}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td className="fst-italic">{line.name}</td>
                            <td className="text-end">{money(line.amount)}</td>
                          </tr>
                        ))}
                        <tr className="rpt-row-total">
                          <td>Total {section.title}</td>
                          <td className="text-end">{money(section.total)}</td>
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
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the vertical balance sheet." />
      )}
    </div>
  );
}
