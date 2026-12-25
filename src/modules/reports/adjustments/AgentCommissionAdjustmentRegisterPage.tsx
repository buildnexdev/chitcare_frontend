/**
 * @author: [buildnexdev.in]
 * @description: This page displays the agent commission adjustment register.
 * @version: 1.0.0
 * @since: 2026-12-11
*/
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal, UserRoundCog, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  adjustmentReportApi,
  type AdjustmentReportLookups,
  type AgentCommissionAdjRow,
} from '../../../services/adjustmentReportService';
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

const PAGE_PATH = '/reports/adjustments/agent-commission-adjustment-register';

/*
 * This function is used to define the AgentCommissionAdjustmentRegisterPage type.
*/
export default function AgentCommissionAdjustmentRegisterPage() {

  // Handle with Use Navigate Hook
  const navigate = useNavigate();

  /******************* Handle with Use State Hooks *******************/
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AdjustmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<AgentCommissionAdjRow[]>([]);
  const [totals, setTotals] = useState({ rectAmt: 0, subAmt: 0, penalty: 0, charges: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await adjustmentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void adjustmentReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setAgentId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchAgents = useMemo(
    () => (lookups?.agents ?? []).filter((a) => !a.branchId || String(a.branchId) === branchId),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const agentName = useMemo(
    () => branchAgents.find((a) => String(a.agentId) === agentId)?.agentName ?? 'All agents',
    [branchAgents, agentId]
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
      const result = await adjustmentReportApi.agentCommission({
        branchId: Number(branchId),
        agentId: agentId ? Number(agentId) : undefined,
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate agent commission adjustment register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Agent Commission Adjustment Register',
    fileName: `agent-commission-adjustment-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', agentName],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Date' },
      { header: 'Receipt No' },
      { header: 'Chit Reference' },
      { header: 'Subscriber' },
      { header: 'Agent' },
      { header: 'Rect Amt', align: 'right' },
      { header: 'Sub Amt', align: 'right' },
      { header: 'Penalty', align: 'right' },
      { header: 'Charges', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      formatDate(row.receiptDate),
      row.receiptNo,
      row.chitReference,
      row.subscriberName,
      row.agentName,
      money(row.rectAmt),
      money(row.subAmt),
      money(row.penalty),
      money(row.charges),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      '',
      money(totals.rectAmt),
      money(totals.subAmt),
      money(totals.penalty),
      money(totals.charges),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Agent Commission Adjustment Register"
        description="Subscriptions adjusted from agents' commission payable."
        icon={UserRoundCog}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, agent and period, then generate the register."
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
            <label className="form-label small mb-1">Agent Name</label>
            <select className="form-select" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              <option value="">All agents</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['Current Year']).map((item) => (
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
          title="Agent Commission Adjustment Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {agentName} · {dateRange}
            </>
          }
          icon={Wallet}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Adjustments" value={rows.length} />
              <ReportStat label="Subscription" value={money(totals.subAmt)} tone="primary" />
              <ReportStat label="Charges" value={money(totals.charges)} tone="warning" />
              <ReportStat label="Receipt Total" value={money(totals.rectAmt)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Date</th>
                  <th>Receipt No</th>
                  <th>Chit Reference</th>
                  <th>Subscriber</th>
                  <th>Agent</th>
                  <th className="text-end">Rect Amt</th>
                  <th className="text-end">Sub Amt</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Charges</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No commission adjustments for the selected filters."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.receiptNo}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td className="fw-semibold">{row.receiptNo}</td>
                      <td>{row.chitReference}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.agentName || '—'}</td>
                      <td className="text-end fw-semibold">{money(row.rectAmt)}</td>
                      <td className="text-end">{money(row.subAmt)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.charges)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totals.rectAmt)}</td>
                    <td className="text-end">{money(totals.subAmt)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.charges)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the commission adjustment register." />
      )}
    </div>
  );
}
