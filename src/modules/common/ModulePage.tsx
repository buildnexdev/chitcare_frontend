import { useLocation } from 'react-router-dom';
import { findMenuLeaf, findMenuSection } from '../../constants/appMenu';
import '../../styles/employee-form.css';

export default function ModulePage() {
  const location = useLocation();
  const leaf = findMenuLeaf(location.pathname);
  const section = findMenuSection(location.pathname);
  const title = leaf?.label ?? 'Module';
  const sectionLabel = section?.label ?? 'Chit Care';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">{title}</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">{sectionLabel}</p>
        </div>
      </div>

      <div className="border rounded-3 p-4 bg-light">
        <p className="mb-2 fw-semibold">{title}</p>
        <p className="text-muted mb-0">
          This module is ready in the menu. Screen workflow for{' '}
          <strong>{title}</strong> under <strong>{sectionLabel}</strong> will be
          connected next.
        </p>
      </div>
    </div>
  );
}
