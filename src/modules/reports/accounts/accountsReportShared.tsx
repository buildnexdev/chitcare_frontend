/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the accounts report shared for the reports accounts.
 */
import type { AccountReportLookups, CompanyInfo } from '../../../services/accountReportService';
import { money, ReportTableState } from '../enrollments/reportShared';

/*
 * This function is used to define the StatementLine type.
*/
export type StatementLine = { particulars: string; amount: number };

/** One side of a two-sided statement (Balance Sheet / P&L) rendered as its own rpt-table. */
export function StatementSideTable({
  heading,
  lines,
  total,
  loading,
  emptyText,
  isTotalLine,
}: {
  heading: string;
  lines: StatementLine[];
  total: number;
  loading: boolean;
  emptyText: string;
  isTotalLine?: (line: StatementLine) => boolean;
}) {
  return (
    <>
      <h4 className="rpt-section-title">{heading}</h4>
      <div className="rpt-table-wrap">
        <table className="table rpt-table align-middle">
          <thead>
            <tr>
              <th className="is-center">S.No</th>
                  <th>Particulars</th>
              <th className="text-end">Amount</th>
            </tr>
          </thead>
          <tbody>
            <ReportTableState colSpan={3} loading={loading} empty={lines.length === 0} emptyText={emptyText} />
            {!loading &&
              lines.map((line, idx) => (
                <tr key={`${line.particulars}-${idx}`} className={isTotalLine?.(line) ? 'rpt-row-total' : undefined}>
                      <td className="is-center">{idx + 1}</td>
                  <td>{line.particulars}</td>
                  <td className="text-end">{money(line.amount)}</td>
                </tr>
              ))}
          </tbody>
          {!loading ? (
            <tfoot>
              <tr>
                <td></td>
                    <td>Total {heading}</td>
                <td className="text-end">{money(total)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </>
  );
}

/** Omit branchId when "All Branches" (0 or empty) so the backend treats it as all. */
export const branchQuery = (branchId: string) =>
  branchId && branchId !== '0' ? { branchId: Number(branchId) } : {};

/** Resolves the selected branch label; '' / '0' map to the "All Branches" lookup entry. */
export const lookupBranchName = (lookups: AccountReportLookups | null, branchId: string) => {
  const isAll = !branchId || branchId === '0';
  const match = (lookups?.branches ?? []).find((b) =>
    isAll ? b.branchId === 0 : String(b.branchId) === branchId
  );
  return match?.branchName ?? (isAll ? 'All branches' : '');
};

/*
 * This function is used to define the fileSlug type.
*/
export const fileSlug = (...parts: Array<string | null | undefined>) =>
  parts
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/*
 * This function is used to define the CompanyReportHeader type.
*/
export function CompanyReportHeader({
  company,
  title,
  meta,
}: {
  company: CompanyInfo | null | undefined;
  title: string;
  meta?: string;
}) {
  if (!company) return null;
  return (
    <div className="text-center pb-3 mb-3 border-bottom">
      <div className="fw-bold text-uppercase text-dark" style={{ letterSpacing: '0.04em' }}>
        {company.companyName}
      </div>
      {company.companyAddress ? <div className="small text-secondary">{company.companyAddress}</div> : null}
      {company.phoneNumber ? <div className="small text-secondary">Ph: {company.phoneNumber}</div> : null}
      <div
        className="small fw-bold text-uppercase text-primary mt-2"
        style={{ letterSpacing: '0.06em' }}
      >
        {title}
      </div>
      {meta ? <div className="small text-muted">{meta}</div> : null}
    </div>
  );
}
