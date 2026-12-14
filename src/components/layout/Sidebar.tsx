/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sidebar for the components layout.
 */
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Database,
  Users,
  ShieldCheck,
  Layers3,
  Gavel,
  Wallet,
  ArrowLeftRight,
  UserRoundCog,
  BookOpen,
  Landmark,
  BriefcaseBusiness,
  Scale,
  BarChart3,
  Bell,
  KeyRound,
  Settings2,
  X,
  Leaf,
  ChevronDown,
} from 'lucide-react';
import {
  appMenu,
  type AppMenuLeaf,
  type AppMenuNode,
  type AppMenuSection,
} from '../../config/appMenu';

/*
 * This function is used to define the SidebarProps type.
*/
type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

const sectionIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  dashboard: LayoutDashboard,
  organization: Building2,
  masters: Database,
  subscriber: Users,
  guarantor: ShieldCheck,
  'chit-group': Layers3,
  auction: Gavel,
  collection: Wallet,
  transaction: ArrowLeftRight,
  agent: UserRoundCog,
  tr: BookOpen,
  financial: Landmark,
  hr: BriefcaseBusiness,
  'suite-file-masters': Scale,
  legal: Scale,
  mis: BarChart3,
  notices: Bell,
  'user-access': KeyRound,
  settings: Settings2,
};

/*
 * This function is used to define the isLeaf type.
*/
const isLeaf = (node: AppMenuLeaf | AppMenuNode): node is AppMenuLeaf => 'path' in node;

/*
 * This function is used to define the sectionHasPath type.
*/
const sectionHasPath = (section: AppMenuSection, pathname: string) => {
  const walk = (nodes: Array<AppMenuLeaf | AppMenuNode>): boolean =>
    nodes.some((node) =>
      isLeaf(node) ? node.path === pathname : walk(node.children)
    );
  return walk(section.children);
};

/*
 * This function is used to define the Sidebar type.
*/
export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const activeSectionId = useMemo(
    () => appMenu.find((section) => sectionHasPath(section, location.pathname))?.id,
    [location.pathname]
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(appMenu.map((section) => [section.id, section.id === 'dashboard']))
  );
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!activeSectionId) return;
    setOpenSections((current) => ({ ...current, [activeSectionId]: true }));

    const section = appMenu.find((item) => item.id === activeSectionId);
    if (!section) return;

    for (const child of section.children) {
      if (!isLeaf(child)) {
        const groupKey = `${section.id}:${child.label}`;
        const matches = child.children.some(
          (nested) => isLeaf(nested) && nested.path === location.pathname
        );
        if (matches) {
          setOpenGroups((current) => ({ ...current, [groupKey]: true }));
        }
      }
    }
  }, [activeSectionId, location.pathname]);

  const toggleSection = (id: string) => {
    setOpenSections((current) => ({ ...current, [id]: !current[id] }));
  };

  const toggleGroup = (key: string) => {
    setOpenGroups((current) => ({ ...current, [key]: !current[key] }));
  };

  return (
    <aside className={`app-sidebar ${isOpen ? '' : 'is-collapsed'}`}>
      <div className="sidebar-brand">
        <div>
          <NavLink to="/dashboard/overview" className="sidebar-brand-mark" onClick={onClose}>
            <span className="sidebar-brand-icon">
              <Leaf size={16} />
            </span>
            <div className="sidebar-brand-name">
              CHIT SOLUTION
              <span>BuildNexDev</span>
            </div>
          </NavLink>
          <div className="sidebar-subtitle">Chit ERP Platform</div>
        </div>

        <button
          type="button"
          className="sidebar-close-btn d-lg-none"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <X size={14} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Menu</div>

        {appMenu.map((section) => {
          const Icon = sectionIcons[section.id] ?? Database;
          const sectionOpen = Boolean(openSections[section.id]);
          const sectionActive = activeSectionId === section.id;

          return (
            <div key={section.id} className="sidebar-group">
              <button
                type="button"
                className={`sidebar-group-toggle${sectionActive ? ' active' : ''}`}
                onClick={() => toggleSection(section.id)}
                aria-expanded={sectionOpen}
              >
                <span className="sidebar-group-toggle-main">
                  <Icon size={18} />
                  <span>{section.label}</span>
                </span>
                <ChevronDown
                  size={16}
                  className={`sidebar-chevron${sectionOpen ? ' is-open' : ''}`}
                />
              </button>

              {sectionOpen && (
                <div className="sidebar-submenu">
                  {section.children.map((child) => {
                    if (isLeaf(child)) {
                      return (
                        <NavLink
                          key={child.path}
                          to={child.path}
                          className={({ isActive }) =>
                            `sidebar-sublink${isActive ? ' active' : ''}`
                          }
                          onClick={onClose}
                          title={child.label}
                        >
                          <span>{child.label}</span>
                        </NavLink>
                      );
                    }

                    const groupKey = `${section.id}:${child.label}`;
                    const groupOpen = Boolean(openGroups[groupKey]);
                    const groupActive = child.children.some(
                      (nested) => isLeaf(nested) && nested.path === location.pathname
                    );

                    return (
                      <div key={groupKey} className="sidebar-nested-group">
                        <button
                          type="button"
                          className={`sidebar-nested-toggle${groupActive ? ' active' : ''}`}
                          onClick={() => toggleGroup(groupKey)}
                          aria-expanded={groupOpen}
                        >
                          <span>{child.label}</span>
                          <ChevronDown
                            size={14}
                            className={`sidebar-chevron${groupOpen ? ' is-open' : ''}`}
                          />
                        </button>

                        {groupOpen && (
                          <div className="sidebar-nested-menu">
                            {child.children.map((nested) =>
                              isLeaf(nested) ? (
                                <NavLink
                                  key={nested.path}
                                  to={nested.path}
                                  className={({ isActive }) =>
                                    `sidebar-nested-link${isActive ? ' active' : ''}`
                                  }
                                  onClick={onClose}
                                  title={nested.label}
                                >
                                  <span>{nested.label}</span>
                                </NavLink>
                              ) : null
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
