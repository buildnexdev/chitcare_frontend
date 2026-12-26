/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise dividend list2 page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coins, Layers, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type GroupWiseDividend2Row,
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

const PAGE_PATH = '/reports/auctions/group-wise-dividend-list-2';

/*
 * This function is used to define the GroupWiseDividendList2Page type.
*/
export default function GroupWiseDividendList2Page() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [rows, setRows] = useState<GroupWiseDividend2Row[]>([]);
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
  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          chitAmt: acc.chitAmt + Number(r.chitAmt || 0),
          auctionAmt: acc.auctionAmt + Number(r.auctionAmt || 0),
          commission: acc.commission + Number(r.commission || 0),
          dividend: acc.dividend + Number(r.dividend || 0),
        }),
        { chitAmt: 0, auctionAmt: 0, commission: 0, dividend: 0 }
      ),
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
      const result = await auctionReportApi.groupWiseDividend2({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate group wise dividend list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Dividend List II',
    fileName: `group-wise-dividend-list-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Group', groupCode],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Date' },
      { header: 'Auction No' },
      { header: 'Customer' },
      { header: 'Group' },
      { header: 'Ticket No' },
      { header: 'Chit Amt', align: 'right' },
      { header: 'Auction Amt', align: 'right' },
      { header: 'Commission', align: 'right' },
      { header: 'Dividend', align: 'right' },
    ],
    rows: rows.map((row) => [
      formatDate(row.date),
      row.acnNo,
      row.custName,
      row.group,
      row.tktNo,
      money(row.chitAmt),
      money(row.auctionAmt),
      money(row.commission),
      money(row.dividend),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      money(totals.chitAmt),
      money(totals.auctionAmt),
      money(totals.commission),
      money(totals.dividend),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Group Wise Dividend List 2"
        description="Auction-wise commission and dividend for each group."
        icon={Layers}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and period, then generate the list."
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
            <label className="form-label small mb-1">Group</label>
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
              {(lookups?.dateRanges ?? ['All']).map((item) => (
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
          title="Group Wise Dividend List"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {groupCode} · {dateRange}
            </>
          }
          icon={Coins}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Auctions" value={rows.length} />
              <ReportStat label="Auction Amount" value={money(totals.auctionAmt)} tone="warning" />
              <ReportStat label="Commission" value={money(totals.commission)} tone="primary" />
              <ReportStat label="Dividend" value={money(totals.dividend)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Date</th>
                  <th>Auction No</th>
                  <th>Customer</th>
                  <th>Group</th>
                  <th>Ticket No</th>
                  <th className="text-end">Chit Amt</th>
                  <th className="text-end">Auction Amt</th>
                  <th className="text-end">Commission</th>
                  <th className="text-end">Dividend</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No auctions found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.group}-${row.acnNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.date)}</td>
                      <td>{row.acnNo}</td>
                      <td>{row.custName}</td>
                      <td className="fw-semibold">{row.group}</td>
                      <td>{row.tktNo}</td>
                      <td className="text-end">{money(row.chitAmt)}</td>
                      <td className="text-end">{money(row.auctionAmt)}</td>
                      <td className="text-end">{money(row.commission)}</td>
                      <td className="text-end fw-semibold">{money(row.dividend)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={6}>Total</td>
                    <td className="text-end">{money(totals.chitAmt)}</td>
                    <td className="text-end">{money(totals.auctionAmt)}</td>
                    <td className="text-end">{money(totals.commission)}</td>
                    <td className="text-end">{money(totals.dividend)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the group wise dividend list." />
      )}
    </div>
  );
}
