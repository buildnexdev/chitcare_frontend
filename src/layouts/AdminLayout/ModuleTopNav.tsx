/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the module top nav for the layouts admin layout.
 */
import { type ComponentType } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  BriefcaseBusiness,
  Database,
  Home,
  PieChart,
  Settings2,
  Shield,
} from 'lucide-react';
import { appMenu, findMenuSection, flattenMenuLeaves } from '../../constants/appMenu';
import { usePermissions } from '../../permissions/PermissionContext';

/*
 * This function is used to define the NavItem type.
*/
type NavItem = {
  id: string;
  label: string;
  to: string;
  Icon: ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
};

const iconBySection: Record<
  string,
  ComponentType<{ size?: number; className?: string; strokeWidth?: number }>
> = {
  masters: Database,
  transactions: ArrowLeftRight,
  utilities: Settings2,
  reports: BarChart3,
  consolidation: PieChart,
  security: Shield,
  hr: BriefcaseBusiness,
};

/** Top modules in legacy ERP order; Dashboard stays via logo / sidebar. */
const TOP_ORDER = [
  'masters',
  'transactions',
  'utilities',
  'reports',
  'consolidation',
  'security',
  'hr',
] as const;

const topItems: NavItem[] = [
  {
    id: 'favourites',
    label: 'Favourites',
    to: '/hub/favourites',
    Icon: Home,
  },
  ...TOP_ORDER.map((id) => {
    const section = appMenu.find((item) => item.id === id);
    return {
      id,
      label: section?.label ?? id,
      to: `/hub/${id}`,
      Icon: iconBySection[id] ?? Database,
    };
  }),
];

/*
 * This function is used to define the ModuleTopNavProps type.
*/
type ModuleTopNavProps = {
  onNavigate?: () => void;
};

/*
 * This function is used to define the ModuleTopNav type.
*/
export default function ModuleTopNav({ onNavigate }: ModuleTopNavProps) {
  const location = useLocation();
  const { canView } = usePermissions();
  const activeSection = findMenuSection(location.pathname);
  const hubMatch = location.pathname.match(/^\/hub\/([^/]+)/);
  const hubSectionId = hubMatch?.[1];
  const visibleItems = topItems.filter((item) => {
    if (item.id === 'favourites') return true;
    const section = appMenu.find((entry) => entry.id === item.id);
    if (!section) return false;
    return flattenMenuLeaves([section]).some((leaf) => canView(leaf.path));
  });

  return (
    <nav className="module-top-nav" aria-label="Modules">
      <div className="module-top-nav-inner">
        {visibleItems.map((item) => {
          const isHubActive = hubSectionId === item.id;
          const isSectionActive =
            item.id !== 'favourites' && activeSection?.id === item.id && !hubSectionId;
          const active = isHubActive || isSectionActive;

          return (
            <NavLink
              key={item.id}
              to={item.to}
              className={() => `module-top-nav-item${active ? ' is-active' : ''}`}
              title={item.label}
              onClick={() => onNavigate?.()}
            >
              <item.Icon size={15} strokeWidth={1.75} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
