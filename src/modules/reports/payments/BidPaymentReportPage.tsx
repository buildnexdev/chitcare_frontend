/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payment report page for the reports payments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, HandCoins, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type BidPaymentRow,
  type PaymentReportLookups,
} from '../../../services/paymentReportService';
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
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/payments/bid-payment';

/*
 * This function is used to define the BidPaymentReportPage type.
*/
export default function BidPaymentReportPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [reportOrder, setReportOrder] = useState('Group Wise');
  const [reportMode, setReportMode] = useState('ALL');
  const [rows, setRows] = useState<BidPaymentRow[]>([]);
  const [totals, setTotals] = useState({ chitValue: 0, paidAmt: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await paymentReportApi.lookups();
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
  const paidCount = useMemo(() => rows.filter((r) => Boolean(r.paymentDate)).length, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await paymentReportApi.bidPayments({
        branchId: Number(branchId),
        dateRange,
        reportOrder,
        reportMode,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? { chitValue: 0, paidAmt: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bid payment report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Bid Payment Report',
    fileName: `bid-payment-report-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
      ['Report Order', reportOrder],
      ['Report Mode', reportMode],
    ],
    columns: [
      { header: 'Bidder' },
      { header: 'Chit Reference' },
      { header: 'Auction No', align: 'right' },
      { header: 'Chit Value', align: 'right' },
      { header: 'Max Discount' },
      { header: 'Paid Amt', align: 'right' },
      { header: 'Surety Submitted' },
      { header: 'Payment Date' },
    ],
    rows: rows.map((row) => [
      row.bidderName,
      row.chitReference,
      row.auctionNumber || '',
      money(row.chitValue),
      row.maxDiscount,
      money(row.paidAmt),
      formatDate(row.suretySubmitDate),
      formatDate(row.paymentDate),
    ]),
    footer: ['Total', '', '', money(totals.chitValue), '', money(totals.paidAmt), '', ''],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Bid Payment Report"
        description="Prize amounts paid to successful bidders with surety and payment dates."
        icon={HandCoins}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, period, order and payment status, then generate the report."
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
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Report Order</label>
            <ReportSegment
              options={lookups?.reportOrders ?? ['Group Wise', 'Date Wise']}
              value={reportOrder}
              onChange={setReportOrder}
              ariaLabel="Report order"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Report Mode</label>
            <ReportSegment
              options={lookups?.reportModes ?? ['ALL', 'Paid', 'Unpaid']}
              value={reportMode}
              onChange={setReportMode}
              ariaLabel="Report mode"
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
          title="Bid Payment Report"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange} · {reportOrder} · {reportMode}
            </>
          }
          icon={Banknote}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Bidders" value={rows.length} />
              <ReportStat label="Paid" value={paidCount} tone="success" />
              <ReportStat label="Total Chit Value" value={money(totals.chitValue)} />
              <ReportStat label="Total Paid Amount" value={money(totals.paidAmt)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Bidder</th>
                  <th>Chit Reference</th>
                  <th className="text-end">Auction No</th>
                  <th className="text-end">Chit Value</th>
                  <th>Max Discount</th>
                  <th className="text-end">Paid Amt</th>
                  <th>Surety Submitted</th>
                  <th>Payment Date</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={9}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No bid payments found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chitReference}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{row.bidderName}</td>
                      <td className="fw-semibold">{row.chitReference}</td>
                      <td className="text-end">{row.auctionNumber || '—'}</td>
                      <td className="text-end">{money(row.chitValue)}</td>
                      <td>{row.maxDiscount || '—'}</td>
                      <td className="text-end fw-semibold">{money(row.paidAmt)}</td>
                      <td>{formatDate(row.suretySubmitDate)}</td>
                      <td>
                        {row.paymentDate ? (
                          formatDate(row.paymentDate)
                        ) : (
                          <span className="rpt-pill rpt-pill--warning">Unpaid</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(totals.chitValue)}</td>
                    <td />
                    <td className="text-end">{money(totals.paidAmt)}</td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the bid payment report." />
      )}
    </div>
  );
}
