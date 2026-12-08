import type { ReactNode } from 'react';

type FilterPanelProps = {
  title?: string;
  children: ReactNode;
  className?: string;
};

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
