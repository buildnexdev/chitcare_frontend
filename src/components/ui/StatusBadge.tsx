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
export type StatusBadgeTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'draft'
  | 'neutral';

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
export const toneFromStatus = (value: string): StatusBadgeTone => {
  const key = value.trim().toLowerCase();
  if (
    [
      'active',
      'approved',
      'success',
      'verified',
      'commenced',
      'posted',
      'paid',
      'auctioned',
      'present',
      'configured',
      'accepted',
      'settled',
      'open',
      'completed',
      'honored',
      'honoured',
      'cleared',
      'resolved',
    ].includes(key)
  ) {
    return 'success';
  }
  if (key === 'draft') return 'draft';
  if (
    [
      'pending',
      'warning',
      'due',
      'matured',
      'submitted',
      'filed',
      'hearing',
      'half day',
      'late',
      'pending approval',
      'deposited',
      'issued',
      'in transit',
      'to be deposited',
      'to be cleared',
      'post dated',
      'in progress',
      'on notice',
      'not configured',
      'judgment',
    ].includes(key)
  ) {
    return 'warning';
  }
  if (
    [
      'rejected',
      'cancelled',
      'canceled',
      'closed',
      'failed',
      'inactive',
      'expired',
      'withdrawn',
      'absent',
      'unpaid',
      'blacklisted',
      'returned',
      'stopped',
      'bounced',
      'removed',
      'terminated',
      'resigned',
    ].includes(key)
  ) {
    return 'danger';
  }
  if (['renewed', 'running', 'info', 'processing', 'week off', 'leave', 'nps'].includes(key)) {
    return 'info';
  }
  if (key === 'ps') return 'success';
  return 'neutral';
};

/*
 * This function is used to define the statusClass type.
*/
export const statusClass = (value: string | null | undefined) => {
  const tone = toneFromStatus(String(value ?? ''));
  if (tone === 'success') return 'is-active';
  if (tone === 'draft') return 'is-draft';
  if (tone === 'warning') return 'is-pending';
  if (tone === 'danger') return 'is-inactive';
  if (tone === 'info') return 'is-info';
  return 'is-default';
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

/*
 * This function is used to define the StatusValue type.
*/
export function StatusValue({ value }: { value?: string | null }) {
  const text = String(value ?? '').trim();
  if (!text || text === '-') return <>-</>;
  return <StatusBadge>{text}</StatusBadge>;
}
