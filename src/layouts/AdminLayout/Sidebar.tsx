import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  pathMatchesLeaf,
  type AppMenuLeaf,
  type AppMenuNode,
  type AppMenuSection,
} from '../../constants/appMenu';

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

const sectionIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  dashboard: LayoutDashboard,
  organization: Building2,
  masters: Database,
  'suite-file-masters': Scale,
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
  legal: Scale,
  mis: BarChart3,
  notices: Bell,
  'user-access': KeyRound,
  settings: Settings2,
};

const isLeaf = (node: AppMenuLeaf | AppMenuNode): node is AppMenuLeaf => 'path' in node;

const sectionHasPath = (section: AppMenuSection, pathname: string) => {
  const walk = (nodes: Array<AppMenuLeaf | AppMenuNode>): boolean =>
    nodes.some((node) =>
      isLeaf(node) ? pathMatchesLeaf(pathname, node.path) : walk(node.children)
    );
  return walk(section.children);
};

const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 991.98px)').matches;

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const closeOnMobile = () => {
    if (isMobileViewport()) onClose();
  };
  const activeSectionId = useMemo(
    () => appMenu.find((section) => sectionHasPath(section, location.pathname))?.id,
    [location.pathname]
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      appMenu.map((section) => [section.id, section.id === (activeSectionId ?? 'dashboard')])
    )
  );
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!activeSectionId) return;
    // Keep other sections' open/closed state; only ensure the active section is expanded.
    setOpenSections((current) => ({
      ...current,
      [activeSectionId]: true,
    }));

    const section = appMenu.find((item) => item.id === activeSectionId);
    if (!section) return;

    for (const child of section.children) {
      if (!isLeaf(child)) {
        const groupKey = `${section.id}:${child.label}`;
        const matches = child.children.some(
          (nested) => isLeaf(nested) && pathMatchesLeaf(location.pathname, nested.path)
        );
        if (matches) {
          setOpenGroups((current) => ({ ...current, [groupKey]: true }));
        }
      }
    }
  }, [activeSectionId, location.pathname]);

  const toggleSection = (section: AppMenuSection) => {
    const willOpen = !openSections[section.id];
    setOpenSections((current) => ({
      ...current,
      [section.id]: willOpen,
    }));

    if (willOpen) {
      const onlyLeaf =
        section.children.length === 1 && isLeaf(section.children[0])
          ? section.children[0]
          : null;
      if (onlyLeaf && location.pathname !== onlyLeaf.path) {
        navigate(onlyLeaf.path);
        closeOnMobile();
      }
    }
  };

  const toggleGroup = (key: string) => {
    setOpenGroups((current) => ({ ...current, [key]: !current[key] }));
  };

  return (
    <aside className={`app-sidebar ${isOpen ? '' : 'is-collapsed'}`}>
      <div className="sidebar-brand">
        <div>
          <NavLink to="/dashboard/overview" className="sidebar-brand-mark" onClick={closeOnMobile}>
            <span className="sidebar-brand-icon">
              <Leaf size={18} strokeWidth={1.75} />
            </span>
            <div className="sidebar-brand-name">
              buildnexdev
              <span>chitcare</span>
            </div>
          </NavLink>
          <div className="sidebar-subtitle">Chit Care Platform</div>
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

      <nav className="sidebar-nav" aria-label="Main">
        <div className="sidebar-section-label">Menu</div>

        {appMenu.map((section) => {
          const Icon = sectionIcons[section.id] ?? Database;
          const sectionOpen = Boolean(openSections[section.id]);
          const sectionActive = activeSectionId === section.id;
          const soleLeaf =
            section.children.length === 1 && isLeaf(section.children[0])
              ? section.children[0]
              : null;
          const showChildren = sectionOpen && !soleLeaf;

          return (
            <div key={section.id} className="sidebar-group">
              <button
                type="button"
                className={`sidebar-group-toggle${sectionActive ? ' active' : ''}`}
                onClick={() => toggleSection(section)}
                aria-expanded={soleLeaf ? undefined : sectionOpen}
              >
                <span className="sidebar-group-toggle-main">
                  <Icon size={18} />
                  <span>{section.label}</span>
                </span>
                <ChevronDown
                  size={16}
                  strokeWidth={2}
                  className={`sidebar-chevron${showChildren ? ' is-open' : ''}`}
                />
              </button>

              {showChildren && (
                <div className="sidebar-submenu">
                  {section.children.map((child) => {
                    if (isLeaf(child)) {
                      return (
                        <NavLink
                          key={child.path}
                          to={child.path}
                          className={() =>
                            `sidebar-sublink${
                              pathMatchesLeaf(location.pathname, child.path) ? ' active' : ''
                            }`
                          }
                          end={child.path === '/suite-file-masters/overview'}
                          onClick={closeOnMobile}
                          title={child.label}
                        >
                          <span>{child.label}</span>
                        </NavLink>
                      );
                    }

                    const groupKey = `${section.id}:${child.label}`;
                    const groupOpen = Boolean(openGroups[groupKey]);
                    const groupActive = child.children.some(
                      (nested) =>
                        isLeaf(nested) && pathMatchesLeaf(location.pathname, nested.path)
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
                                  className={() =>
                                    `sidebar-nested-link${
                                      pathMatchesLeaf(location.pathname, nested.path)
                                        ? ' active'
                                        : ''
                                    }`
                                  }
                                  onClick={closeOnMobile}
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
