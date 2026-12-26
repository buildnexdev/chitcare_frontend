/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the business agent report page for the reports agents.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, Receipt, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  agentReportApi,
  type AgentReportLookups,
  type BusinessAgentRow,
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
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/agents/business-agent-report';

/*
 * This function is used to define the BusinessAgentReportPage type.
*/
export default function BusinessAgentReportPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AgentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [reportDate, setReportDate] = useState(todayIso());
  const [tdsPercent, setTdsPercent] = useState('5.1');
  const [businessFrom, setBusinessFrom] = useState(todayIso());
  const [businessTo, setBusinessTo] = useState(todayIso());
  const [rows, setRows] = useState<BusinessAgentRow[]>([]);
  const [totals, setTotals] = useState({ chitAmt: 0, amount: 0, tds: 0, netAmt: 0 });
  const [agentName, setAgentName] = useState('');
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

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const branchAgents = useMemo(
    () =>
      (lookups?.agents ?? []).filter(
        (a) => a.branchId == null || String(a.branchId) === branchId
      ),
    [lookups, branchId]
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
      const result = await agentReportApi.businessAgent({
        branchId: Number(branchId),
        agentId: Number(agentId),
        reportDate,
        tdsPercent: Number(tdsPercent) || 0,
        businessFrom,
        businessTo,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? { chitAmt: 0, amount: 0, tds: 0, netAmt: 0 });
      setAgentName(result.agentName || '');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate business agent report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Business Agent Commission',
    fileName: `business-agent-report-${agentName || agentId}-${reportDate}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', agentName || '—'],
      ['Report Date', formatDate(reportDate)],
      ['Business Period', `${formatDate(businessFrom)} to ${formatDate(businessTo)}`],
      ['TDS %', tdsPercent],
    ],
    columns: [
      { header: 'Chit Ref' },
      { header: 'Member' },
      { header: 'Rect Date' },
      { header: 'Rect Ref' },
      { header: 'Mode' },
      { header: 'Chit Amt', align: 'right' },
      { header: 'Part' },
      { header: 'Amount', align: 'right' },
      { header: 'TDS', align: 'right' },
      { header: 'Net Amt', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.chitRef,
      row.memberName,
      formatDate(row.rectDate),
      row.rectRef,
      row.mode,
      money(row.chitAmt),
      row.part,
      money(row.amount),
      money(row.tds),
      money(row.netAmt),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      money(totals.chitAmt),
      '',
      money(totals.amount),
      money(totals.tds),
      money(totals.netAmt),
    ],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Business Agent Report"
        description="Commission bill for a business agent, with TDS deducted and net amount payable."
        icon={BriefcaseBusiness}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, agent, TDS rate and business period, then generate the commission bill."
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Report Date</label>
            <input
              type="date"
              className="form-control"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">TDS (%)</label>
            <input
              className="form-control"
              inputMode="decimal"
              value={tdsPercent}
              onChange={(e) => setTdsPercent(e.target.value)}
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Business From</label>
            <input
              type="date"
              className="form-control"
              value={businessFrom}
              onChange={(e) => setBusinessFrom(e.target.value)}
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Business To</label>
            <input
              type="date"
              className="form-control"
              value={businessTo}
              onChange={(e) => setBusinessTo(e.target.value)}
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
          title="Business Agent Commission"
          subtitle={
            <>
              Agent <strong>{agentName || '—'}</strong> · Branch {branchName || '—'} · Report date{' '}
              {formatDate(reportDate)} · Business {formatDate(businessFrom)} to {formatDate(businessTo)}
            </>
          }
          icon={Receipt}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Receipts" value={rows.length} />
              <ReportStat label="Commission Amount" value={money(totals.amount)} />
              <ReportStat label={`TDS (${tdsPercent || 0}%)`} value={money(totals.tds)} tone="warning" />
              <ReportStat label="Net Payable" value={money(totals.netAmt)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Chit Ref</th>
                  <th>Member</th>
                  <th>Rect Date</th>
                  <th>Rect Ref</th>
                  <th>Mode</th>
                  <th className="text-end">Chit Amt</th>
                  <th>Part</th>
                  <th className="text-end">Amount</th>
                  <th className="text-end">TDS</th>
                  <th className="text-end">Net Amt</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No commissionable receipts for this agent in the business period."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chitRef}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.chitRef}</td>
                      <td>{row.memberName}</td>
                      <td>{formatDate(row.rectDate)}</td>
                      <td>{row.rectRef}</td>
                      <td>{row.mode ? <span className="rpt-pill">{row.mode}</span> : '—'}</td>
                      <td className="text-end">{money(row.chitAmt)}</td>
                      <td>{row.part}</td>
                      <td className="text-end">{money(row.amount)}</td>
                      <td className="text-end">{money(row.tds)}</td>
                      <td className="text-end fw-semibold">{money(row.netAmt)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totals.chitAmt)}</td>
                    <td />
                    <td className="text-end">{money(totals.amount)}</td>
                    <td className="text-end">{money(totals.tds)}</td>
                    <td className="text-end">{money(totals.netAmt)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, agent and business period above, then click Generate to view the commission bill." />
      )}
    </div>
  );
}
