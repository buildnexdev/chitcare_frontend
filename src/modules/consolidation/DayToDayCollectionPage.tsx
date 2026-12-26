/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the day to day collection page for the consolidation.
 */
import { useEffect, useState } from 'react';
import { CalendarDays, CalendarRange } from 'lucide-react';
import { consolidationReportApi, type DayToDayResult } from '../../services/consolidationReportService';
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

const PAGE_PATH = '/consolidation/day-to-day-collection';

/*
 * This function is used to define the weekday type.
*/
const weekday = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });

/*
 * This function is used to define the DayToDayCollectionPage type.
*/
export default function DayToDayCollectionPage() {
  const scope = useBranchScope();
  const [groupId, setGroupId] = useState('');
  const [fromDate, setFromDate] = useState(firstOfMonthIso());
  const [toDate, setToDate] = useState(todayIso());
  const report = useReportRunner<DayToDayResult>('Unable to generate day to day collection.');

  useEffect(() => {
    setGroupId('');
  }, [scope.branchId, scope.allBranches]);

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;
  const groupCode = scope.groups.find((g) => String(g.groupId) === groupId)?.groupCode ?? 'All groups';

  const generate = () =>
    void report.run(
      scope.validate() ?? (fromDate > toDate ? 'From date must be on or before To date.' : null),
      () =>
        consolidationReportApi.dayToDay({
          ...scope.params(),
          fromDate,
          toDate,
          groupId: groupId ? Number(groupId) : undefined,
        })
    );

  const exportInput = (): ReportExportInput => ({
    title: 'Day To Day Collection',
    fileName: `day-to-day-collection-${fromDate}-to-${toDate}`,
    meta: [
      ['Branch', scope.branchName || '—'],
      ['Group', groupCode],
      ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
    ],
    columns: [
      { header: 'Date' },
      { header: 'Receipts', align: 'right' },
      { header: 'Groups', align: 'right' },
      { header: 'Cash', align: 'right' },
      { header: 'Cheque', align: 'right' },
      { header: 'Online', align: 'right' },
      { header: 'Day Total', align: 'right' },
      { header: 'Cumulative', align: 'right' },
    ],
    rows: rows.map((r) => [
      `${formatDate(r.date)} ${weekday(r.date)}`,
      r.receipts,
      r.groupCount,
      money(r.cash),
      money(r.cheque),
      money(r.online),
      money(r.total),
      money(r.cumulative),
    ]),
    footer: totals
      ? ['Total', totals.receipts, '', money(totals.cash), money(totals.cheque), money(totals.online), money(totals.total), '']
      : undefined,
  });

  const peak = rows.reduce((max, r) => Math.max(max, r.total), 0);

  return (
    <ConsolidationReportFrame
      path={PAGE_PATH}
      title="Day To Day Collection"
      description="Collections received each day, with cash, cheque and online split and a running total."
      icon={CalendarDays}
      filtersSubtitle="Choose the branch, optionally one group, and the period."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} className="col-lg-3 col-md-6" />
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Group</label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">All groups</option>
              {scope.groups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <DateField label="From Date" value={fromDate} onChange={setFromDate} required className="col-lg-3 col-md-6" />
          <DateField label="To Date" value={toDate} onChange={setToDate} required className="col-lg-3 col-md-6" />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id="dtdAllBranches" />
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
      resultTitle="Daily Collections"
      resultIcon={CalendarRange}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · {groupCode} · {formatDate(fromDate)} to{' '}
          {formatDate(toDate)}
        </>
      }
      company={report.result?.company ?? null}
      placeholder="Select the branch and period above, then click Generate to view day to day collections."
      stats={
        totals ? (
          <>
            <ReportStat label="Collection Days" value={totals.days} />
            <ReportStat label="Receipts" value={totals.receipts} />
            <ReportStat label="Daily Average" value={money(totals.average)} tone="success" />
            <ReportStat label="Total Collection" value={money(totals.total)} tone="primary" />
          </>
        ) : null
      }
    >
      <div className="rpt-table-wrap">
        <table className="table rpt-table align-middle text-nowrap">
          <thead>
            <tr>
              <th className="is-center">S.No</th>
                  <th>Date</th>
              <th className="text-end">Receipts</th>
              <th className="text-end">Groups</th>
              <th className="text-end">Cash</th>
              <th className="text-end">Cheque</th>
              <th className="text-end">Online</th>
              <th className="text-end">Day Total</th>
              <th className="text-end">Cumulative</th>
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
              rows.map((r, index) => (
                <tr key={r.date}>
                      <td className="is-center">{index + 1}</td>
                  <td>
                    <span className="fw-semibold">{formatDate(r.date)}</span>
                    <span className="small text-muted ms-2">{weekday(r.date)}</span>
                  </td>
                  <td className="text-end">{r.receipts}</td>
                  <td className="text-end">{r.groupCount}</td>
                  <td className="text-end">{money(r.cash)}</td>
                  <td className="text-end">{money(r.cheque)}</td>
                  <td className="text-end">{money(r.online)}</td>
                  <td className="text-end">
                    {r.total === peak && rows.length > 1 ? (
                      <span className="rpt-pill rpt-pill--success" title="Highest collection day">
                        {money(r.total)}
                      </span>
                    ) : (
                      <span className="fw-semibold">{money(r.total)}</span>
                    )}
                  </td>
                  <td className="text-end text-muted">{money(r.cumulative)}</td>
                </tr>
              ))}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td></td>
                    <td>Total</td>
                <td className="text-end">{totals.receipts}</td>
                <td />
                <td className="text-end">{money(totals.cash)}</td>
                <td className="text-end">{money(totals.cheque)}</td>
                <td className="text-end">{money(totals.online)}</td>
                <td className="text-end">{money(totals.total)}</td>
                <td />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </ConsolidationReportFrame>
  );
}
