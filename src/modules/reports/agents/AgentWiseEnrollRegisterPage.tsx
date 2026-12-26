/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent wise enroll register page for the reports agents.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, SlidersHorizontal, UserPlus } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  agentReportApi,
  type AgentReportLookups,
  type AgentWiseEnrollRow,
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

const PAGE_PATH = '/reports/agents/agent-wise-enroll-register';

/*
 * This function is used to define the AgentWiseEnrollRegisterPage type.
*/
export default function AgentWiseEnrollRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AgentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [rows, setRows] = useState<AgentWiseEnrollRow[]>([]);
  const [totals, setTotals] = useState({ chitAmount: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await agentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void agentReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setAgentId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchAgents = useMemo(
    () =>
      (lookups?.agents ?? []).filter(
        (a) => a.branchId == null || String(a.branchId) === branchId
      ),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const agentLabel = useMemo(
    () => branchAgents.find((a) => String(a.agentId) === agentId)?.agentName ?? 'All agents',
    [branchAgents, agentId]
  );
  const agentCount = useMemo(() => new Set(rows.map((r) => r.agentName)).size, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await agentReportApi.agentWiseEnroll({
        branchId: Number(branchId),
        dateRange,
        agentId: agentId ? Number(agentId) : undefined,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? { chitAmount: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate agent wise enroll register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Agent Wise Enroll Register',
    fileName: `agent-wise-enroll-register-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', agentLabel],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Chit Reference' },
      { header: 'Subscriber' },
      { header: 'Enroll Date' },
      { header: 'Agent' },
      { header: 'Chit Amount', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.chitReference,
      row.subscriberName,
      formatDate(row.enrollDate),
      row.agentName,
      money(row.chitAmount),
    ]),
    footer: ['Total', '', '', '', money(totals.chitAmount)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Agent Wise Enroll Register"
        description="Chit enrolments brought in by each agent, with chit amount."
        icon={UserPlus}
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
            <label className="form-label small mb-1">Agent</label>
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
              {(lookups?.dateRanges ?? []).map((r) => (
                <option key={r} value={r}>
                  {r}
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
          title="Agent Wise Enroll Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {agentLabel} · {dateRange}
            </>
          }
          icon={ClipboardList}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Enrolments" value={rows.length} />
              <ReportStat label="Agents" value={agentCount} />
              <ReportStat label="Total Chit Amount" value={money(totals.chitAmount)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Chit Reference</th>
                  <th>Subscriber</th>
                  <th>Enroll Date</th>
                  <th>Agent</th>
                  <th className="text-end">Chit Amount</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No enrolments found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chitReference}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.chitReference}</td>
                      <td>{row.subscriberName}</td>
                      <td>{formatDate(row.enrollDate)}</td>
                      <td>{row.agentName || '—'}</td>
                      <td className="text-end fw-semibold">{money(row.chitAmount)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(totals.chitAmount)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the enrolment register." />
      )}
    </div>
  );
}
