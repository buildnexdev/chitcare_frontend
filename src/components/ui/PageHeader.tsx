/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the page header for the components ui.
 */
import type { ComponentType, ReactNode } from 'react';

/*
 * This function is used to define the PageHeaderProps type.
*/
type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  backTo?: string | null;
  backLabel?: string;
  icon?: ComponentType<{ size?: number; strokeWidth?: number }>;
};

/*
 * This function is used to define the PageHeader type.
*/
export default function PageHeader({
  title,
  description,
  actions,
  className = '',
  icon: Icon,
}: PageHeaderProps) {
  return (
    <div className={`ui-page-header ${className}`.trim()}>
      <div className={`ui-page-header-copy${Icon ? ' has-icon' : ''}`}>
        {Icon ? (
          <span className="ui-page-header-icon" aria-hidden="true">
            <Icon size={22} strokeWidth={1.9} />
          </span>
        ) : null}
        <div className="ui-page-header-text">
          <h2 className="ui-page-header-title">{title}</h2>
          {description ? <p className="ui-page-header-desc">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="ui-page-header-actions">{actions}</div> : null}
    </div>
  );
}
