/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sb list page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal, Trophy, UserCheck } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type SbListRow,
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
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/sb-list';

/*
 * This function is used to define the SbListPage type.
*/
export default function SbListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [month, setMonth] = useState('February');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [reportOrder, setReportOrder] = useState('Chit Amount');
  const [auctionDate, setAuctionDate] = useState('');
  const [rows, setRows] = useState<SbListRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.years[0]) setYear(data.years[0]);
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const totalChit = useMemo(() => rows.reduce((n, r) => n + Number(r.chitAmount || 0), 0), [rows]);
  const totalBid = useMemo(() => rows.reduce((n, r) => n + Number(r.bidAmount || 0), 0), [rows]);
  const totalDividend = useMemo(
    () => rows.reduce((n, r) => n + Number(r.dividend || 0), 0),
    [rows]
  );
  const periodLabel = auctionDate ? `Auction date ${formatDate(auctionDate)}` : `${month} ${year}`;

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.sbList({
        branchId: Number(branchId),
        month: auctionDate ? undefined : month,
        year: auctionDate ? undefined : year,
        reportOrder,
        auctionDate: auctionDate || undefined,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate SB list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'S.B List — Successful Bidders (Unpaid)',
    fileName: `sb-list-${branchName || branchId}-${auctionDate || `${month}-${year}`}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Period', periodLabel],
      ['Order', reportOrder],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Chit Ref' },
      { header: 'Chit Amount', align: 'right' },
      { header: 'Auction Day' },
      { header: 'Auc. Time' },
      { header: 'Auc. No' },
      { header: 'Bid Amount', align: 'right' },
      { header: 'Subscriber' },
      { header: 'Comm. Date' },
      { header: 'ByLaw No' },
      { header: 'Inst No' },
      { header: 'Dividend', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      row.chitRef,
      money(row.chitAmount),
      row.auctionDay,
      row.aucTime,
      row.aucNo,
      money(row.bidAmount),
      row.subscriberName,
      formatDate(row.commDate),
      row.byeLawNo,
      row.instNo,
      money(row.dividend),
    ]),
    footer: ['Total', '', money(totalChit), '', '', '', money(totalBid), '', '', '', '', money(totalDividend)],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="S.B List"
        description="Successful bidders whose prize money is yet to be paid."
        icon={Trophy}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and month, or pick a specific auction date."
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
            <label className="form-label small mb-1">Month &amp; Year</label>
            <div className="d-flex gap-2">
              <select
                className="form-select"
                value={month}
                disabled={Boolean(auctionDate)}
                onChange={(e) => setMonth(e.target.value)}
              >
                {(lookups?.months ?? []).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={year}
                disabled={Boolean(auctionDate)}
                onChange={(e) => setYear(e.target.value)}
              >
                {(lookups?.years ?? []).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Report Order</label>
            <select
              className="form-select"
              value={reportOrder}
              onChange={(e) => setReportOrder(e.target.value)}
            >
              {(lookups?.reportOrders ?? ['Chit Amount']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Auction Date</label>
            <input
              type="date"
              className="form-control"
              value={auctionDate}
              onChange={(e) => setAuctionDate(e.target.value)}
            />
            <div className="form-text">Leave blank to use month &amp; year</div>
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
          title="Successful Bidders (Unpaid)"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {periodLabel} · {reportOrder} order
            </>
          }
          icon={UserCheck}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Bidders" value={rows.length} />
              <ReportStat label="Chit Value" value={money(totalChit)} />
              <ReportStat label="Bid Amount" value={money(totalBid)} tone="warning" />
              <ReportStat label="Dividend" value={money(totalDividend)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Chit Ref</th>
                  <th className="text-end">Chit Amount</th>
                  <th>Auction Day</th>
                  <th>Auc. Time</th>
                  <th>Auc. No</th>
                  <th className="text-end">Bid Amount</th>
                  <th>Subscriber</th>
                  <th>Comm. Date</th>
                  <th>ByLaw No</th>
                  <th>Inst No</th>
                  <th className="text-end">Dividend</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={12}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No unpaid successful bidders for the selected period."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.chitRef}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.chitRef}</td>
                      <td className="text-end">{money(row.chitAmount)}</td>
                      <td>{row.auctionDay || '—'}</td>
                      <td>{row.aucTime || '—'}</td>
                      <td>{row.aucNo}</td>
                      <td className="text-end">{money(row.bidAmount)}</td>
                      <td>{row.subscriberName}</td>
                      <td>{formatDate(row.commDate)}</td>
                      <td>{row.byeLawNo}</td>
                      <td>{row.instNo}</td>
                      <td className="text-end">{money(row.dividend)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total</td>
                    <td className="text-end">{money(totalChit)}</td>
                    <td colSpan={3} />
                    <td className="text-end">{money(totalBid)}</td>
                    <td colSpan={4} />
                    <td className="text-end">{money(totalDividend)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the S.B list." />
      )}
    </div>
  );
}
