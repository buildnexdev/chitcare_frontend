import type { ReactNode } from 'react';

export type StatusBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

type StatusBadgeProps = {
  children: ReactNode;
  tone?: StatusBadgeTone;
  className?: string;
};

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
