/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the module page for the pages.
 */
import { useLocation } from 'react-router-dom';
import { EmptyState, PageHeader } from '../components/ui';
import { findMenuLeaf, findMenuSection } from '../config/appMenu';

/*
 * This function is used to define the ModulePage type.
*/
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
