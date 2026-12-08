import type { CompanyInfo } from '../../../services/accountReportService';

/** Omit branchId when "All Branches" (0 or empty) so the backend treats it as all. */
export const branchQuery = (branchId: string) =>
  branchId && branchId !== '0' ? { branchId: Number(branchId) } : {};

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
    <div className="text-center mb-3">
      <div className="fw-bold text-uppercase">{company.companyName}</div>
      <div className="small">{company.companyAddress}</div>
      {company.phoneNumber ? <div className="small">Ph: {company.phoneNumber}</div> : null}
      <h4 className="h6 fw-bold text-uppercase mt-2 mb-0">{title}</h4>
      {meta ? <div className="small text-muted">{meta}</div> : null}
    </div>
  );
}