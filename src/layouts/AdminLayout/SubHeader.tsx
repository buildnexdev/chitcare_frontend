/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sub header for the layouts admin layout.
 */
import { Link } from 'react-router-dom';
import type { BreadcrumbItem } from '../../components/ui';

/*
 * This function is used to define the SubHeaderProps type.
*/
type SubHeaderProps = {
  sectionLabel: string;
  pageLabel?: string;
  backTo?: string | null;
  backLabel?: string;
  crumbs?: BreadcrumbItem[];
};

/*
 * This function is used to define the SubHeader type.
*/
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
