/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise consolidation position page.
 */
import { useState, type ComponentType } from 'react';
import { Gavel, ListTree, Scale, Trophy, UserRound } from 'lucide-react';
import {
  consolidationReportApi,
  type ConsolidationPosition,
  type GroupChoice,
  type GroupWiseResult,
} from '../../services/consolidationReportService';
import type { ReportExportInput } from '../reports/enrollments/reportExport';
import { formatDate, money, ReportStat, ReportTableState, ReportToggle, todayIso } from '../reports/enrollments/reportShared';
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

const meta: Record<
  ConsolidationPosition,
  { path: string; title: string; description: string; icon: ComponentType<{ size?: number; strokeWidth?: number }> }
> = {
  SB: {
    path: '/consolidation/group-wise-consolidation-for-sb',
    title: 'Group Wise Consolidation For SB',
    description: 'Successful bidders whose prize money is not yet paid, consolidated group by group.',
    icon: Gavel,
  },
  SF: {
    path: '/consolidation/group-wise-consolidation-for-sf',
    title: 'Group Wise Consolidation For SF',
    description: 'Subscribers with an open suit file, with their dues consolidated group by group.',
    icon: Scale,
  },
  NPS: {
    path: '/consolidation/group-wise-consolidation-for-nps',
    title: 'Group Wise Consolidation for NPS',
    description: 'Non-prized subscribers, with demand, collection and outstanding for each group.',
    icon: UserRound,
  },
  PS: {
    path: '/consolidation/group-wise-consolidation-for-ps',
    title: 'Group Wise Consolidation For PS',
    description: 'Prized subscribers who have received their prize money, with dues for each group.',
    icon: Trophy,
  },
};

const COLS = 11;

