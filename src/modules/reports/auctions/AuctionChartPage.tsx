/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auction chart page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, ChartColumn, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionChartRow,
  type AuctionReportLookups,
} from '../../../services/auctionReportService';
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

const PAGE_PATH = '/reports/auctions/auction-chart';

/*
 * This function is used to define the AuctionChartPage type.
*/
export default function AuctionChartPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [auctionDay, setAuctionDay] = useState('Sunday');
  const [weekNo, setWeekNo] = useState('4');
  const [rows, setRows] = useState<AuctionChartRow[]>([]);
  const [totals, setTotals] = useState({
    chitAmount: 0,
    lmBid: 0,
    cmBid: 0,
    dividend: 0,
    instAmt: 0,
  });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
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
  const dayLabel = `${auctionDay || 'All days'} · Week ${weekNo}`;

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.auctionChart({
        branchId: Number(branchId),
        date,
        auctionDay,
        weekNo: Number(weekNo) || undefined,
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate auction chart.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Auction Chart — ${formatDate(date)}`,
    fileName: `auction-chart-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
      ['Auction Day', dayLabel],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Group' },
      { header: 'Chit Amount', align: 'right' },
      { header: 'Auction Time' },
      { header: 'Auc. No' },
      { header: 'LM Bid', align: 'right' },
      { header: 'Eligible Members' },
      { header: 'CM Bid', align: 'right' },
      { header: 'S. Bidder' },
      { header: 'Dividend', align: 'right' },
      { header: 'Inst. Amt', align: 'right' },
      { header: 'Remarks' },
    ],
    rows: rows.map((row) => [
      row.sno,
      row.groupName,
      money(row.chitAmount),
      row.auctionTime,
      row.aucNo || '',
      money(row.lmBid),
      row.eligibleMembers,
      money(row.cmBid),
      row.sBidder || '',
      money(row.dividend),
      money(row.instAmt),
      row.remarks || '',
    ]),
    footer: [
      'Total',
      '',
      money(totals.chitAmount),
      '',
      '',
      money(totals.lmBid),
      '',
      money(totals.cmBid),
      '',
      money(totals.dividend),
      money(totals.instAmt),
      '',
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Auction Chart"
        description="Day-wise auction schedule with last and current month bids."
        icon={ChartColumn}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, date and auction day, then generate the chart."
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
            <label className="form-label small mb-1">Date</label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Auction Day</label>
            <select
              className="form-select"
              value={auctionDay}
              onChange={(e) => setAuctionDay(e.target.value)}
            >
              <option value="">All days</option>
              {(lookups?.weekDays ?? []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Week No.</label>
            <select className="form-select" value={weekNo} onChange={(e) => setWeekNo(e.target.value)}>
              {(lookups?.weekNos ?? ['1', '2', '3', '4', '5']).map((w) => (
                <option key={w} value={w}>
                  Week {w}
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
          title={`Auction Chart — ${formatDate(date)}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dayLabel}
            </>
          }
          icon={CalendarClock}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Groups" value={rows.length} />
              <ReportStat label="Chit Value" value={money(totals.chitAmount)} />
              <ReportStat label="Current Bids" value={money(totals.cmBid)} tone="warning" />
              <ReportStat label="Dividend" value={money(totals.dividend)} tone="success" />
              <ReportStat label="Inst. Amount" value={money(totals.instAmt)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Group</th>
                  <th className="text-end">Chit Amount</th>
                  <th>Auction Time</th>
                  <th>Auc. No</th>
                  <th className="text-end">LM Bid</th>
                  <th>Eligible Members</th>
                  <th className="text-end">CM Bid</th>
                  <th>S. Bidder</th>
                  <th className="text-end">Dividend</th>
                  <th className="text-end">Inst. Amt</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={12}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No auctions scheduled for the selected day."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.groupName}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.groupName}</td>
                      <td className="text-end">{money(row.chitAmount)}</td>
                      <td>{row.auctionTime || '—'}</td>
                      <td>{row.aucNo || '—'}</td>
                      <td className="text-end">{money(row.lmBid)}</td>
                      <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>{row.eligibleMembers}</td>
                      <td className="text-end">{money(row.cmBid)}</td>
                      <td>{row.sBidder || '—'}</td>
                      <td className="text-end">{money(row.dividend)}</td>
                      <td className="text-end fw-semibold">{money(row.instAmt)}</td>
                      <td>{row.remarks || ''}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total</td>
                    <td className="text-end">{money(totals.chitAmount)}</td>
                    <td colSpan={2} />
                    <td className="text-end">{money(totals.lmBid)}</td>
                    <td />
                    <td className="text-end">{money(totals.cmBid)}</td>
                    <td />
                    <td className="text-end">{money(totals.dividend)}</td>
                    <td className="text-end">{money(totals.instAmt)}</td>
                    <td />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, date and auction day above, then click Generate to view the auction chart." />
      )}
    </div>
  );
}
