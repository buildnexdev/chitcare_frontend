/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise trial balance page for the consolidation.
 */
import { useState } from 'react';
import { Scale, TableProperties } from 'lucide-react';
import {
  consolidationReportApi,
  type GroupChoice,
  type TrialBalanceResult,
} from '../../services/consolidationReportService';
import type { ReportExportInput } from '../reports/enrollments/reportExport';
import { formatDate, money, ReportStat, ReportTableState, todayIso } from '../reports/enrollments/reportShared';
import {
  AllBranchesToggle,
  BranchField,
  ConsolidationReportFrame,
  DateField,
  GroupChoiceField,
  useBranchScope,
  useReportRunner,
} from './consolidationShared';

const PAGE_PATH = '/consolidation/groupwise-trailbalance';

/*
 * This function is used to define the balanceText type.
*/
const balanceText = (value: number) => `${money(Math.abs(value))} ${value < 0 ? 'Dr' : 'Cr'}`;

/*
 * This function is used to define the GroupWiseTrialBalancePage type.
*/
export default function GroupWiseTrialBalancePage() {
  const scope = useBranchScope();
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [groupChoice, setGroupChoice] = useState<GroupChoice>('Running');
  const report = useReportRunner<TrialBalanceResult>('Unable to generate group wise trial balance.');

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;

  const generate = () =>
    void report.run(scope.validate(), () =>
      consolidationReportApi.groupTrialBalance({ ...scope.params(), asOnDate, groupChoice })
    );

  const exportInput = (): ReportExportInput => ({
    title: 'GroupWise Trial Balance',
    fileName: `groupwise-trial-balance-${asOnDate}`,
    orientation: 'landscape',
    meta: [
      ['Branch', scope.branchName || '—'],
      ['As On', formatDate(asOnDate)],
      ['Groups', groupChoice],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Group' },
      { header: 'Subscriptions (Cr)', align: 'right' },
      { header: 'Dividend Credit (Cr)', align: 'right' },
      { header: 'Prize Paid (Dr)', align: 'right' },
      { header: 'Commission (Dr)', align: 'right' },
      { header: 'Total Debit', align: 'right' },
      { header: 'Total Credit', align: 'right' },
      { header: 'Balance', align: 'right' },
      { header: 'Prize Pending', align: 'right' },
    ],
    rows: rows.map((r) => [
      r.sno,
      r.groupCode,
      money(r.subscriptions),
      money(r.dividendCredit),
      money(r.prizePaid),
      money(r.commission),
      money(r.debit),
      money(r.credit),
      balanceText(r.balance),
      money(r.prizePending),
    ]),
    footer: totals
      ? [
          'Total',
          '',
          money(totals.subscriptions),
          money(totals.dividendCredit),
          money(totals.prizePaid),
          money(totals.commission),
          money(totals.debit),
          money(totals.credit),
          balanceText(totals.balance),
          money(totals.prizePending),
        ]
      : undefined,
  });

  const balanceCell = (value: number) => (
    <span className={value < 0 ? 'text-danger fw-semibold' : 'fw-semibold'}>{balanceText(value)}</span>
  );

  return (
    <ConsolidationReportFrame
      path={PAGE_PATH}
      title="GroupWise Trial Balance"
      description="For each group: subscriptions and dividend credits received, against prize money paid and foreman commission."
      icon={Scale}
      filtersSubtitle="Choose the branch, the as-on date and which groups to include."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} />
          <DateField label="As On Date" value={asOnDate} onChange={setAsOnDate} required />
          <GroupChoiceField value={groupChoice} onChange={setGroupChoice} />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id="gtbAllBranches" />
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
      resultTitle="Group Trial Balance"
      resultIcon={TableProperties}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · As on {formatDate(asOnDate)} · {groupChoice} groups
        </>
      }
      company={report.result?.company ?? null}
      placeholder="Select the branch and date above, then click Generate to view the group wise trial balance."
      stats={
        totals ? (
          <>
            <ReportStat label="Groups" value={rows.length} />
            <ReportStat label="Total Credit" value={money(totals.credit)} tone="success" />
            <ReportStat label="Total Debit" value={money(totals.debit)} tone="warning" />
            <ReportStat label="Net Balance" value={balanceCell(totals.balance)} tone="primary" />
            <ReportStat label="Prize Pending" value={money(totals.prizePending)} />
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
              <th className="text-end">Subscriptions</th>
              <th className="text-end">Dividend Credit</th>
              <th className="text-end">Prize Paid</th>
              <th className="text-end">Commission</th>
              <th className="text-end">Total Debit</th>
              <th className="text-end">Total Credit</th>
              <th className="text-end">Balance</th>
              <th className="text-end">Prize Pending</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={10}
              loading={report.loading}
              empty={!hasRows}
              emptyText="No group transactions found for the selected filters."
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
                  <td className="text-end">{money(r.subscriptions)}</td>
                  <td className="text-end">{money(r.dividendCredit)}</td>
                  <td className="text-end">{money(r.prizePaid)}</td>
                  <td className="text-end">{money(r.commission)}</td>
                  <td className="text-end">{money(r.debit)}</td>
                  <td className="text-end">{money(r.credit)}</td>
                  <td className="text-end">{balanceCell(r.balance)}</td>
                  <td className="text-end">
                    {r.prizePending ? (
                      <span className="rpt-pill rpt-pill--warning">{money(r.prizePending)}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td colSpan={2}>Total</td>
                <td className="text-end">{money(totals.subscriptions)}</td>
                <td className="text-end">{money(totals.dividendCredit)}</td>
                <td className="text-end">{money(totals.prizePaid)}</td>
                <td className="text-end">{money(totals.commission)}</td>
                <td className="text-end">{money(totals.debit)}</td>
                <td className="text-end">{money(totals.credit)}</td>
                <td className="text-end">{balanceCell(totals.balance)}</td>
                <td className="text-end">{money(totals.prizePending)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </ConsolidationReportFrame>
  );
}
