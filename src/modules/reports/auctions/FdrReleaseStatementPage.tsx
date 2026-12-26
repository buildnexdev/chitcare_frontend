/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the fdr release statement page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, ReceiptText, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type FdrReleaseRow,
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

const PAGE_PATH = '/reports/auctions/fdr-release-statement';

/*
 * This function is used to define the FdrReleaseStatementPage type.
*/
export default function FdrReleaseStatementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [rows, setRows] = useState<FdrReleaseRow[]>([]);
  const [totals, setTotals] = useState({ bidAmount: 0, bidPayable: 0 });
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
    () => branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode ?? '',
    [branchGroups, groupId]
  );
  const released = useMemo(() => rows.filter((r) => Boolean(r.chequeNumber)).length, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId) {
      setError('Branch and Group are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.fdrReleaseStatement({
        branchId: Number(branchId),
        groupId: Number(groupId),
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate FDR release statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'F.D.R Release Statement',
    fileName: `fdr-release-statement-${groupCode || groupId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Group', groupCode || '—'],
    ],
    columns: [
      { header: 'Auction Date' },
      { header: 'Auction No' },
      { header: 'Subscriber' },
      { header: 'Chit No' },
      { header: 'Bid Amount', align: 'right' },
      { header: 'Bid Payable', align: 'right' },
      { header: 'Cheque No' },
      { header: 'Cheque Date' },
      { header: 'Bank' },
      { header: 'MF Date' },
    ],
    rows: rows.map((row) => [
      formatDate(row.auctionDate),
      row.auctionNo || '',
      row.subscriberName,
      row.chitNo,
      money(row.bidAmount),
      money(row.bidPayable),
      row.chequeNumber || '',
      formatDate(row.chequeDate),
      row.bank || '',
      formatDate(row.mfDate),
    ]),
    footer: ['Total', '', '', '', money(totals.bidAmount), money(totals.bidPayable), '', '', '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="F.D.R Release Statement"
        description="Prize money released against fixed deposit receipts, with cheque details."
        icon={Landmark}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and group, then generate the statement."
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
              <span className="text-danger">*</span> Group
            </label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">Select group</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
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
          title="F.D.R Release Statement"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Group <strong>{groupCode || '—'}</strong>
            </>
          }
          icon={ReceiptText}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Auctions" value={rows.length} />
              <ReportStat label="Cheques Issued" value={released} tone="success" />
              <ReportStat label="Bid Amount" value={money(totals.bidAmount)} tone="warning" />
              <ReportStat label="Bid Payable" value={money(totals.bidPayable)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Auction Date</th>
                  <th>Auction No</th>
                  <th>Subscriber</th>
                  <th>Chit No</th>
                  <th className="text-end">Bid Amount</th>
                  <th className="text-end">Bid Payable</th>
                  <th>Cheque No</th>
                  <th>Cheque Date</th>
                  <th>Bank</th>
                  <th>MF Date</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No auctions found for the selected group."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.auctionNo}-${row.chitNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{formatDate(row.auctionDate)}</td>
                      <td>{row.auctionNo || '—'}</td>
                      <td>{row.subscriberName}</td>
                      <td className="fw-semibold">{row.chitNo}</td>
                      <td className="text-end">{money(row.bidAmount)}</td>
                      <td className="text-end fw-semibold">{money(row.bidPayable)}</td>
                      <td>
                        {row.chequeNumber || <span className="rpt-pill rpt-pill--warning">Pending</span>}
                      </td>
                      <td>{formatDate(row.chequeDate)}</td>
                      <td>{row.bank || '—'}</td>
                      <td>{formatDate(row.mfDate)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(totals.bidAmount)}</td>
                    <td className="text-end">{money(totals.bidPayable)}</td>
                    <td colSpan={5} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and group above, then click Generate to view the F.D.R release statement." />
      )}
    </div>
  );
}
