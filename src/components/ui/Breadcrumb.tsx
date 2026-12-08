import { Link } from 'react-router-dom';

export type BreadcrumbItem = {
  label: string;
  to?: string;
};

type BreadcrumbProps = {
  items: BreadcrumbItem[];
  className?: string;
};

export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  if (!items.length) return null;

  return (
    <nav className={`ui-breadcrumb ${className}`.trim()} aria-label="Breadcrumb">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <span key={`${item.label}-${index}`} className="d-inline-flex align-items-center">
            {index > 0 ? <span className="ui-breadcrumb-sep">&gt;</span> : null}
            {item.to && !isLast ? (
              <Link to={item.to} className="ui-breadcrumb-item">
                {item.label}
              </Link>
            ) : (
              <span className={`ui-breadcrumb-item${isLast ? ' is-current' : ''}`}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
