import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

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
  backTo,
  backLabel = 'Back',
}: PageHeaderProps) {
  return (
    <div className={`ui-page-header ${className}`.trim()}>
      <div className="ui-page-header-copy">
        {backTo ? (
          <Link to={backTo} className="ui-page-header-back">
            <ArrowLeft size={14} strokeWidth={2.25} />
            <span>{backLabel}</span>
          </Link>
        ) : null}
        <h2 className="ui-page-header-title">{title}</h2>
        {description ? <p className="ui-page-header-desc">{description}</p> : null}
      </div>
      {actions ? <div className="ui-page-header-actions">{actions}</div> : null}
    </div>
  );
}
