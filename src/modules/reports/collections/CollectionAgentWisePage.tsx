/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the collection agent wise page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReceiptIndianRupee, SlidersHorizontal, UserRoundCog } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type AgentWiseCollectionRow,
  type CollectionReportLookups,
} from '../../../services/collectionReportService';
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

const PAGE_PATH = '/reports/collections/collection-agent-wise';

const emptyTotals = { receiptAmt: 0, subAmt: 0, penalty: 0, stampMisc: 0, others: 0 };

/*
 * This function is used to define the CollectionAgentWisePage type.
*/
export default function CollectionAgentWisePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [mode, setMode] = useState('Cash');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<AgentWiseCollectionRow[]>([]);
  const [totals, setTotals] = useState(emptyTotals);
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

  useEffect(() => {
    if (!branchId) return;
    void collectionReportApi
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
    if (!branchId || !agentId) {
      setError('Branch and Agent are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.agentWise({
        branchId: Number(branchId),
        agentId: Number(agentId),
        mode,
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? emptyTotals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate collection agent wise report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Collection Agent Report',
    fileName: `collection-agent-${agentName || agentId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', agentName || '—'],
      ['Mode', mode],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Receipt Date' },
      { header: 'Receipt No' },
      { header: 'Chit Ref' },
      { header: 'Subscriber' },
      { header: 'Receipt Amt', align: 'right' },
      { header: 'Chq No' },
      { header: 'Sub Amt', align: 'right' },
      { header: 'Penalty', align: 'right' },
      { header: 'Stamp & Misc', align: 'right' },
      { header: 'Others', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.receiptDate),
      row.receiptNo,
      row.chitRef,
      row.subName,
      money(row.receiptAmt),
      row.chqNo || '',
      money(row.subAmt),
      money(row.penalty),
      money(row.stampMisc),
      money(row.others),
    ]),
    footer: [
      'Total Collection',
      '',
      '',
      '',
      money(totals.receiptAmt),
      '',
      money(totals.subAmt),
      money(totals.penalty),
      money(totals.stampMisc),
      money(totals.others),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Collection Agent Wise"
        description="Receipts collected by a selected collection agent for the period."
        icon={UserRoundCog}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, agent and mode, then generate the report."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Agent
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
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Mode</label>
            <select className="form-select" value={mode} onChange={(e) => setMode(e.target.value)}>
              {(lookups?.collectionModes ?? ['ALL', 'Cash', 'Cheque']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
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
          title="Collection Agent Report"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Agent{' '}
              <strong>{agentName || '—'}</strong> · {mode} · {dateRange}
            </>
          }
          icon={ReceiptIndianRupee}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Receipts" value={rows.length} />
              <ReportStat label="Total Collection" value={money(totals.receiptAmt)} tone="success" />
              <ReportStat label="Subscription" value={money(totals.subAmt)} tone="primary" />
              <ReportStat label="Penalty" value={money(totals.penalty)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Receipt Date</th>
                  <th>Receipt No</th>
                  <th>Chit Ref</th>
                  <th>Subscriber</th>
                  <th className="text-end">Receipt Amt</th>
                  <th>Chq No</th>
                  <th className="text-end">Sub Amt</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Stamp & Misc</th>
                  <th className="text-end">Others</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No collections found for this agent."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.receiptNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td className="fw-semibold">{row.receiptNo}</td>
                      <td>{row.chitRef}</td>
                      <td>{row.subName}</td>
                      <td className="text-end fw-semibold">{money(row.receiptAmt)}</td>
                      <td>{row.chqNo || '—'}</td>
                      <td className="text-end">{money(row.subAmt)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.stampMisc)}</td>
                      <td className="text-end">{money(row.others)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>Total Collection</td>
                    <td className="text-end">{money(totals.receiptAmt)}</td>
                    <td />
                    <td className="text-end">{money(totals.subAmt)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.stampMisc)}</td>
                    <td className="text-end">{money(totals.others)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and collection agent above, then click Generate to view the agent's collections." />
      )}
    </div>
  );
}
