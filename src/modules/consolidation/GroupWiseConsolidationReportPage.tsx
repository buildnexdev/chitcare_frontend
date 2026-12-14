/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise consolidation report page.
 */
import { useState } from 'react';
import { Layers, LayoutGrid } from 'lucide-react';
import {
  consolidationReportApi,
  CONSOLIDATION_POSITIONS,
  type GroupChoice,
  type GroupWiseResult,
} from '../../services/consolidationReportService';
import type { ReportExportInput } from '../reports/enrollments/reportExport';
import { formatDate, money, ReportStat, ReportTableState, todayIso } from '../reports/enrollments/reportShared';
import { PositionBreakupTable } from '../reports/outstandings/outstandingShared';
import {
  AllBranchesToggle,
  BranchField,
  ConsolidationReportFrame,
  DateField,
  GroupChoiceField,
  POSITION_META,
  useBranchScope,
  useReportRunner,
} from './consolidationShared';

const PAGE_PATH = '/consolidation/group-wise-consolidation-report';
const COLS = 6 + CONSOLIDATION_POSITIONS.length + 1;

/*
 * This function is used to define the GroupWiseConsolidationReportPage type.
*/
export default function GroupWiseConsolidationReportPage() {
  const scope = useBranchScope();
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [groupChoice, setGroupChoice] = useState<GroupChoice>('Running');
  const report = useReportRunner<GroupWiseResult>('Unable to generate group wise consolidation.');

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;

  const generate = () =>
    void report.run(scope.validate(), () =>
      consolidationReportApi.groupWise({ ...scope.params(), asOnDate, groupChoice })
    );

  const cell = (count: number, outstanding: number) => `${count} / ${money(outstanding)}`;

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Consolidation Report',
    fileName: `group-wise-consolidation-${asOnDate}`,
    orientation: 'landscape',
    meta: [
      ['Branch', scope.branchName || '—'],
      ['As On', formatDate(asOnDate)],
      ['Groups', groupChoice],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Group' },
      { header: 'Commenced' },
      { header: 'Chit Value', align: 'right' },
      { header: 'Inst.' },
      { header: 'Tickets', align: 'right' },
      ...CONSOLIDATION_POSITIONS.map((p) => ({ header: `${POSITION_META[p].short} (No / Due)`, align: 'right' as const })),
      { header: 'Outstanding', align: 'right' },
    ],
    rows: rows.map((r) => [
      r.sno,
      r.groupCode,
      formatDate(r.commencementDate),
      money(r.chitValue),
      `${r.runningInst}/${r.duration}`,
      r.tickets,
      ...CONSOLIDATION_POSITIONS.map((p) => cell(r.positions[p].count, r.positions[p].outstanding)),
      money(r.outstanding),
    ]),
    footer: totals
      ? [
          'Total',
          '',
          '',
          '',
          '',
          totals.tickets,
          ...CONSOLIDATION_POSITIONS.map((p) => cell(totals.positions[p].count, totals.positions[p].outstanding)),
          money(totals.outstanding),
        ]
      : undefined,
  });

  return (
    <ConsolidationReportFrame
      path={PAGE_PATH}
      title="Group Wise Consolidation Report"
      description="Every group's subscribers and outstanding, split into non-prized, successful bidders, prized and suit filed."
      icon={Layers}
      filtersSubtitle="Choose the branch, the as-on date and which groups to include."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} />
          <DateField label="As On Date" value={asOnDate} onChange={setAsOnDate} required />
          <GroupChoiceField value={groupChoice} onChange={setGroupChoice} />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id="gwcAllBranches" />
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
      resultTitle="Group Consolidation"
      resultIcon={LayoutGrid}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · As on {formatDate(asOnDate)} · {groupChoice} groups
        </>
      }
      company={report.result?.company ?? null}
      placeholder="Select the branch and date above, then click Generate to view the group wise consolidation."
      stats={
        totals ? (
          <>
            <ReportStat label="Groups" value={rows.length} />
            <ReportStat label="Tickets" value={totals.tickets} />
            <ReportStat label="Defaulters" value={totals.defaulters} tone="warning" />
            <ReportStat label="Total Outstanding" value={money(totals.outstanding)} tone="primary" />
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
              <th className="text-center">Inst.</th>
              <th className="text-end">Tickets</th>
              {CONSOLIDATION_POSITIONS.map((p) => (
                <th key={p} className="text-end" title={POSITION_META[p].label}>
                  {POSITION_META[p].short}
                </th>
              ))}
              <th className="text-end">Outstanding</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={COLS}
              loading={report.loading}
              empty={!hasRows}
              emptyText="No groups found for the selected filters."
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
                  <td className="text-center">
                    {r.runningInst}/{r.duration}
                  </td>
                  <td className="text-end">{r.tickets}</td>
                  {CONSOLIDATION_POSITIONS.map((p) => (
                    <td key={p} className="text-end">
                      <div>{money(r.positions[p].outstanding)}</div>
                      <div className="small text-muted">{r.positions[p].count} tickets</div>
                    </td>
                  ))}
                  <td className="text-end fw-semibold">{money(r.outstanding)}</td>
                </tr>
              ))}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td colSpan={5}>Total</td>
                <td className="text-end">{totals.tickets}</td>
                {CONSOLIDATION_POSITIONS.map((p) => (
                  <td key={p} className="text-end">
                    {money(totals.positions[p].outstanding)}
                  </td>
                ))}
                <td className="text-end">{money(totals.outstanding)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {!report.loading && hasRows && totals ? (
        <PositionBreakupTable
          breakup={{
            nps: totals.positions.NPS.outstanding,
            sb: totals.positions.SB.outstanding,
            ps: totals.positions.PS.outstanding,
            sf: totals.positions.SF.outstanding,
            total: totals.outstanding,
          }}
        />
      ) : null}
    </ConsolidationReportFrame>
  );
}
