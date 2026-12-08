import { useLocation } from 'react-router-dom';
import { EmptyState, PageHeader } from '../components/ui';
import { findMenuLeaf, findMenuSection } from '../config/appMenu';

export default function ModulePage() {
  const location = useLocation();
  const leaf = findMenuLeaf(location.pathname);
  const section = findMenuSection(location.pathname);
  const title = leaf?.label ?? 'Module';
  const sectionLabel = section?.label ?? 'Chit Solution';

  return (
    <div>
      <PageHeader
        title={title}
        description={`${sectionLabel} · Module placeholder ready for workflow connection.`}
      />
      <EmptyState
        title={`${title} coming soon`}
        description={`This module is available in the menu. The ${title} workflow under ${sectionLabel} will be connected next.`}
      />
    </div>
  );
}
