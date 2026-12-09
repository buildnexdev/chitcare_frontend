import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  backTo?: string | null;
  backLabel?: string;
};

export default function PageHeader({
  title,
  description,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`ui-page-header ${className}`.trim()}>
      <div className="ui-page-header-copy">
        <h2 className="ui-page-header-title">{title}</h2>
        {description ? <p className="ui-page-header-desc">{description}</p> : null}
      </div>
      {actions ? <div className="ui-page-header-actions">{actions}</div> : null}
    </div>
  );
}
