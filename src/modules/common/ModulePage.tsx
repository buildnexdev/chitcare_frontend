/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the module page for the common.
 */
import { Construction } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { EmptyState, PageHeader, StatusBadge } from '../../components/ui';
import { findMenuLeaf, findMenuParentLabel, findMenuSection } from '../../constants/appMenu';
import { resolveBackNavigation } from '../../utils/backNavigation';

/*
 * This function is used to define the ModulePage type.
*/
export default function ModulePage() {
  const location = useLocation();
  const leaf = findMenuLeaf(location.pathname);
  const section = findMenuSection(location.pathname);
  const title = leaf?.label ?? 'Module';
  const trail = findMenuParentLabel(location.pathname) ?? section?.label ?? 'Chit Solution';
  const nav = resolveBackNavigation(location.pathname);

  return (
    <div>
      <PageHeader
        title={title}
        description={`${trail} · Screen is registered in Chit Solution navigation.`}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : undefined}
        actions={<StatusBadge tone="warning">Under development</StatusBadge>}
      />
      <EmptyState
        icon={<Construction size={28} />}
        title={`${title} is under development`}
        description={`This page is part of the ${trail} module inventory. Navigation and permissions are wired; the business workflow will be connected without inventing data or processes.`}
      />
    </div>
  );
}
