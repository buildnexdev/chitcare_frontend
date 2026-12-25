/**
 * @author: [buildnexdev.in]
 * @description: This page displays the default statement for a collection agent.
 * @version: 1.0.0
 * @since: 2026-12-11
*/
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileWarning, SlidersHorizontal, UserRoundX } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type AgentDefaultStatementRow,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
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
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/outstandings/collection-agent-wise-default-statement';

/*
 * This function is used to define the CollectionAgentDefaultStatementPage type.
*/
export default function CollectionAgentDefaultStatementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [rows, setRows] = useState<AgentDefaultStatementRow[]>([]);
  const [meta, setMeta] = useState({
    zone: '',
    groups: 'Both',
    order: 'NAME',
    reportOptions: 'Including Last Installment',
  });
  const [totals, setTotals] = useState({ netDue: 0, penalty: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await outstandingReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void outstandingReportApi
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
    () => branchAgents.find((a) => String(a.agentId) === agentId)?.agentName ?? '',
    [branchAgents, agentId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !agentId || !uptoDate) {
      setError('Branch, Agent Name and Upto Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.agentDefaultStatement({
        branchId: Number(branchId),
        agentId: Number(agentId),
        uptoDate,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
      setMeta(result.meta);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate default statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Collection Agent Wise Default Statement',
    fileName: `default-statement-${agentName || agentId}-${uptoDate}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', agentName || '—'],
      ['Upto', formatDate(uptoDate)],
      ['Zone', meta.zone || '—'],
      ['Groups', meta.groups],
      ['Options', meta.reportOptions],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Chit Ref' },
      { header: 'Subscriber' },
      { header: 'Address' },
      { header: 'Inst' },
      { header: 'Net Due', align: 'right' },
      { header: 'Penalty', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      row.chitRef,
      row.subscriberName,
      row.address || '',
      row.inst,
      money(row.netDue),
      money(row.penalty),
    ]),
    footer: ['Total', '', '', '', '', money(totals.netDue), money(totals.penalty)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Collection Agent Wise Default Statement"
        description="Defaulting members under a collection agent, with net due and penalty."
        icon={FileWarning}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, agent and date, then generate the statement."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Agent Name
            </label>
            <select className="form-select" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              <option value="">Select agent</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Upto Date
            </label>
            <input
              type="date"
              className="form-control"
              value={uptoDate}
              onChange={(e) => setUptoDate(e.target.value)}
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
          title="Default Statement"
          subtitle={
            <>
              Agent <strong>{agentName || '—'}</strong> · {branchName} · Upto {formatDate(uptoDate)}
            </>
          }
          icon={UserRoundX}
        >
          {!loading ? (
            <ReportDetails
              items={[
                ['Zone', meta.zone || '—'],
                ['Groups', meta.groups],
                ['Order', meta.order],
                ['Report Options', meta.reportOptions],
              ]}
            />
          ) : null}

          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Defaulters" value={rows.length} />
              <ReportStat label="Net Due" value={money(totals.netDue)} tone="primary" />
              <ReportStat label="Penalty" value={money(totals.penalty)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Chit Ref</th>
                  <th>Subscriber</th>
                  <th>Inst</th>
                  <th className="text-end">Net Due</th>
                  <th className="text-end">Penalty</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No defaulters for the selected agent."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.chitRef}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.chitRef}</td>
                      <td>
                        {row.subscriberName}
                        {row.address ? <div className="small text-muted">{row.address}</div> : null}
                      </td>
                      <td>{row.inst}</td>
                      <td className="text-end fw-semibold">{money(row.netDue)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(totals.netDue)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, agent and date above, then click Generate to view the default statement." />
      )}
    </div>
  );
}
