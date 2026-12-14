/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the summary card for the components ui.
 */
import type { ReactNode } from 'react';

/*
 * This function is used to define the SummaryCardProps type.
*/
type SummaryCardProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: boolean;
  className?: string;
};

/*
 * This function is used to define the SummaryCard type.
*/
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
