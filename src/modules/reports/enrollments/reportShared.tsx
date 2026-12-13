import type { ComponentType, ReactNode } from 'react';
import {
  ArrowLeft,
  FileBarChart2,
  FileDown,
  FileSpreadsheet,
  Home,
  Play,
  Printer,
} from 'lucide-react';
import '../../../styles/report-shared.css';

export const money = (value: number | null | undefined) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export const todayIso = () => new Date().toISOString().slice(0, 10);

type ReportActionsProps = {
  onGenerate: () => void;
  onBack: () => void;
  onMainMenu: () => void;
  generating?: boolean;
  canPrint?: boolean;
  onExportPdf?: () => void;
  onExportExcel?: () => void;
};

export function ReportActions({
  onGenerate,
  onBack,
  onMainMenu,
  generating,
  canPrint = true,
  onExportPdf,
  onExportExcel,
}: ReportActionsProps) {
  return (
    <div className="rpt-actions d-print-none">
      <div className="rpt-actions-nav">
        <button type="button" className="btn btn-light rpt-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          Back
        </button>
        <button type="button" className="btn btn-light rpt-btn" onClick={onMainMenu}>
          <Home size={15} />
          Main Menu
        </button>
      </div>
      <div className="rpt-actions-main">
        {onExportExcel ? (
          <button
            type="button"
            className="btn btn-outline-success rpt-btn"
            onClick={onExportExcel}
            disabled={!canPrint}
          >
            <FileSpreadsheet size={15} />
            Excel
          </button>
        ) : null}
        {onExportPdf ? (
          <button
            type="button"
            className="btn btn-outline-danger rpt-btn"
            onClick={onExportPdf}
            disabled={!canPrint}
          >
            <FileDown size={15} />
            PDF
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-outline-secondary rpt-btn"
          onClick={() => window.print()}
          disabled={!canPrint}
        >
          <Printer size={15} />
          Print
        </button>
        <button
          type="button"
          className="btn btn-primary rpt-btn rpt-btn--primary"
          onClick={onGenerate}
          disabled={generating}
        >
          {generating ? (
            <>
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              Generating…
            </>
          ) : (
            <>
              <Play size={14} fill="currentColor" />
              Generate
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function ReportSignatures({
  roles = ['Accountant', 'Br. Manager', 'Managing Director'],
}: {
  roles?: string[];
}) {
  return (
    <div className="rpt-signatures">
      {roles.map((role) => (
        <div key={role} className="rpt-signature">
          <span className="rpt-signature-line" />
          <span>{role}</span>
        </div>
      ))}
    </div>
  );
}

export function ReportCard({
  title,
  subtitle,
  icon: Icon = FileBarChart2,
  actions,
  className,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  icon?: ComponentType<{ size?: number; strokeWidth?: number }>;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`rpt-card${className ? ` ${className}` : ''}`}>
      <header className="rpt-card-head">
        <span className="rpt-card-icon">
          <Icon size={18} strokeWidth={1.9} />
        </span>
        <div className="rpt-card-heading">
          <h3>{title}</h3>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div className="rpt-card-head-actions">{actions}</div> : null}
      </header>
      <div className="rpt-card-body">{children}</div>
    </section>
  );
}

export function ReportStat({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  tone?: 'default' | 'primary' | 'success' | 'warning';
}) {
  return (
    <div className={`rpt-stat rpt-stat--${tone}`}>
      <span className="rpt-stat-label">{label}</span>
      <strong className="rpt-stat-value">{value}</strong>
    </div>
  );
}

export function ReportToggle({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={`rpt-toggle${checked ? ' is-on' : ''}`} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="form-check-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function ReportSegment<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="rpt-segment" role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          className={value === option ? 'is-active' : ''}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function ReportTableState({
  colSpan,
  loading,
  empty,
  emptyText,
}: {
  colSpan: number;
  loading: boolean;
  empty: boolean;
  emptyText: string;
}) {
  if (loading) {
    return (
      <tr>
        <td colSpan={colSpan} className="rpt-empty">
          <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading">
            <span className="ui-loading-spinner-ring" aria-hidden="true" />
            <span>Loading…</span>
          </div>
        </td>
      </tr>
    );
  }
  if (empty) {
    return (
      <tr>
        <td colSpan={colSpan} className="rpt-empty">
          {emptyText}
        </td>
      </tr>
    );
  }
  return null;
}

export function ReportDetails({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="rpt-details">
      {items.map(([label, value]) => (
        <div key={label} className="rpt-detail">
          <dt>{label}</dt>
          <dd>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ReportPlaceholder({ message }: { message: string }) {
  return (
    <div className="rpt-placeholder d-print-none">
      <span className="rpt-placeholder-icon">
        <FileBarChart2 size={26} strokeWidth={1.6} />
      </span>
      <strong>No report generated yet</strong>
      <p>{message}</p>
    </div>
  );
}
