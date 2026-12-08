import type { ReactNode } from 'react';

type SummaryCardProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: boolean;
  className?: string;
};

export default function SummaryCard({
  label,
  value,
  hint,
  accent = false,
  className = '',
}: SummaryCardProps) {
  return (
    <div className={`ui-summary-card${accent ? ' is-accent' : ''} ${className}`.trim()}>
      <div className="ui-summary-card-label">{label}</div>
      <div className="ui-summary-card-value">{value}</div>
      {hint ? <div className="ui-summary-card-hint">{hint}</div> : null}
    </div>
  );
}
