/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the filter panel for the components ui.
 */
import type { ReactNode } from 'react';

/*
 * This function is used to define the FilterPanelProps type.
*/
type FilterPanelProps = {
  title?: string;
  children: ReactNode;
  className?: string;
};

/*
 * This function is used to define the FilterPanel type.
*/
export default function FilterPanel({
  title = 'Filters',
  children,
  className = '',
}: FilterPanelProps) {
  return (
    <div className={`ui-filter-panel ${className}`.trim()}>
      {title ? <div className="ui-filter-panel-title">{title}</div> : null}
      {children}
    </div>
  );
}
