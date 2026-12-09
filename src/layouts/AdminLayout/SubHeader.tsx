import { Link } from 'react-router-dom';
import type { BreadcrumbItem } from '../../components/ui';

type SubHeaderProps = {
  sectionLabel: string;
  pageLabel?: string;
  backTo?: string | null;
  backLabel?: string;
  crumbs?: BreadcrumbItem[];
};

export default function SubHeader({
  sectionLabel,
  pageLabel,
  crumbs,
}: SubHeaderProps) {
  const trail = pageLabel ? `${sectionLabel} > ${pageLabel}` : sectionLabel;
  const items =
    crumbs && crumbs.length > 0
      ? crumbs
      : [
          { label: sectionLabel },
          ...(pageLabel ? [{ label: pageLabel }] : []),
        ];

  return (
    <div className="app-subheader" aria-label="Breadcrumb">
      <div className="app-subheader-row">
        <nav className="app-subheader-trail">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <span key={`${item.label}-${index}`} className="app-subheader-crumb">
                {index > 0 ? (
                  <span className="app-subheader-sep" aria-hidden="true">
                    &gt;
                  </span>
                ) : null}
                {item.to && !isLast ? (
                  <Link to={item.to} className="app-subheader-link">
                    {item.label}
                  </Link>
                ) : (
                  <span className={isLast ? 'app-subheader-page' : 'app-subheader-section'}>
                    {item.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>
      </div>
      <span className="app-subheader-path visually-hidden">{trail}</span>
    </div>
  );
}
