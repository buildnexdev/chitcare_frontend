/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payable outstanding page for the reports payments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, SlidersHorizontal, WalletCards } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type BidPayableOutstandingGroup,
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
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/payments/bid-payable-outstanding';

/*
 * This function is used to define the BidPayableOutstandingPage type.
*/
export default function BidPayableOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [groups, setGroups] = useState<BidPayableOutstandingGroup[]>([]);
  const [totals, setTotals] = useState({ chitAmt: 0, payable: 0, outstanding: 0 });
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
  const rowCount = useMemo(() => groups.reduce((n, g) => n + g.rows.length, 0), [groups]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    if (!asOnDate) {
      setError('As on date is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await paymentReportApi.bidPayableOutstanding({
        branchId: Number(branchId),
        asOnDate,
      });
      setGroups(result.groups ?? []);
      setTotals(result.totals ?? { chitAmt: 0, payable: 0, outstanding: 0 });
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bid payable outstanding report.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Bid Payable Outstanding',
    fileName: `bid-payable-outstanding-${branchName || branchId}-${asOnDate}`,
    meta: [
      ['Branch', branchName || '—'],
      ['As on', formatDate(asOnDate)],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Subscriber' },
      { header: 'Chit Reference' },
      { header: 'Auction Date' },
      { header: 'Chit Amt', align: 'right' },
      { header: 'Bid Amt', align: 'right' },
      { header: 'Payable', align: 'right' },
      { header: 'Paid', align: 'right' },
      { header: 'Outstanding', align: 'right' },
    ],
    rows: groups.flatMap((group) => [
      [group.monthLabel, '', '', '', '', '', '', '', ''],
      ...group.rows.map((row, idx) => [
        idx + 1,
        row.subscriberName,
        row.chitReference,
        formatDate(row.auctionDate),
        money(row.chitAmt),
        money(row.bidAmt),
        money(row.payable),
        money(row.paid),
        money(row.outstanding),
      ]),
      [
        `Subtotal — ${group.monthLabel}`,
        '',
        '',
        '',
        money(group.subtotals.chitAmt),
        '',
        money(group.subtotals.payable),
        '',
        money(group.subtotals.outstanding),
      ],
    ]),
    footer: [
      'Grand Total',
      '',
      '',
      '',
      money(totals.chitAmt),
      '',
      money(totals.payable),
      '',
      money(totals.outstanding),
    ],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Bid Payable Outstanding"
        description="Prize money still payable to bidders, grouped by auction month."
        icon={CalendarClock}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and as-on date, then generate the outstanding report."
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
              <span className="text-danger">*</span> As on Date
            </label>
            <input
              type="date"
              className="form-control"
              value={asOnDate}
              onChange={(e) => setAsOnDate(e.target.value)}
            />
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rowCount > 0}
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
          title="Bid Payable Outstanding"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · As on {formatDate(asOnDate)}
            </>
          }
          icon={WalletCards}
        >
          {!loading && rowCount > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Months" value={groups.length} />
              <ReportStat label="Bidders" value={rowCount} />
              <ReportStat label="Chit Amount" value={money(totals.chitAmt)} />
              <ReportStat label="Payable" value={money(totals.payable)} tone="primary" />
              <ReportStat label="Outstanding" value={money(totals.outstanding)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Subscriber</th>
                  <th>Chit Reference</th>
                  <th>Auction Date</th>
                  <th className="text-end">Chit Amt</th>
                  <th className="text-end">Bid Amt</th>
                  <th className="text-end">Payable</th>
                  <th className="text-end">Paid</th>
                  <th className="text-end">Outstanding</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={9}
                  loading={loading}
                  empty={rowCount === 0}
                  emptyText="No bid payable outstanding as on the selected date."
                />
                {!loading &&
                  groups.flatMap((group) => [
                    <tr key={`month-${group.monthLabel}`}>
                      <td colSpan={9} className="fw-semibold text-primary">
                        {group.monthLabel}
                        <span className="rpt-pill ms-2">{group.rows.length} bidders</span>
                      </td>
                    </tr>,
                    ...group.rows.map((row, idx) => (
                      <tr key={`${group.monthLabel}-${row.chitReference}-${idx}`}>
                        <td className="text-end">{idx + 1}</td>
                        <td>{row.subscriberName}</td>
                        <td className="fw-semibold">{row.chitReference}</td>
                        <td>{formatDate(row.auctionDate)}</td>
                        <td className="text-end">{money(row.chitAmt)}</td>
                        <td className="text-end">{money(row.bidAmt)}</td>
                        <td className="text-end">{money(row.payable)}</td>
                        <td className="text-end">{money(row.paid)}</td>
                        <td className="text-end fw-semibold">{money(row.outstanding)}</td>
                      </tr>
                    )),
                    <tr key={`sub-${group.monthLabel}`} className="rpt-row-total">
                      <td colSpan={4}>Subtotal — {group.monthLabel}</td>
                      <td className="text-end">{money(group.subtotals.chitAmt)}</td>
                      <td />
                      <td className="text-end">{money(group.subtotals.payable)}</td>
                      <td />
                      <td className="text-end">{money(group.subtotals.outstanding)}</td>
                    </tr>,
                  ])}
              </tbody>
              {!loading && rowCount > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={4}>Grand Total</td>
                    <td className="text-end">{money(totals.chitAmt)}</td>
                    <td />
                    <td className="text-end">{money(totals.payable)}</td>
                    <td />
                    <td className="text-end">{money(totals.outstanding)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and as-on date above, then click Generate to view the bid payable outstanding." />
      )}
    </div>
  );
}
