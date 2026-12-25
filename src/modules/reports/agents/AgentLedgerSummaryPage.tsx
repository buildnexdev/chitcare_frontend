/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent ledger summary page for the reports agents.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookUser, Scale, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  agentReportApi,
  type AgentLedgerSummaryRow,
  type AgentReportLookups,
} from '../../../services/agentReportService';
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
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/agents/agent-ledger-summary';

/*
 * This function is used to define the AmountKey type.
*/
type AmountKey = Exclude<keyof AgentLedgerSummaryRow, 'sno' | 'agentName'>;

const AMOUNT_KEYS: AmountKey[] = [
  'openingBalanceProvision',
  'openingBilling',
  'currentProvision',
  'tds',
  'billing',
  'payments',
  'closingProvision',
  'closingBilling',
];

/*
 * This function is used to define the sum type.
*/
const sum = (rows: AgentLedgerSummaryRow[], key: AmountKey) =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);

/*
 * This function is used to define the AgentLedgerSummaryPage type.
*/
export default function AgentLedgerSummaryPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AgentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<AgentLedgerSummaryRow[]>([]);
  const [fromDate, setFromDate] = useState<string | null>(null);
  const [toDate, setToDate] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void agentReportApi
      .lookups()
      .then((data) => {
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      })
      .catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const totals = useMemo(
    () =>
      Object.fromEntries(AMOUNT_KEYS.map((key) => [key, sum(rows, key)])) as Record<AmountKey, number>,
    [rows]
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
      const result = await agentReportApi.ledgerSummary({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setFromDate(result.fromDate);
      setToDate(result.toDate);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate agent ledger summary.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Agent Ledger Summary',
    fileName: `agent-ledger-summary-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
      ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Agent' },
      { header: 'Opening Provision', align: 'right' },
      { header: 'Opening Billing', align: 'right' },
      { header: 'Current Provision', align: 'right' },
      { header: 'TDS', align: 'right' },
      { header: 'Billing', align: 'right' },
      { header: 'Payments', align: 'right' },
      { header: 'Closing Provision', align: 'right' },
      { header: 'Closing Billing', align: 'right' },
    ],
    rows: rows.map((row) => [row.sno, row.agentName, ...AMOUNT_KEYS.map((key) => money(row[key]))]),
    footer: ['Total', '', ...AMOUNT_KEYS.map((key) => money(totals[key]))],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Agent Ledger Summary"
        description="Opening, current and closing commission provision and billing for every agent."
        icon={BookUser}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the ledger summary."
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
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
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
          title="Agent Ledger Summary"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {formatDate(fromDate)} to {formatDate(toDate)}
            </>
          }
          icon={Scale}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Agents" value={rows.length} />
              <ReportStat label="Current Provision" value={money(totals.currentProvision)} />
              <ReportStat label="Payments" value={money(totals.payments)} tone="success" />
              <ReportStat label="Closing Provision" value={money(totals.closingProvision)} tone="warning" />
              <ReportStat label="Closing Billing" value={money(totals.closingBilling)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Agent</th>
                  <th className="text-end">Opening Provision</th>
                  <th className="text-end">Opening Billing</th>
                  <th className="text-end">Current Provision</th>
                  <th className="text-end">TDS</th>
                  <th className="text-end">Billing</th>
                  <th className="text-end">Payments</th>
                  <th className="text-end">Closing Provision</th>
                  <th className="text-end">Closing Billing</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No agent ledger entries for the selected period."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={row.sno}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.agentName}</td>
                      <td className="text-end">{money(row.openingBalanceProvision)}</td>
                      <td className="text-end">{money(row.openingBilling)}</td>
                      <td className="text-end">{money(row.currentProvision)}</td>
                      <td className="text-end">{money(row.tds)}</td>
                      <td className="text-end">{money(row.billing)}</td>
                      <td className="text-end">{money(row.payments)}</td>
                      <td className="text-end fw-semibold">{money(row.closingProvision)}</td>
                      <td className="text-end fw-semibold">{money(row.closingBilling)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total</td>
                    {AMOUNT_KEYS.map((key) => (
                      <td key={key} className="text-end">
                        {money(totals[key])}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the agent ledger summary." />
      )}
    </div>
  );
}
