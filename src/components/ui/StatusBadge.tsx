/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the status badge for the components ui.
 */
import type { ReactNode } from 'react';

/*
 * This function is used to define the StatusBadgeTone type.
*/
export type StatusBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/*
 * This function is used to define the StatusBadgeProps type.
*/
type StatusBadgeProps = {
  children: ReactNode;
  tone?: StatusBadgeTone;
  className?: string;
};

/*
 * This function is used to define the toneFromStatus type.
*/
const toneFromStatus = (value: string): StatusBadgeTone => {
  const key = value.trim().toLowerCase();
  if (['active', 'approved', 'success', 'verified', 'commenced'].includes(key)) return 'success';
  if (['pending', 'draft', 'warning'].includes(key)) return 'warning';
  if (['rejected', 'cancelled', 'closed', 'failed', 'inactive', 'expired'].includes(key)) {
    return 'danger';
  }
  if (['info', 'processing'].includes(key)) return 'info';
  return 'neutral';
};

/*
 * This function is used to define the StatusBadge type.
*/
export default function StatusBadge({
  children,
  tone,
  className = '',
}: StatusBadgeProps) {
  const resolved =
    tone ?? (typeof children === 'string' ? toneFromStatus(children) : 'neutral');

  return (
    <span className={`ui-status-badge is-${resolved} ${className}`.trim()}>{children}</span>
  );
}