/*
 * This function is used to define the GroupWiseConsolidationPositionPage type.
*/
export default function GroupWiseConsolidationPositionPage({ position }: { position: ConsolidationPosition }) {
  const cfg = meta[position];
  const positionLabel = POSITION_META[position].label;
  const scope = useBranchScope();
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [groupChoice, setGroupChoice] = useState<GroupChoice>('Running');
  const [withDetails, setWithDetails] = useState(false);
  const [detailsShown, setDetailsShown] = useState(false);
  const report = useReportRunner<GroupWiseResult>(`Unable to generate ${cfg.title}.`);

  const rows = report.result?.data ?? [];
  const totals = report.result?.totals;
  const hasRows = rows.length > 0;

  const generate = () => {
    setDetailsShown(withDetails);
    void report.run(scope.validate(), () =>
      consolidationReportApi.groupWise({
        ...scope.params(),
        asOnDate,
        groupChoice,
        position,
        withDetails: withDetails ? 1 : 0,
      })
    );
  };

  const exportInput = (): ReportExportInput => ({
    title: cfg.title,
    fileName: `group-wise-consolidation-${position.toLowerCase()}-${asOnDate}`,
    orientation: 'landscape',
    meta: [
      ['Branch', scope.branchName || '—'],
      ['Subscribers', positionLabel],
      ['As On', formatDate(asOnDate)],
      ['Groups', groupChoice],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Group / Ticket' },
      { header: 'Subscriber' },
      { header: 'Chit Value', align: 'right' },
      { header: 'Tickets', align: 'right' },
      { header: 'Defaulters', align: 'right' },
      { header: 'Due Inst.', align: 'right' },
      { header: 'Demand', align: 'right' },
      { header: 'Paid', align: 'right' },
      { header: 'Div. Credit', align: 'right' },
      { header: 'Outstanding', align: 'right' },
    ],
    rows: rows.flatMap((g) => [
      [
        g.sno,
        g.groupCode,
        g.groupName,
        money(g.chitValue),
        g.tickets,
        g.defaulters,
        g.dueInst,
        money(g.demand),
        money(g.paid),
        money(g.lessAtCr),
        money(g.outstanding),
      ],
      ...(detailsShown
        ? (g.members ?? []).map((m) => [
            '',
            `  ${g.groupCode}/${m.ticketNumber}`,
            m.subscriberName,
            '',
            '',
            '',
            m.dueInst,
            money(m.demand),
            money(m.paid),
            money(m.lessAtCr),
            money(m.outstanding),
          ])
        : []),
    ]),
    footer: totals
      ? [
          'Total',
          '',
          '',
          '',
          totals.tickets,
          totals.defaulters,
          totals.dueInst,
          money(totals.demand),
          money(totals.paid),
          money(totals.lessAtCr),
          money(totals.outstanding),
        ]
      : undefined,
  });

  return (
    <ConsolidationReportFrame
      path={cfg.path}
      title={cfg.title}
      description={cfg.description}
      icon={cfg.icon}
      filtersSubtitle="Choose the branch, the as-on date and which groups to include."
      filters={
        <div className="row g-3">
          <BranchField scope={scope} />
          <DateField label="As On Date" value={asOnDate} onChange={setAsOnDate} required />
          <GroupChoiceField value={groupChoice} onChange={setGroupChoice} />
          <div className="col-12">
            <div className="rpt-toggles">
              <AllBranchesToggle scope={scope} id={`gwc${position}AllBranches`} />
              <ReportToggle
                id={`gwc${position}Details`}
                label="Show subscriber details"
                checked={withDetails}
                onChange={setWithDetails}
              />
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
      resultTitle={`${positionLabel} — Group Summary`}
      resultIcon={ListTree}
      resultSubtitle={
        <>
          Branch <strong>{scope.branchName || '—'}</strong> · As on {formatDate(asOnDate)} · {groupChoice} groups
        </>
      }
      company={report.result?.company ?? null}
      placeholder={`Select the branch and date above, then click Generate to view ${positionLabel.toLowerCase()} group by group.`}
      stats={
        totals ? (
          <>
            <ReportStat label="Groups" value={rows.length} />
            <ReportStat label="Subscribers" value={totals.tickets} />
            <ReportStat label="Defaulters" value={totals.defaulters} tone="warning" />
            <ReportStat label="Collected" value={money(totals.paid)} tone="success" />
            <ReportStat label="Outstanding" value={money(totals.outstanding)} tone="primary" />
          </>
        ) : null
      }
    >
      <div className="rpt-table-wrap">
        <table className="table rpt-table align-middle text-nowrap">
          <thead>
            <tr>
              <th style={{ width: 60 }}>S.No</th>
              <th>{detailsShown ? 'Group / Ticket' : 'Group'}</th>
              <th className="text-end">Chit Value</th>
              <th className="text-end">Tickets</th>
              <th className="text-end">Defaulters</th>
              <th className="text-end">Due Inst.</th>
              <th className="text-end">Demand</th>
              <th className="text-end">Paid</th>
              <th className="text-end">Div. Credit</th>
              <th className="text-end">Outstanding</th>
              <th className="text-end">Due %</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState
              colSpan={COLS}
              loading={report.loading}
              empty={!hasRows}
              emptyText={`No ${positionLabel.toLowerCase()} found for the selected filters.`}
            />
            {!report.loading &&
              rows.flatMap((g) => [
                <tr key={`g-${g.groupId}`} className={detailsShown ? 'rpt-row-total' : undefined}>
                  <td>{g.sno}</td>
                  <td>
                    <div className="fw-semibold">{g.groupCode}</div>
                    <div className="small text-muted fw-normal">
                      {g.groupName}
                      {scope.allBranches && g.branchName ? ` · ${g.branchName}` : ''}
                    </div>
                  </td>
                  <td className="text-end">{money(g.chitValue)}</td>
                  <td className="text-end">{g.tickets}</td>
                  <td className="text-end">
                    {g.defaulters ? <span className="rpt-pill rpt-pill--warning">{g.defaulters}</span> : 0}
                  </td>
                  <td className="text-end">{g.dueInst}</td>
                  <td className="text-end">{money(g.demand)}</td>
                  <td className="text-end">{money(g.paid)}</td>
                  <td className="text-end">{money(g.lessAtCr)}</td>
                  <td className="text-end fw-semibold">{money(g.outstanding)}</td>
                  <td className="text-end">
                    {g.demand ? `${((g.outstanding / g.demand) * 100).toFixed(1)}%` : '—'}
                  </td>
                </tr>,
                ...(detailsShown
                  ? (g.members ?? []).map((m) => (
                      <tr key={`m-${g.groupId}-${m.ticketNumber}`}>
                        <td />
                        <td>
                          <div>
                            {g.groupCode}/{m.ticketNumber} · {m.subscriberName || '—'}
                          </div>
                          {m.phone ? <div className="small text-muted">{m.phone}</div> : null}
                        </td>
                        <td className="text-end text-muted">Paid up to {m.paidUpTo}</td>
                        <td />
                        <td />
                        <td className="text-end">{m.dueInst}</td>
                        <td className="text-end">{money(m.demand)}</td>
                        <td className="text-end">{money(m.paid)}</td>
                        <td className="text-end">{money(m.lessAtCr)}</td>
                        <td className="text-end">
                          {m.outstanding ? (
                            <span className="rpt-pill rpt-pill--warning">{money(m.outstanding)}</span>
                          ) : (
                            <span className="rpt-pill rpt-pill--success">Nil</span>
                          )}
                        </td>
                        <td />
                      </tr>
                    ))
                  : []),
              ])}
          </tbody>
          {!report.loading && hasRows && totals ? (
            <tfoot>
              <tr>
                <td colSpan={3}>Total</td>
                <td className="text-end">{totals.tickets}</td>
                <td className="text-end">{totals.defaulters}</td>
                <td className="text-end">{totals.dueInst}</td>
                <td className="text-end">{money(totals.demand)}</td>
                <td className="text-end">{money(totals.paid)}</td>
                <td className="text-end">{money(totals.lessAtCr)}</td>
                <td className="text-end">{money(totals.outstanding)}</td>
                <td className="text-end">
                  {totals.demand ? `${((totals.outstanding / totals.demand) * 100).toFixed(1)}%` : '—'}
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </ConsolidationReportFrame>
  );
}

/*
 * This function is used to define the GroupWiseConsolidationSbPage type.
*/
export const GroupWiseConsolidationSbPage = () => <GroupWiseConsolidationPositionPage position="SB" />;

/*
 * This function is used to define the GroupWiseConsolidationSfPage type.
*/
export const GroupWiseConsolidationSfPage = () => <GroupWiseConsolidationPositionPage position="SF" />;

/*
 * This function is used to define the GroupWiseConsolidationNpsPage type.
*/
export const GroupWiseConsolidationNpsPage = () => <GroupWiseConsolidationPositionPage position="NPS" />;

/*
 * This function is used to define the GroupWiseConsolidationPsPage type.
*/
export const GroupWiseConsolidationPsPage = () => <GroupWiseConsolidationPositionPage position="PS" />;
