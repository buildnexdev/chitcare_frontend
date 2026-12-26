/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the company investment vacant chits page for the reports enrollments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PiggyBank, SlidersHorizontal, TableProperties } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type VacantChitInvestmentRow,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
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
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/company-investment-on-vacant-chits';

const emptyTotals = {
  memDirect: 0,
  memCancelled: 0,
  total: 0,
  totalInvestment: 0,
  dividend: 0,
  bidAmt: 0,
};

/*
 * This function is used to define the CompanyInvestmentVacantChitsPage type.
*/
export default function CompanyInvestmentVacantChitsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [rows, setRows] = useState<VacantChitInvestmentRow[]>([]);
  const [totals, setTotals] = useState(emptyTotals);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await enrollmentReportApi.lookups();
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
    if (!branchId || !date) {
      setError('Branch and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.companyInvestmentVacantChits({
        branchId: Number(branchId),
        date,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? emptyTotals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate company investment report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Company Investment On Vacant Chits As On ${formatDate(date)}`,
    fileName: `company-investment-vacant-chits-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
    ],
    columns: [
      { header: 'Chit Group' },
      { header: 'C.I', align: 'right' },
      { header: 'Vacant (Direct)' },
      { header: 'Mem', align: 'right' },
      { header: 'Vacant (Cancelled)' },
      { header: 'Mem', align: 'right' },
      { header: 'Total', align: 'right' },
      { header: 'Chit Value' },
      { header: 'Monthly Inst', align: 'right' },
      { header: 'Invest On Each', align: 'right' },
      { header: 'Total Investment', align: 'right' },
      { header: 'Dividend', align: 'right' },
      { header: 'Bid Amt', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.chitGroup,
      row.currentInstallment,
      row.vacantDirect || '',
      row.memDirect,
      row.vacantCancelled || '0',
      row.memCancelled,
      row.total,
      row.chitValue,
      money(row.monthlyInst),
      money(row.investOnEach),
      money(row.totalInvestment),
      money(row.dividend),
      money(row.bidAmt),
    ]),
    footer: [
      'Total',
      '',
      '',
      totals.memDirect,
      '',
      totals.memCancelled,
      totals.total,
      '',
      '',
      '',
      money(totals.totalInvestment),
      money(totals.dividend),
      money(totals.bidAmt),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Company Investment on Vacant Chits"
        description="Company's investment in vacant tickets across chit groups as on a date."
        icon={PiggyBank}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date, then generate the report."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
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
              <span className="text-danger">*</span> As On Date
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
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
          title={`Company Investment On Vacant Chits As On ${formatDate(date)}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Date{' '}
              <strong>{formatDate(date)}</strong>
            </>
          }
          icon={TableProperties}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Groups" value={rows.length} />
              <ReportStat label="Vacant Tickets" value={totals.total} tone="warning" />
              <ReportStat
                label="Total Investment"
                value={money(totals.totalInvestment)}
                tone="primary"
              />
              <ReportStat label="Dividend" value={money(totals.dividend)} tone="success" />
              <ReportStat label="Bid Amount" value={money(totals.bidAmt)} />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Chit Group</th>
                  <th className="text-end">C.I</th>
                  <th>Vacant (Direct)</th>
                  <th className="text-end">Mem</th>
                  <th>Vacant (Cancelled)</th>
                  <th className="text-end">Mem</th>
                  <th className="text-end">Total</th>
                  <th>Chit Value</th>
                  <th className="text-end">Monthly Inst</th>
                  <th className="text-end">Invest On Each</th>
                  <th className="text-end">Total Investment</th>
                  <th className="text-end">Dividend</th>
                  <th className="text-end">Bid Amt</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={14}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No vacant chits found for the selected date."
                />
                {!loading &&
                  rows.map((row, index) => (
                    <tr key={row.chitGroup}>
                      <td className="is-center">{index + 1}</td>
                      <td className="fw-semibold">{row.chitGroup}</td>
                      <td className="text-end">{row.currentInstallment}</td>
                      <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>
                        {row.vacantDirect || '—'}
                      </td>
                      <td className="text-end">{row.memDirect}</td>
                      <td>{row.vacantCancelled || '0'}</td>
                      <td className="text-end">{row.memCancelled}</td>
                      <td className="text-end">
                        <span className="rpt-pill rpt-pill--warning">{row.total}</span>
                      </td>
                      <td>{row.chitValue}</td>
                      <td className="text-end">{money(row.monthlyInst)}</td>
                      <td className="text-end">{money(row.investOnEach)}</td>
                      <td className="text-end fw-semibold">{money(row.totalInvestment)}</td>
                      <td className="text-end">{money(row.dividend)}</td>
                      <td className="text-end">{money(row.bidAmt)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{totals.memDirect}</td>
                    <td />
                    <td className="text-end">{totals.memCancelled}</td>
                    <td className="text-end">{totals.total}</td>
                    <td colSpan={4} />
                    <td className="text-end">{money(totals.totalInvestment)}</td>
                    <td className="text-end">{money(totals.dividend)}</td>
                    <td className="text-end">{money(totals.bidAmt)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view company investment on vacant chits." />
      )}
    </div>
  );
}
