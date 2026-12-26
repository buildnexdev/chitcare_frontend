/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payment register iipage for the reports payments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, Receipt, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type BidPaymentRegisterIIRow,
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

const PAGE_PATH = '/reports/payments/bid-payment-register-ii';

/*
 * This function is used to define the BidPaymentRegisterIIPage type.
*/
export default function BidPaymentRegisterIIPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [reportOrder, setReportOrder] = useState('Date Wise');
  const [reportMode, setReportMode] = useState('ALL');
  const [rows, setRows] = useState<BidPaymentRegisterIIRow[]>([]);
  const [totals, setTotals] = useState({ amount: 0 });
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
  const chequeCount = useMemo(() => rows.filter((r) => Boolean(r.chequeNo)).length, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await paymentReportApi.bidPaymentsII({
        branchId: Number(branchId),
        dateRange,
        reportOrder,
        reportMode,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? { amount: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bid payment register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Bid Payment Register II',
    fileName: `bid-payment-register-ii-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
      ['Report Order', reportOrder],
      ['Report Mode', reportMode],
    ],
    columns: [
      { header: 'Series' },
      { header: 'Payment No', align: 'right' },
      { header: 'Chit Reference' },
      { header: 'Payment Date' },
      { header: 'Subscriber' },
      { header: 'Amount', align: 'right' },
      { header: 'Auction No', align: 'right' },
      { header: 'Cheque No' },
      { header: 'Cheque Date' },
    ],
    rows: rows.map((row) => [
      row.series,
      row.no,
      row.chitReference,
      formatDate(row.paymentDate),
      row.subscriberName,
      money(row.amount),
      row.auctionNo || '',
      row.chequeNo || '',
      formatDate(row.chequeDate),
    ]),
    footer: ['Total', '', '', '', '', money(totals.amount), '', '', ''],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Bid Payment Register II"
        description="Payment vouchers issued to prized subscribers with cheque details."
        icon={BookOpenCheck}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, period, order and mode, then generate the register."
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
              {(lookups?.dateRanges ?? []).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Report Order</label>
            <ReportSegment
              options={lookups?.reportOrders ?? []}
              value={reportOrder}
              onChange={setReportOrder}
              ariaLabel="Report order"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Report Mode</label>
            <ReportSegment
              options={lookups?.reportModes ?? []}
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
          title="Bid Payment Register II"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange} · {reportOrder} · {reportMode}
            </>
          }
          icon={Receipt}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Payments" value={rows.length} />
              <ReportStat label="By Cheque" value={chequeCount} />
              <ReportStat label="Total Amount" value={money(totals.amount)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Series</th>
                  <th className="text-end">Payment No</th>
                  <th>Chit Reference</th>
                  <th>Payment Date</th>
                  <th>Subscriber</th>
                  <th className="text-end">Amount</th>
                  <th className="text-end">Auction No</th>
                  <th>Cheque No</th>
                  <th>Cheque Date</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No bid payments found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.series}-${row.no}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>
                        <span className="rpt-pill">{row.series}</span>
                      </td>
                      <td className="text-end">{row.no}</td>
                      <td className="fw-semibold">{row.chitReference}</td>
                      <td>{formatDate(row.paymentDate)}</td>
                      <td>{row.subscriberName}</td>
                      <td className="text-end fw-semibold">{money(row.amount)}</td>
                      <td className="text-end">{row.auctionNo || '—'}</td>
                      <td>{row.chequeNo || '—'}</td>
                      <td>{formatDate(row.chequeDate)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totals.amount)}</td>
                    <td colSpan={4} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the bid payment register." />
      )}
    </div>
  );
}
