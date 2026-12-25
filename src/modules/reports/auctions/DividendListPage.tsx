/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the dividend list page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeIndianRupee, Coins, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type DividendListRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/dividend-list';

/*
 * This function is used to define the sum type.
*/
const sum = (rows: DividendListRow[], key: 'chitAmt' | 'instDvnd' | 'netAmount' | 'currentBid') =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);

/*
 * This function is used to define the DividendListPage type.
*/
export default function DividendListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [month, setMonth] = useState('February');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [reportOrder, setReportOrder] = useState('Chit Amount');
  const [rows, setRows] = useState<DividendListRow[]>([]);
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

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.dividendList({
        branchId: Number(branchId),
        month,
        year,
        reportOrder,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate dividend list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Dividend List for ${month} ${year}`,
    fileName: `dividend-list-${branchName || branchId}-${month}-${year}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Month', `${month} ${year}`],
      ['Order', reportOrder],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Group' },
      { header: 'Run Ins', align: 'right' },
      { header: 'Chit Amt', align: 'right' },
      { header: 'Gross Inst', align: 'right' },
      { header: 'Inst Dividend', align: 'right' },
      { header: 'Net Amount', align: 'right' },
      { header: 'Current Bid', align: 'right' },
      { header: 'Cum Dividend', align: 'right' },
      { header: 'Cum Subscription', align: 'right' },
      { header: 'Auction Time' },
    ],
    rows: rows.map((row) => [
      row.sno,
      row.groupName,
      row.runIns,
      money(row.chitAmt),
      money(row.grossInst),
      money(row.instDvnd),
      money(row.netAmount),
      money(row.currentBid),
      money(row.cumDividend),
      money(row.cumSubscription),
      row.auctionTime,
    ]),
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Dividend List"
        description="Month-wise dividend and net installment payable for each running group."
        icon={BadgeIndianRupee}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, month and order, then generate the list."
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
            <label className="form-label small mb-1">Month</label>
            <select className="form-select" value={month} onChange={(e) => setMonth(e.target.value)}>
              {(lookups?.months ?? []).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Year</label>
            <select className="form-select" value={year} onChange={(e) => setYear(e.target.value)}>
              {(lookups?.years ?? []).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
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
          title={`Dividend List for ${month} ${year}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {reportOrder} order
            </>
          }
          icon={Coins}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Groups" value={rows.length} />
              <ReportStat label="Chit Value" value={money(sum(rows, 'chitAmt'))} />
              <ReportStat label="Current Bids" value={money(sum(rows, 'currentBid'))} tone="warning" />
              <ReportStat label="Dividend" value={money(sum(rows, 'instDvnd'))} tone="success" />
              <ReportStat label="Net Payable" value={money(sum(rows, 'netAmount'))} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Group</th>
                  <th className="text-end">Run Ins</th>
                  <th className="text-end">Chit Amt</th>
                  <th className="text-end">Gross Inst</th>
                  <th className="text-end">Inst Dividend</th>
                  <th className="text-end">Net Amount</th>
                  <th className="text-end">Current Bid</th>
                  <th className="text-end">Cum Dividend</th>
                  <th className="text-end">Cum Subscription</th>
                  <th>Auction Time</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No dividends found for the selected month."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.groupName}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.groupName}</td>
                      <td className="text-end">{row.runIns}</td>
                      <td className="text-end">{money(row.chitAmt)}</td>
                      <td className="text-end">{money(row.grossInst)}</td>
                      <td className="text-end">
                        <span className="rpt-pill rpt-pill--success">{money(row.instDvnd)}</span>
                      </td>
                      <td className="text-end fw-semibold">{money(row.netAmount)}</td>
                      <td className="text-end">{money(row.currentBid)}</td>
                      <td className="text-end">{money(row.cumDividend)}</td>
                      <td className="text-end">{money(row.cumSubscription)}</td>
                      <td>{row.auctionTime || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and month above, then click Generate to view the dividend list." />
      )}
    </div>
  );
}
