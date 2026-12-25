/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the collection agent summary page for the reports new reports.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HandCoins, SlidersHorizontal, UsersRound } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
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

const PAGE_PATH = '/reports/new-reports/collection-agent-summary';

/*
 * This function is used to define the SummaryRow type.
*/
type SummaryRow = { sno: number; agentName: string; daily: number; monthly: number; total: number };

/*
 * This function is used to define the SummaryTotals type.
*/
type SummaryTotals = { daily: number; monthly: number; total: number };

/*
 * This function is used to define the CollectionAgentSummaryPage type.
*/
export default function CollectionAgentSummaryPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [collectionAgentName, setCollectionAgentName] = useState('');
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [resultBranch, setResultBranch] = useState('');
  const [cashRows, setCashRows] = useState<SummaryRow[]>([]);
  const [chequeRows, setChequeRows] = useState<SummaryRow[]>([]);
  const [cashTotals, setCashTotals] = useState<SummaryTotals>({ daily: 0, monthly: 0, total: 0 });
  const [chequeTotals, setChequeTotals] = useState<SummaryTotals>({ daily: 0, monthly: 0, total: 0 });
  const [grandTotal, setGrandTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const selectedBranch = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const branchName = resultBranch || selectedBranch;
  const hasRows = cashRows.length > 0 || chequeRows.length > 0;
  const agentCount = useMemo(
    () => new Set([...cashRows, ...chequeRows].map((row) => row.agentName)).size,
    [cashRows, chequeRows]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !fromDate) {
      setError('Branch and from date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.collectionAgentSummary({
        branchId: Number(branchId),
        ...(collectionAgentName.trim() ? { collectionAgentName: collectionAgentName.trim() } : {}),
        fromDate,
        toDate,
      });
      setResultBranch(result.branchName);
      setCashRows(result.cashRows ?? []);
      setChequeRows(result.chequeRows ?? []);
      setCashTotals(result.cashTotals);
      setChequeTotals(result.chequeTotals);
      setGrandTotal(result.grandTotal);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setCashRows([]);
      setChequeRows([]);
    } finally {
      setLoading(false);
    }
  };

  const sectionRows = (label: string, rows: SummaryRow[], totals: SummaryTotals) =>
    rows.length > 0
      ? [
          ...rows.map((row) => [label, row.sno, row.agentName, money(row.daily), money(row.monthly), money(row.total)]),
          [`${label} Total`, '', '', money(totals.daily), money(totals.monthly), money(totals.total)],
        ]
      : [];

  const exportInput = (): ReportExportInput => ({
    title: 'Collection Agent Summary',
    fileName: `collection-agent-summary-${branchName || branchId}-${fromDate}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', collectionAgentName.trim() || 'All agents'],
      ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
    ],
    columns: [
      { header: 'Mode' },
      { header: 'S.No', align: 'right' },
      { header: 'Collection Agent' },
      { header: 'Daily', align: 'right' },
      { header: 'Monthly', align: 'right' },
      { header: 'Total', align: 'right' },
    ],
    rows: [
      ...sectionRows('Cash', cashRows, cashTotals),
      ...sectionRows('Cheque', chequeRows, chequeTotals),
    ],
    footer: ['Grand Total', '', '', '', '', money(grandTotal)],
    orientation: 'portrait',
  });

  const renderSection = (title: string, rows: SummaryRow[], totals: SummaryTotals) => (
    <div className="rpt-group-block">
      <h4 className="rpt-section-title">
        {title}
        <span className="rpt-pill rpt-pill--success">{rows.length} agents</span>
      </h4>
      <div className="rpt-table-wrap">
        <table className="table rpt-table align-middle">
          <thead>
            <tr>
              <th className="text-end">S.No</th>
              <th>Collection Agent</th>
              <th className="text-end">Daily</th>
              <th className="text-end">Monthly</th>
              <th className="text-end">Total</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={5}
              loading={false}
              empty={rows.length === 0}
              emptyText={`No ${title.toLowerCase()} in this period.`}
            />
            {rows.map((row) => (
              <tr key={`${title}-${row.sno}`}>
                <td className="text-end">{row.sno}</td>
                <td className="fw-semibold">{row.agentName}</td>
                <td className="text-end">{money(row.daily)}</td>
                <td className="text-end">{money(row.monthly)}</td>
                <td className="text-end fw-semibold">{money(row.total)}</td>
              </tr>
            ))}
            {rows.length > 0 ? (
              <tr className="rpt-row-total">
                <td colSpan={2}>{title} Total</td>
                <td className="text-end">{money(totals.daily)}</td>
                <td className="text-end">{money(totals.monthly)}</td>
                <td className="text-end">{money(totals.total)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Collection Agent Summary"
        description="Daily and monthly cash and cheque collections made by each collection agent."
        icon={HandCoins}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, optional agent and period, then generate the summary."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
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
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Agent Name</label>
            <input
              className="form-control"
              value={collectionAgentName}
              onChange={(e) => setCollectionAgentName(e.target.value)}
              placeholder="All agents"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> From Date
            </label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">To Date</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && hasRows}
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
          title="Collection Agent Summary"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {collectionAgentName.trim() || 'All agents'} ·{' '}
              {formatDate(fromDate)} to {formatDate(toDate)}
            </>
          }
          icon={UsersRound}
        >
          {loading || !hasRows ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={1}
                    loading={loading}
                    empty={!hasRows}
                    emptyText="No collections found for the selected branch and period."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Agents" value={agentCount} />
                <ReportStat label="Cash Collection" value={money(cashTotals.total)} tone="success" />
                <ReportStat label="Cheque Collection" value={money(chequeTotals.total)} tone="warning" />
                <ReportStat label="Grand Total" value={money(grandTotal)} tone="primary" />
              </div>

              {renderSection('Cash Collections', cashRows, cashTotals)}
              {renderSection('Cheque Collections', chequeRows, chequeTotals)}

              <div className="rpt-table-wrap">
                <table className="table rpt-table align-middle">
                  <tfoot>
                    <tr>
                      <td>Grand Total</td>
                      <td className="text-end">{money(grandTotal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the collection agent summary." />
      )}
    </div>
  );
}
