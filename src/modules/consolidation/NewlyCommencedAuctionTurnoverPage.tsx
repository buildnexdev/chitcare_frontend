/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the newly commenced auction turnover page for the consolidation.
 */
import { useState } from 'react';
import { Gavel, Rocket } from 'lucide-react';
import { consolidationReportApi, type AuctionTurnoverResult } from '../../services/consolidationReportService';
import type { ReportExportInput } from '../reports/enrollments/reportExport';
import { formatDate, money, ReportStat, ReportTableState, todayIso } from '../reports/enrollments/reportShared';
import {
  AllBranchesToggle,
  BranchField,
  ConsolidationReportFrame,
  DateField,
  useBranchScope,
  useReportRunner,
} from './consolidationShared';

const PAGE_PATH = '/consolidation/newly-commenced-auction-turnover';

/*
 * This function is used to define the startOfYearIso type.
*/
const startOfYearIso = () => `${new Date().getFullYear()}-01-01`;

/*
 * This function is used to define the NewlyCommencedAuctionTurnoverPage type.
*/
export default function NewlyCommencedAuctionTurnoverPage() {
  const scope = useBranchScope();
  const [fromDate, setFromDate] = useState(startOfYearIso());
  const [toDate, setToDate] = useState(todayIso());
  const report = useReportRunner<AuctionTurnoverResult>('Unable to generate auction turnover.');

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;

  const generate = () =>
    void report.run(
      scope.validate() ?? (fromDate > toDate ? 'From date must be on or before To date.' : null),
      () => consolidationReportApi.auctionTurnover({ ...scope.params(), fromDate, toDate })
    );

  const exportInput = (): ReportExportInput => ({
    title: 'Newly Commenced Auction Turnover',
    fileName: `newly-commenced-auction-turnover-${fromDate}-to-${toDate}`,
    orientation: 'landscape',
    meta: [
      ['Branch', scope.branchName || '—'],
      ['Commenced', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Group' },
      { header: 'Commenced' },
      { header: 'Chit Value', align: 'right' },
      { header: 'Enrolled', align: 'right' },
      { header: 'Auctions', align: 'right' },
      { header: 'Last Auction' },
      { header: 'Turnover', align: 'right' },
      { header: 'Bid Discount', align: 'right' },
      { header: 'Commission', align: 'right' },
      { header: 'Dividend', align: 'right' },
      { header: 'Prize Paid', align: 'right' },
    ],
    rows: rows.map((r) => [
      r.sno,
      r.groupCode,
      formatDate(r.commencementDate),
      money(r.chitValue),
      `${r.enrolled}/${r.members}`,
      `${r.auctions}/${r.duration}`,
      formatDate(r.lastAuction),
      money(r.turnover),
      money(r.bidAmount),
      money(r.commission),
      money(r.dividend),
      money(r.prizePaid),
    ]),
    footer: totals
      ? [
          'Total',
          '',
          '',
          money(totals.chitValue),
          totals.enrolled,
          totals.auctions,
          '',
          money(totals.turnover),
          money(totals.bidAmount),
          money(totals.commission),
          money(totals.dividend),
          money(totals.prizePaid),
        ]
      : undefined,
  });

  return (
    <ConsolidationReportFrame
      path={PAGE_PATH}
      title="Newly Commenced Auction Turnover"
      description="Groups commenced in the period, with the auctions held in them and the turnover they generated."
      icon={Rocket}
      filtersSubtitle="Choose the branch and the commencement period."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} />
          <DateField label="Commenced From" value={fromDate} onChange={setFromDate} required />
          <DateField label="Commenced To" value={toDate} onChange={setToDate} required />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id="ncatAllBranches" />
            </div>
          </div>
        </div>
      }
      error={report.error}
      loading={report.loading}
      generated={report.generated}
      hasRows={hasRows}
      onGenerate={generate}
      exportInput={exportInput}
      resultTitle="Auction Turnover"
      resultIcon={Gavel}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · Commenced {formatDate(fromDate)} to{' '}
          {formatDate(toDate)}
        </>
      }
      company={report.result?.company ?? null}
      placeholder="Select the branch and commencement period above, then click Generate to view the auction turnover."
      stats={
        totals ? (
          <>
            <ReportStat label="New Groups" value={rows.length} />
            <ReportStat label="Auctions Held" value={totals.auctions} />
            <ReportStat label="Turnover" value={money(totals.turnover)} tone="primary" />
            <ReportStat label="Commission" value={money(totals.commission)} tone="success" />
            <ReportStat label="Prize Paid" value={money(totals.prizePaid)} tone="warning" />
          </>
        ) : null
      }
    >
      <div className="rpt-table-wrap">
        <table className="table rpt-table align-middle text-nowrap">
          <thead>
            <tr>
              <th style={{ width: 60 }}>S.No</th>
              <th>Group</th>
              <th>Commenced</th>
              <th className="text-end">Chit Value</th>
              <th className="text-end">Enrolled</th>
              <th className="text-end">Auctions</th>
              <th>Last Auction</th>
              <th className="text-end">Turnover</th>
              <th className="text-end">Bid Discount</th>
              <th className="text-end">Commission</th>
              <th className="text-end">Dividend</th>
              <th className="text-end">Prize Paid</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={12}
              loading={report.loading}
              empty={!hasRows}
              emptyText="No groups commenced in the selected period."
            />
            {!report.loading &&
              rows.map((r) => (
                <tr key={r.groupId}>
                  <td>{r.sno}</td>
                  <td>
                    <div className="fw-semibold">{r.groupCode}</div>
                    <div className="small text-muted">
                      {r.groupName}
                      {scope.allBranches && r.branchName ? ` · ${r.branchName}` : ''}
                    </div>
                  </td>
                  <td>{formatDate(r.commencementDate)}</td>
                  <td className="text-end">{money(r.chitValue)}</td>
                  <td className="text-end">
                    <span className={r.enrolled < r.members ? 'rpt-pill rpt-pill--warning' : 'rpt-pill rpt-pill--success'}>
                      {r.enrolled}/{r.members}
                    </span>
                  </td>
                  <td className="text-end">
                    {r.auctions}/{r.duration}
                  </td>
                  <td>{formatDate(r.lastAuction)}</td>
                  <td className="text-end fw-semibold">{money(r.turnover)}</td>
                  <td className="text-end">{money(r.bidAmount)}</td>
                  <td className="text-end">{money(r.commission)}</td>
                  <td className="text-end">{money(r.dividend)}</td>
                  <td className="text-end">{money(r.prizePaid)}</td>
                </tr>
              ))}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td colSpan={3}>Total</td>
                <td className="text-end">{money(totals.chitValue)}</td>
                <td className="text-end">{totals.enrolled}</td>
                <td className="text-end">{totals.auctions}</td>
                <td />
                <td className="text-end">{money(totals.turnover)}</td>
                <td className="text-end">{money(totals.bidAmount)}</td>
                <td className="text-end">{money(totals.commission)}</td>
                <td className="text-end">{money(totals.dividend)}</td>
                <td className="text-end">{money(totals.prizePaid)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </ConsolidationReportFrame>
  );
}
