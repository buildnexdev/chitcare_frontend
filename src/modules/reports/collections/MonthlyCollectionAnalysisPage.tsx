/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the monthly collection analysis page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartColumn, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type MonthlyAnalysisLine,
} from '../../../services/collectionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/monthly-collection-analysis';

/*
 * This function is used to define the lineAmount type.
*/
const lineAmount = (line: MonthlyAnalysisLine) =>
  line.amount == null ? '' : line.isPercent ? `${money(line.amount)} %` : money(line.amount);

/*
 * This function is used to define the MonthlyCollectionAnalysisPage type.
*/
export default function MonthlyCollectionAnalysisPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Month');
  const [lines, setLines] = useState<MonthlyAnalysisLine[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await collectionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.monthlyAnalysis({
        branchId: Number(branchId),
        dateRange,
      });
      setLines(result.lines ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate monthly collection analysis.'));
      setLines([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Monthly Collection Statement',
    fileName: `monthly-collection-analysis-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Particulars' },
      { header: 'Amount (Rs.)', align: 'right' },
      { header: 'Amount (Rs.)', align: 'right' },
    ],
    rows: lines.map((line) => [
      line.sno ?? '',
      line.particular,
      line.midAmount == null ? '' : money(line.midAmount),
      lineAmount(line),
    ]),
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Monthly Collection Analysis"
        description="Demand, collection and collection efficiency of the branch for the period."
        icon={TrendingUp}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the analysis."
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
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['Current Month', 'Current Year', 'All']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && lines.length > 0}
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
          title="Monthly Collection Statement"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={ChartColumn}
        >
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>S.No</th>
                  <th>Particulars</th>
                  <th className="text-end">Amount (Rs.)</th>
                  <th className="text-end">Amount (Rs.)</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={4}
                  loading={loading}
                  empty={lines.length === 0}
                  emptyText="No collection data for the selected period."
                />
                {!loading &&
                  lines.map((line, idx) => (
                    <tr
                      key={`${line.particular}-${idx}`}
                      className={line.isTotal ? 'rpt-row-total' : undefined}
                    >
                      <td>{line.sno ?? ''}</td>
                      <td>{line.particular}</td>
                      <td className="text-end">
                        {line.midAmount == null ? '' : money(line.midAmount)}
                      </td>
                      <td className="text-end">
                        {line.isPercent && line.amount != null ? (
                          <span className="rpt-pill rpt-pill--success">{lineAmount(line)}</span>
                        ) : (
                          lineAmount(line)
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the monthly collection analysis." />
      )}
    </div>
  );
}
