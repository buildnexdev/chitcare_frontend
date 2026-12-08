import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

type ErrorStateProps = {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export default function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this data. Please try again.',
  icon,
  action,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`ui-error-state ${className}`.trim()} role="alert">
      <div className="ui-error-state-icon" aria-hidden="true">
        {icon ?? <AlertTriangle size={20} />}
      </div>
      <h3 className="ui-error-state-title">{title}</h3>
      {description ? <p className="ui-error-state-desc">{description}</p> : null}
      {action}
    </div>
  );
}
