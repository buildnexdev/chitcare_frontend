/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the empty state for the components ui.
 */
import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

/*
 * This function is used to define the EmptyStateProps type.
*/
type EmptyStateProps = {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
};

/*
 * This function is used to define the EmptyState type.
*/
export default function EmptyState({
  title = 'Nothing here yet',
  description = 'Data will appear once records are available.',
  icon,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`ui-empty-state ${className}`.trim()}>
      <div className="ui-empty-state-icon" aria-hidden="true">
        {icon ?? <Inbox size={20} />}
      </div>
      <h3 className="ui-empty-state-title">{title}</h3>
      {description ? <p className="ui-empty-state-desc">{description}</p> : null}
      {action}
    </div>
  );
}
