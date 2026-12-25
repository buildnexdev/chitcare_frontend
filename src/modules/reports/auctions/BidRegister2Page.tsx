/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid register2 page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Gavel, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type BidRegister2Row,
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

const PAGE_PATH = '/reports/auctions/bid-register-2';

/*
 * This function is used to define the BidRegister2Page type.
*/
export default function BidRegister2Page() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<BidRegister2Row[]>([]);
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

  useEffect(() => {
    if (!branchId) return;
    void auctionReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const groupCode = useMemo(
    () => branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode ?? 'All groups',
    [branchGroups, groupId]
  );
  const totalBid = useMemo(() => rows.reduce((n, r) => n + Number(r.bidAmt || 0), 0), [rows]);
  const totalPayable = useMemo(
    () => rows.reduce((n, r) => n + Number(r.bidPayable || 0), 0),
    [rows]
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
      const result = await auctionReportApi.bidRegister2({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bid register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Bids Register II',
    fileName: `bid-register-2-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Group', groupCode],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Auction No' },
      { header: 'Subscriber' },
      { header: 'Chit Reference' },
      { header: 'R.Inst', align: 'right' },
      { header: 'Auction Date' },
      { header: 'Bid Amt', align: 'right' },
      { header: 'Bid Payable', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      row.auctionNo,
      row.subscriberName,
      row.chitReference,
      row.runInst,
      formatDate(row.auctionDate),
      money(row.bidAmt),
      money(row.bidPayable),
    ]),
    footer: ['Total', '', '', '', '', '', money(totalBid), money(totalPayable)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Bid Register 2"
        description="Successful bids with auction number, bid amount and payable amount."
        icon={BookOpen}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and period, then generate the register."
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
            <label className="form-label small mb-1">Chit Group</label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">All groups</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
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
          title="Bids Register II"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {groupCode} · {dateRange}
            </>
          }
          icon={Gavel}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Bids" value={rows.length} />
              <ReportStat label="Total Bid Amount" value={money(totalBid)} tone="warning" />
              <ReportStat label="Total Bid Payable" value={money(totalPayable)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Auction No</th>
                  <th>Subscriber</th>
                  <th>Chit Reference</th>
                  <th className="text-end">R.Inst</th>
                  <th>Auction Date</th>
                  <th className="text-end">Bid Amt</th>
                  <th className="text-end">Bid Payable</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={8}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No bids found for the selected filters."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.chitReference}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.auctionNo}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.chitReference}</td>
                      <td className="text-end">{row.runInst}</td>
                      <td>{formatDate(row.auctionDate)}</td>
                      <td className="text-end">{money(row.bidAmt)}</td>
                      <td className="text-end fw-semibold">{money(row.bidPayable)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totalBid)}</td>
                    <td className="text-end">{money(totalPayable)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the bid register." />
      )}
    </div>
  );
}
