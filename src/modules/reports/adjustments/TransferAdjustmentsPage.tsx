/**
 * @author: [buildnexdev.in]
 * @description: This page displays the transfer adjustments.
 * @version: 1.0.0
 * @since: 2026-12-11
*/
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, SlidersHorizontal, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  adjustmentReportApi,
  type AdjustmentReportLookups,
  type TransferAdjustmentRow,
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

const PAGE_PATH = '/reports/adjustments/transfer-adjustments';

const SIGNATURE_ROLES = ['Accountant', 'A.B.M', 'Br. Manager', 'A.O', 'A.G.M'];

/*
 * This function is used to define the TransferAdjustmentsPage type.
*/
export default function TransferAdjustmentsPage() {

  // Handle with Use Navigate Hook
  const navigate = useNavigate();

  /******************* Handle with Use State Hooks *******************/
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AdjustmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<TransferAdjustmentRow[]>([]);
  const [count, setCount] = useState(0);
  const [totals, setTotals] = useState({ rectAmt: 0, subAmt: 0, penalty: 0, incCharges: 0 });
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

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await adjustmentReportApi.transferAdjustments({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
      setCount(result.count ?? result.data?.length ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate transfer adjustments report.'));
      setRows([]);
      setCount(0);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Transfer Adjustments',
    fileName: `transfer-adjustments-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
      ['Count', String(count)],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Receipt Date' },
      { header: 'Receipt No' },
      { header: 'Chit Reference' },
      { header: 'Subscriber' },
      { header: 'Rect Amt', align: 'right' },
      { header: 'Transfer From' },
      { header: 'Sub Amt', align: 'right' },
      { header: 'Penalty', align: 'right' },
      { header: 'Inc. Charges', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      formatDate(row.receiptDate),
      row.receiptNo,
      row.chitReference,
      row.subName,
      money(row.rectAmt),
      row.transferFrom,
      money(row.subAmt),
      money(row.penalty),
      money(row.incCharges),
    ]),
    footer: [
      `Total (${count})`,
      '',
      '',
      '',
      '',
      money(totals.rectAmt),
      '',
      money(totals.subAmt),
      money(totals.penalty),
      money(totals.incCharges),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Transfer Adjustments"
        description="Receipts adjusted by transferring amounts from one chit to another."
        icon={ArrowLeftRight}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the report."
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
          title="Transfer Adjustment Report"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={Wallet}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Transfers" value={count} />
              <ReportStat label="Subscription" value={money(totals.subAmt)} tone="primary" />
              <ReportStat label="Penalty" value={money(totals.penalty)} tone="warning" />
              <ReportStat label="Receipt Total" value={money(totals.rectAmt)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Receipt Date</th>
                  <th>Receipt No</th>
                  <th>Chit Reference</th>
                  <th>Subscriber</th>
                  <th className="text-end">Rect Amt</th>
                  <th>Transfer From</th>
                  <th className="text-end">Sub Amt</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Inc. Charges</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No transfer adjustments for the selected period."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.receiptNo}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td className="fw-semibold">{row.receiptNo}</td>
                      <td>{row.chitReference}</td>
                      <td>{row.subName}</td>
                      <td className="text-end fw-semibold">{money(row.rectAmt)}</td>
                      <td>
                        <span className="rpt-pill">{row.transferFrom || '—'}</span>
                      </td>
                      <td className="text-end">{money(row.subAmt)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.incCharges)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={5}>Total ({count})</td>
                    <td className="text-end">{money(totals.rectAmt)}</td>
                    <td />
                    <td className="text-end">{money(totals.subAmt)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.incCharges)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures roles={SIGNATURE_ROLES} />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the transfer adjustments." />
      )}
    </div>
  );
}
