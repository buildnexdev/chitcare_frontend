/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise recovery analysis page for the consolidation.
 */
import { useState } from 'react';
import { ChartNoAxesColumnIncreasing, TrendingUp } from 'lucide-react';
import {
  consolidationReportApi,
  type GroupChoice,
  type RecoveryResult,
} from '../../services/consolidationReportService';
import type { ReportExportInput } from '../reports/enrollments/reportExport';
import { formatDate, money, ReportStat, ReportTableState, todayIso } from '../reports/enrollments/reportShared';
import {
  AllBranchesToggle,
  BranchField,
  ConsolidationReportFrame,
  DateField,
  firstOfMonthIso,
  GroupChoiceField,
  percent,
  recoveryTone,
  useBranchScope,
  useReportRunner,
} from './consolidationShared';

const PAGE_PATH = '/consolidation/group-wise-recovery-analysis';

/*
 * This function is used to define the GroupWiseRecoveryAnalysisPage type.
*/
export default function GroupWiseRecoveryAnalysisPage() {
  const scope = useBranchScope();
  const [fromDate, setFromDate] = useState(firstOfMonthIso());
  const [toDate, setToDate] = useState(todayIso());
  const [groupChoice, setGroupChoice] = useState<GroupChoice>('Running');
  const report = useReportRunner<RecoveryResult>('Unable to generate recovery analysis.');

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;

  const generate = () =>
    void report.run(
      scope.validate() ?? (fromDate > toDate ? 'From date must be on or before To date.' : null),
      () => consolidationReportApi.recoveryAnalysis({ ...scope.params(), fromDate, toDate, groupChoice })
    );

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Recovery Analysis',
    fileName: `group-wise-recovery-${fromDate}-to-${toDate}`,
    orientation: 'landscape',
    meta: [
      ['Branch', scope.branchName || '—'],
      ['Period', `${formatDate(fromDate)} to ${formatDate(toDate)}`],
      ['Groups', groupChoice],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Group' },
      { header: 'Tickets', align: 'right' },
      { header: 'Opening Arrears', align: 'right' },
      { header: 'Current Demand', align: 'right' },
      { header: 'Total Demand', align: 'right' },
      { header: 'Collected', align: 'right' },
      { header: 'Closing Arrears', align: 'right' },
      { header: 'Recovery %', align: 'right' },
    ],
    rows: rows.map((r) => [
      r.sno,
      r.groupCode,
      r.tickets,
      money(r.openingArrears),
      money(r.currentDemand),
      money(r.totalDemand),
      money(r.collected),
      money(r.closingArrears),
      percent(r.recoveryPct),
    ]),
    footer: totals
      ? [
          'Total',
          '',
          totals.tickets,
          money(totals.openingArrears),
          money(totals.currentDemand),
          money(totals.totalDemand),
          money(totals.collected),
          money(totals.closingArrears),
          percent(totals.recoveryPct),
        ]
      : undefined,
  });

  return (
    <ConsolidationReportFrame
      path={PAGE_PATH}
      title="Group Wise Recovery Analysis"
      description="For each group: arrears plus new demand for the period, against what was collected."
      icon={TrendingUp}
      filtersSubtitle="Choose the branch, the analysis period and which groups to include."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} className="col-lg-3 col-md-6" />
          <DateField label="From Date" value={fromDate} onChange={setFromDate} required className="col-lg-3 col-md-6" />
          <DateField label="To Date" value={toDate} onChange={setToDate} required className="col-lg-3 col-md-6" />
          <GroupChoiceField value={groupChoice} onChange={setGroupChoice} className="col-lg-3 col-md-6" />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id="graAllBranches" />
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
      resultTitle="Recovery Analysis"
      resultIcon={ChartNoAxesColumnIncreasing}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · {formatDate(fromDate)} to {formatDate(toDate)} ·{' '}
          {groupChoice} groups
        </>
      }
      company={report.result?.company ?? null}
      placeholder="Select the branch and period above, then click Generate to analyse recovery group by group."
      stats={
        totals ? (
          <>
            <ReportStat label="Total Demand" value={money(totals.totalDemand)} />
            <ReportStat label="Collected" value={money(totals.collected)} tone="success" />
            <ReportStat label="Closing Arrears" value={money(totals.closingArrears)} tone="warning" />
            <ReportStat label="Recovery" value={percent(totals.recoveryPct)} tone="primary" />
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
              <th className="text-end">Tickets</th>
              <th className="text-end">Opening Arrears</th>
              <th className="text-end">Current Demand</th>
              <th className="text-end">Total Demand</th>
              <th className="text-end">Collected</th>
              <th className="text-end">Closing Arrears</th>
              <th style={{ minWidth: 150 }}>Recovery</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={9}
              loading={report.loading}
              empty={!hasRows}
              emptyText="No demand or collections in the selected period."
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
                  <td className="text-end">{r.tickets}</td>
                  <td className="text-end">{money(r.openingArrears)}</td>
                  <td className="text-end">{money(r.currentDemand)}</td>
                  <td className="text-end fw-semibold">{money(r.totalDemand)}</td>
                  <td className="text-end">{money(r.collected)}</td>
                  <td className="text-end">{money(r.closingArrears)}</td>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <div className="progress flex-grow-1" style={{ height: 6, minWidth: 60 }}>
                        <div
                          className={`progress-bar ${r.recoveryPct >= 90 ? 'bg-success' : r.recoveryPct >= 60 ? 'bg-primary' : 'bg-warning'}`}
                          style={{ width: `${Math.min(r.recoveryPct, 100)}%` }}
                        />
                      </div>
                      <span className={recoveryTone(r.recoveryPct)}>{percent(r.recoveryPct)}</span>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td colSpan={2}>Total</td>
                <td className="text-end">{totals.tickets}</td>
                <td className="text-end">{money(totals.openingArrears)}</td>
                <td className="text-end">{money(totals.currentDemand)}</td>
                <td className="text-end">{money(totals.totalDemand)}</td>
                <td className="text-end">{money(totals.collected)}</td>
                <td className="text-end">{money(totals.closingArrears)}</td>
                <td>{percent(totals.recoveryPct)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </ConsolidationReportFrame>
  );
}
