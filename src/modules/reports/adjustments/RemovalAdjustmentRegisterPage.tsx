/**
 * @author: [buildnexdev.in]
 * @description: This page displays the removal adjustment register.
 * @version: 1.0.0
 * @since: 2026-12-11
*/
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookX, SlidersHorizontal, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  adjustmentReportApi,
  type AdjustmentReportLookups,
  type RemovalAdjustmentRow,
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

const PAGE_PATH = '/reports/adjustments/removal-adjustments-register';

/*
 * This function is used to define the RemovalAdjustmentRegisterPage type.
*/
export default function RemovalAdjustmentRegisterPage() {

  // Handle with Use Navigate Hook
  const navigate = useNavigate();

  /******************* Handle with Use State Hooks *******************/
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AdjustmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<RemovalAdjustmentRow[]>([]);
  const [totals, setTotals] = useState({ subAmt: 0, penalty: 0, incCharges: 0, others: 0, rectAmt: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /******************* Handle with Use Effect Hook *******************/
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

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  /******************* Handle with Generate Function *******************/
  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await adjustmentReportApi.removalAdjustments({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate removal adjustment register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  /******************* Handle with Export Input Function *******************/
  const exportInput = (): ReportExportInput => ({
    title: 'Removal Adjustments Register',
    fileName: `removal-adjustments-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Receipt Date' },
      { header: 'Receipt No' },
      { header: 'Chit Ref' },
      { header: 'Subscriber' },
      { header: 'Adjusted To' },
      { header: 'Sub Amt', align: 'right' },
      { header: 'Penalty', align: 'right' },
      { header: 'Inc. Charges', align: 'right' },
      { header: 'Others', align: 'right' },
      { header: 'Rect Amt', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.receiptDate),
      row.receiptNo,
      row.chitReference,
      row.subscriberName,
      row.adjustmentChitRef,
      money(row.subAmt),
      money(row.penalty),
      money(row.incCharges),
      money(row.others),
      money(row.rectAmt),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      money(totals.subAmt),
      money(totals.penalty),
      money(totals.incCharges),
      money(totals.others),
      money(totals.rectAmt),
    ],
  });

  /******************* Handle with Return JSX *******************/
  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Removal Adjustments Register"
        description="Amounts of removed (cancelled) members adjusted to other chits."
        icon={BookX}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the register."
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
          title="Cancel Adjustment Report"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={Wallet}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Adjustments" value={rows.length} />
              <ReportStat label="Subscription" value={money(totals.subAmt)} tone="primary" />
              <ReportStat label="Penalty + Others" value={money(totals.penalty + totals.others)} tone="warning" />
              <ReportStat label="Receipt Total" value={money(totals.rectAmt)} tone="success" />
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
                  <th>Adjusted To</th>
                  <th className="text-end">Sub Amt</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Inc. Charges</th>
                  <th className="text-end">Others</th>
                  <th className="text-end">Rect Amt</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No removal adjustments for the selected period."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.receiptNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td className="fw-semibold">{row.receiptNo}</td>
                      <td>{row.chitReference}</td>
                      <td>{row.subscriberName}</td>
                      <td>
                        <span className="rpt-pill">{row.adjustmentChitRef || '—'}</span>
                      </td>
                      <td className="text-end">{money(row.subAmt)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.incCharges)}</td>
                      <td className="text-end">{money(row.others)}</td>
                      <td className="text-end fw-semibold">{money(row.rectAmt)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totals.subAmt)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.incCharges)}</td>
                    <td className="text-end">{money(totals.others)}</td>
                    <td className="text-end">{money(totals.rectAmt)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the removal adjustments." />
      )}
    </div>
  );
}
