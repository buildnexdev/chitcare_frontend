/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the consolidation collection report page.
 */
import { useState } from 'react';
import { HandCoins, Wallet } from 'lucide-react';
import { consolidationReportApi, type CollectionResult } from '../../services/consolidationReportService';
import type { ReportExportInput } from '../reports/enrollments/reportExport';
import { formatDate, money, ReportStat, ReportTableState, todayIso } from '../reports/enrollments/reportShared';
import {
  AllBranchesToggle,
  BranchField,
  ConsolidationReportFrame,
  DateField,
  firstOfMonthIso,
  useBranchScope,
  useReportRunner,
} from './consolidationShared';

const PAGE_PATH = '/consolidation/collection-report';

/*
 * This function is used to define the ConsolidationCollectionReportPage type.
*/
export default function ConsolidationCollectionReportPage() {
  const scope = useBranchScope();
  const [fromDate, setFromDate] = useState(firstOfMonthIso());
  const [toDate, setToDate] = useState(todayIso());
  const report = useReportRunner<CollectionResult>('Unable to generate collection report.');

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;

  const generate = () =>
    void report.run(
      scope.validate() ?? (fromDate && toDate && fromDate > toDate ? 'From date must be on or before To date.' : null),
      () => consolidationReportApi.collection({ ...scope.params(), fromDate, toDate })
    );

  const exportInput = (): ReportExportInput => ({
    title: 'Collection Report',
    fileName: `consolidation-collection-${fromDate}-to-${toDate}`,
    orientation: 'landscape',
    meta: [
      ['Branch', scope.branchName || '—'],
      ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Group' },
      { header: 'Receipts', align: 'right' },
      { header: 'Tickets Paid', align: 'right' },
      { header: 'Cash', align: 'right' },
      { header: 'Cheque', align: 'right' },
      { header: 'Online', align: 'right' },
      { header: 'Charges incl.', align: 'right' },
      { header: 'Total', align: 'right' },
    ],
    rows: rows.map((r) => [
      r.sno,
      r.groupCode,
      r.receipts,
      r.ticketsPaid,
      money(r.cash),
      money(r.cheque),
      money(r.online),
      money(r.charges),
      money(r.total),
    ]),
    footer: totals
      ? [
          'Total',
          '',
          totals.receipts,
          totals.ticketsPaid,
          money(totals.cash),
          money(totals.cheque),
          money(totals.online),
          money(totals.charges),
          money(totals.total),
        ]
      : undefined,
  });

  return (
    <ConsolidationReportFrame
      path={PAGE_PATH}
      title="Collection Report"
      description="Group wise collections for a period, split into cash, cheque and online receipts."
      icon={HandCoins}
      filtersSubtitle="Choose the branch and the collection period."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} />
          <DateField label="From Date" value={fromDate} onChange={setFromDate} required />
          <DateField label="To Date" value={toDate} onChange={setToDate} required />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id="ccrAllBranches" />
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
      resultTitle="Group Wise Collections"
      resultIcon={Wallet}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · {formatDate(fromDate)} to {formatDate(toDate)}
        </>
      }
      company={report.result?.company ?? null}
      placeholder="Select the branch and period above, then click Generate to view group wise collections."
      stats={
        totals ? (
          <>
            <ReportStat label="Receipts" value={totals.receipts} />
            <ReportStat label="Cash" value={money(totals.cash)} tone="success" />
            <ReportStat label="Cheque" value={money(totals.cheque)} tone="warning" />
            <ReportStat label="Online" value={money(totals.online)} />
            <ReportStat label="Total Collection" value={money(totals.total)} tone="primary" />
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
              <th className="text-end">Receipts</th>
              <th className="text-end">Tickets Paid</th>
              <th className="text-end">Cash</th>
              <th className="text-end">Cheque</th>
              <th className="text-end">Online</th>
              <th className="text-end" title="Penalty and other charges included in the total">
                Charges incl.
              </th>
              <th className="text-end">Total</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={9}
              loading={report.loading}
              empty={!hasRows}
              emptyText="No collections in the selected period."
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
                  <td className="text-end">{r.receipts}</td>
                  <td className="text-end">{r.ticketsPaid}</td>
                  <td className="text-end">{money(r.cash)}</td>
                  <td className="text-end">{money(r.cheque)}</td>
                  <td className="text-end">{money(r.online)}</td>
                  <td className="text-end text-muted">{money(r.charges)}</td>
                  <td className="text-end fw-semibold">{money(r.total)}</td>
                </tr>
              ))}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td colSpan={2}>Total</td>
                <td className="text-end">{totals.receipts}</td>
                <td className="text-end">{totals.ticketsPaid}</td>
                <td className="text-end">{money(totals.cash)}</td>
                <td className="text-end">{money(totals.cheque)}</td>
                <td className="text-end">{money(totals.online)}</td>
                <td className="text-end">{money(totals.charges)}</td>
                <td className="text-end">{money(totals.total)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </ConsolidationReportFrame>
  );
}
