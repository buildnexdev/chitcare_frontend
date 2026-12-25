/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the consolidation shared.
 */
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import type { CompanyInfo } from '../../services/accountReportService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  consolidationReportApi,
  GROUP_CHOICES,
  type ConsolidationLookups,
  type ConsolidationPosition,
  type GroupChoice,
} from '../../services/consolidationReportService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';
import { CompanyReportHeader } from '../reports/accounts/accountsReportShared';
import { exportReportExcel, exportReportPdf, sendReportWhatsApp, type ReportExportInput } from '../reports/enrollments/reportExport';
import {
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSegment,
  ReportSignatures,
  ReportToggle,
} from '../reports/enrollments/reportShared';

/*
 * This function is used to define the IconType type.
*/
type IconType = ComponentType<{ size?: number; strokeWidth?: number }>;

export const POSITION_META: Record<ConsolidationPosition, { short: string; label: string }> = {
  NPS: { short: 'N.P.S', label: 'Non-Prized Subscribers' },
  SB: { short: 'S.B', label: 'Successful Bidders (prize unpaid)' },
  PS: { short: 'P.S', label: 'Prized Subscribers' },
  SF: { short: 'S.F', label: 'Suit Filed Subscribers' },
};

/*
 * This function is used to define the percent type.
*/
export const percent = (value: number) => `${Number(value || 0).toFixed(2)}%`;

/*
 * This function is used to define the recoveryTone type.
*/
export const recoveryTone = (pct: number) =>
  pct >= 90 ? 'rpt-pill rpt-pill--success' : pct >= 60 ? 'rpt-pill' : 'rpt-pill rpt-pill--warning';

/** Branch selection shared by every consolidation report, including the "all branches" mode. */
export function useBranchScope() {
  const [lookups, setLookups] = useState<ConsolidationLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [allBranches, setAllBranches] = useState(false);

  useEffect(() => {
    void consolidationReportApi
      .lookups()
      .then((data) => {
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      })
      .catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(() => {
    if (allBranches) return 'All Branches';
    return lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '';
  }, [lookups, branchId, allBranches]);

  const groups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => allBranches || String(g.branchId) === branchId),
    [lookups, branchId, allBranches]
  );

  const params = (): Record<string, unknown> =>
    allBranches ? { allBranches: 1 } : { branchId: Number(branchId) };

  const validate = () => (allBranches || branchId ? null : 'Select a branch or switch on All branches.');

  return { lookups, branchId, setBranchId, allBranches, setAllBranches, branchName, groups, params, validate };
}

/*
 * This function is used to define the BranchScope type.
*/
export type BranchScope = ReturnType<typeof useBranchScope>;

/*
 * This function is used to define the BranchField type.
*/
export function BranchField({ scope, className = 'col-lg-4 col-md-6' }: { scope: BranchScope; className?: string }) {
  return (
    <div className={className}>
      <label className="form-label small mb-1">
        <span className="text-danger">*</span> Branch
      </label>
      <select
        className="form-select"
        value={scope.allBranches ? '' : scope.branchId}
        disabled={scope.allBranches}
        onChange={(e) => scope.setBranchId(e.target.value)}
      >
        <option value="">{scope.allBranches ? 'All branches' : 'Select branch'}</option>
        {(scope.lookups?.branches ?? []).map((b) => (
          <option key={b.branchId} value={b.branchId}>
            {b.branchName}
          </option>
        ))}
      </select>
    </div>
  );
}

/*
 * This function is used to define the AllBranchesToggle type.
*/
export function AllBranchesToggle({ scope, id }: { scope: BranchScope; id: string }) {
  return (
    <ReportToggle
      id={id}
      label="All branches (consolidated)"
      checked={scope.allBranches}
      onChange={scope.setAllBranches}
    />
  );
}

/*
 * This function is used to define the GroupChoiceField type.
*/
export function GroupChoiceField({
  value,
  onChange,
  className = 'col-lg-4 col-md-6',
}: {
  value: GroupChoice;
  onChange: (value: GroupChoice) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="form-label small mb-1 d-block">Groups</label>
      <ReportSegment options={GROUP_CHOICES} value={value} onChange={onChange} ariaLabel="Group status" />
    </div>
  );
}

/*
 * This function is used to define the DateField type.
*/
export function DateField({
  label,
  value,
  onChange,
  required,
  className = 'col-lg-4 col-md-6',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="form-label small mb-1">
        {required ? <span className="text-danger">* </span> : null}
        {label}
      </label>
      <input type="date" className="form-control" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/*
 * This function is used to define the firstOfMonthIso type.
*/
export const firstOfMonthIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

/*
 * This function is used to define the FrameProps type.
*/
type FrameProps = {
  path: string;
  title: string;
  description: string;
  icon: IconType;
  filtersSubtitle: string;
  filters: ReactNode;
  error: string | null;
  loading: boolean;
  generated: boolean;
  hasRows: boolean;
  onGenerate: () => void;
  exportInput: () => ReportExportInput;
  resultTitle: string;
  resultIcon: IconType;
  resultSubtitle: ReactNode;
  company: CompanyInfo | null;
  stats?: ReactNode;
  placeholder: string;
  children: ReactNode;
};

/** Page shell shared by the consolidation reports: header, filters, actions and result card. */
export function ConsolidationReportFrame({
  path,
  title,
  description,
  icon,
  filtersSubtitle,
  filters,
  error,
  loading,
  generated,
  hasRows,
  onGenerate,
  exportInput,
  resultTitle,
  resultIcon,
  resultSubtitle,
  company,
  stats,
  placeholder,
  children,
}: FrameProps) {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(path);

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title={title}
        description={description}
        icon={icon}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Report Filters" subtitle={filtersSubtitle} icon={SlidersHorizontal} className="d-print-none">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {filters}
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && hasRows}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={onGenerate}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard title={resultTitle} subtitle={resultSubtitle} icon={resultIcon}>
          {!loading ? <CompanyReportHeader company={company} title={title} /> : null}
          {!loading && hasRows && stats ? <div className="rpt-stats">{stats}</div> : null}
          {children}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message={placeholder} />
      )}
    </div>
  );
}

/** Runs a report request with the standard loading / error / generated state. */
export function useReportRunner<T>(fallbackError: string) {
  const [result, setResult] = useState<T | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (validationError: string | null, request: () => Promise<T>) => {
    setError(null);
    if (validationError) {
      setError(validationError);
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      setResult(await request());
    } catch (err: unknown) {
      setError(getApiMessage(err, fallbackError));
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return { result, generated, loading, error, run };
}
