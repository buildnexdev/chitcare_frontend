/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the alert banner for the components ui.
 */
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

/*
 * This function is used to define the AlertBannerTone type.
*/
export type AlertBannerTone = 'info' | 'success' | 'warning' | 'danger';

/*
 * This function is used to define the AlertBannerProps type.
*/
type AlertBannerProps = {
  tone?: AlertBannerTone;
  title?: ReactNode;
  children?: ReactNode;
  onClose?: () => void;
  className?: string;
};

const ICONS: Record<AlertBannerTone, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

/*
 * This function is used to define the AlertBanner type.
*/
export default function AlertBanner({
  tone = 'info',
  title,
  children,
  onClose,
  className = '',
}: AlertBannerProps) {
  const Icon = ICONS[tone];

  return (
    <div
      className={`ui-alert ui-alert--${tone} ${className}`.trim()}
      role="alert"
      aria-live="polite"
    >
      <div className="ui-alert-icon" aria-hidden="true">
        <Icon size={16} strokeWidth={2.2} />
      </div>
      <div className="ui-alert-body">
        {title ? <div className="ui-alert-title">{title}</div> : null}
        {children ? <div className="ui-alert-message">{children}</div> : null}
      </div>
      {onClose ? (
        <button type="button" className="ui-alert-close" aria-label="Dismiss" onClick={onClose}>
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}
