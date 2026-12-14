/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the outstanding shared for the reports outstandings.
 */
import type { MonthTotals } from '../../../services/outstandingReportService';
import { money, ReportSegment, ReportToggle } from '../enrollments/reportShared';

/*
 * This function is used to define the emptyMonthTotals type.
*/
export const emptyMonthTotals = (): MonthTotals => ({
  prevDue: 0,
  month1: 0,
  month2: 0,
  month3: 0,
  lessAtCr: 0,
  netDue: 0,
  penalty: 0,
});

/*
 * This function is used to define the monthLabels type.
*/
export const monthLabels = (headers: string[]) => [
  headers[0] || 'M-2',
  headers[1] || 'M-1',
  headers[2] || 'M',
];

/*
 * This function is used to define the monthTotalCells type.
*/
export const monthTotalCells = (totals: MonthTotals) => [
  money(totals.prevDue),
  money(totals.month1),
  money(totals.month2),
  money(totals.month3),
  money(totals.lessAtCr),
  money(totals.netDue),
];

/*
 * This function is used to define the MemberStatusFilter type.
*/
export function MemberStatusFilter({
  idPrefix,
  options,
  memberStatus,
  onMemberStatus,
  printAddress,
  onPrintAddress,
  allBranches,
  onAllBranches,
}: {
  idPrefix: string;
  options?: string[];
  memberStatus: string;
  onMemberStatus: (value: string) => void;
  printAddress: boolean;
  onPrintAddress: (value: boolean) => void;
  allBranches: boolean;
  onAllBranches: (value: boolean) => void;
}) {
  return (
    <>
      <div className="col-lg-4 col-md-6">
        <label className="form-label small mb-1">Member Status</label>
        <ReportSegment
          options={options ?? ['NPS', 'PS', 'All']}
          value={memberStatus}
          onChange={onMemberStatus}
          ariaLabel="Member status"
        />
      </div>
      <div className="col-lg-8 col-md-6">
        <label className="form-label small mb-1">Options</label>
        <div className="rpt-toggles">
          <ReportToggle
            id={`${idPrefix}PrintAddress`}
            label="Print address"
            checked={printAddress}
            onChange={onPrintAddress}
          />
          <ReportToggle
            id={`${idPrefix}AllBranches`}
            label="All branches"
            checked={allBranches}
            onChange={onAllBranches}
          />
        </div>
      </div>
    </>
  );
}

/*
 * This function is used to define the PositionBreakup type.
*/
export type PositionBreakup = { nps: number; sb: number; ps: number; sf: number; total: number };

/*
 * This function is used to define the PositionBreakupTable type.
*/
export function PositionBreakupTable({ breakup }: { breakup: PositionBreakup }) {
  return (
    <div className="mt-3" style={{ maxWidth: 380 }}>
      <h4 className="rpt-section-title">Enrolment Position Wise Breakup</h4>
      <div className="rpt-table-wrap">
        <table className="rpt-kv-table">
          <tbody>
            <tr>
              <th>N.P.S.</th>
              <td className="text-end">{money(breakup.nps)}</td>
            </tr>
            <tr>
              <th>S.B.</th>
              <td className="text-end">{money(breakup.sb)}</td>
            </tr>
            <tr>
              <th>P.S.</th>
              <td className="text-end">{money(breakup.ps)}</td>
            </tr>
            <tr>
              <th>S.F.</th>
              <td className="text-end">{money(breakup.sf)}</td>
            </tr>
            <tr>
              <th>Total</th>
              <td className="text-end fw-bold">{money(breakup.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
