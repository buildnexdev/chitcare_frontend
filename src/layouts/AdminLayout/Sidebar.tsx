import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  ArrowLeftRight,
  Shield,
  Settings2,
  BarChart3,
  PieChart,
  BriefcaseBusiness,
  X,
  IndianRupee,
  ChevronDown,
  Search,
  Star,
} from 'lucide-react';
import {
  appMenu,
  flattenMenuLeaves,
  pathMatchesLeaf,
  type AppMenuLeaf,
  type AppMenuNode,
  type AppMenuSection,
} from '../../constants/appMenu';

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

const SECTIONS_KEY = 'chitsolution-sidebar-sections';
const GROUPS_KEY = 'chitsolution-sidebar-groups';
const FAV_KEY = 'chitsolution-menu-favourites';

const sectionIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  dashboard: LayoutDashboard,
  masters: Database,
  transactions: ArrowLeftRight,
  security: Shield,
  utilities: Settings2,
  reports: BarChart3,
  consolidation: PieChart,
  hr: BriefcaseBusiness,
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

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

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

  const allLeaves = useMemo(() => flattenMenuLeaves(), []);

  const [menuQuery, setMenuQuery] = useState('');
  const [favourites, setFavourites] = useState<string[]>(() => readJson(FAV_KEY, []));
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const saved = readJson<Record<string, boolean>>(SECTIONS_KEY, {});
    return {
      ...Object.fromEntries(appMenu.map((section) => [section.id, false])),
      ...saved,
      [activeSectionId ?? 'dashboard']: true,
    };
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    readJson(GROUPS_KEY, {})
  );

  useEffect(() => {
    localStorage.setItem(SECTIONS_KEY, JSON.stringify(openSections));
  }, [openSections]);

  useEffect(() => {
    localStorage.setItem(GROUPS_KEY, JSON.stringify(openGroups));
  }, [openGroups]);

  useEffect(() => {
    localStorage.setItem(FAV_KEY, JSON.stringify(favourites));
  }, [favourites]);

  useEffect(() => {
    if (!activeSectionId) return;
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

  const toggleFavourite = (path: string) => {
    setFavourites((current) =>
      current.includes(path) ? current.filter((item) => item !== path) : [...current, path]
    );
  };

  const favouriteLeaves = useMemo(
    () =>
      favourites
        .map((path) => allLeaves.find((leaf) => leaf.path === path))
        .filter((leaf): leaf is AppMenuLeaf => Boolean(leaf)),
    [favourites, allLeaves]
  );

  const searchResults = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return [];
    return allLeaves
      .filter((leaf) => leaf.label.toLowerCase().includes(q) || leaf.path.toLowerCase().includes(q))
      .slice(0, 40);
  }, [menuQuery, allLeaves]);

  const renderLeafLink = (child: AppMenuLeaf, className: string) => {
    const isFav = favourites.includes(child.path);
    const active = pathMatchesLeaf(location.pathname, child.path);
    return (
      <div key={child.path} className={`sidebar-leaf-row${active ? ' is-active' : ''}`}>
        <NavLink
          to={child.path}
          className={() => `${className}${active ? ' active' : ''}`}
          end={child.path.split('/').length <= 3}
          onClick={closeOnMobile}
          title={child.label}
        >
          <span className="sidebar-leaf-dot" aria-hidden="true" />
          <span className="sidebar-leaf-label">{child.label}</span>
        </NavLink>
        <button
          type="button"
          className={`sidebar-fav-btn${isFav ? ' is-active' : ''}`}
          title={isFav ? 'Remove favourite' : 'Add favourite'}
          aria-label={isFav ? 'Remove favourite' : 'Add favourite'}
          onClick={() => toggleFavourite(child.path)}
        >
          <Star size={12} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>
    );
  };

  return (
    <aside className={`app-sidebar ${isOpen ? '' : 'is-collapsed'}`} aria-label="Application menu">
      <div className="sidebar-brand">
        <NavLink to="/dashboard/overview" className="sidebar-brand-mark" onClick={closeOnMobile}>
          <span className="sidebar-brand-icon" aria-hidden="true">
            <IndianRupee size={18} strokeWidth={2.35} />
          </span>
          <div className="sidebar-brand-copy">
            <div className="sidebar-brand-name">
              Chit Solution
              <span>BuildNexDev</span>
            </div>
            <div className="sidebar-subtitle">Chit Fund ERP</div>
          </div>
        </NavLink>

        <button
          type="button"
          className="sidebar-close-btn d-lg-none"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <X size={14} />
        </button>
      </div>

      <div className="sidebar-search">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          value={menuQuery}
          onChange={(event) => setMenuQuery(event.target.value)}
          placeholder="Search menu…"
          aria-label="Search menu"
        />
        {menuQuery.trim() ? (
          <button
            type="button"
            className="sidebar-search-clear"
            onClick={() => setMenuQuery('')}
            aria-label="Clear search"
          >
            <X size={12} />
          </button>
        ) : null}
      </div>

      <nav className="sidebar-nav" aria-label="Main">
        {menuQuery.trim() ? (
          <div className="sidebar-search-results">
            <div className="sidebar-section-label">Search results</div>
            {searchResults.length === 0 ? (
              <div className="sidebar-empty-hint">No matching pages</div>
            ) : (
              searchResults.map((leaf) => renderLeafLink(leaf, 'sidebar-sublink'))
            )}
          </div>
        ) : (
          <>
            {favouriteLeaves.length > 0 ? (
              <div className="sidebar-group sidebar-group--favs">
                <div className="sidebar-section-label">Favourites</div>
                <div className="sidebar-submenu is-static">
                  {favouriteLeaves.map((leaf) => renderLeafLink(leaf, 'sidebar-sublink'))}
                </div>
              </div>
            ) : null}

            <div className="sidebar-section-label">Modules</div>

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
                <div
                  key={section.id}
                  className={`sidebar-group${sectionOpen ? ' is-open' : ''}${
                    sectionActive ? ' is-current' : ''
                  }`}
                >
                  <button
                    type="button"
                    className={`sidebar-group-toggle${sectionActive ? ' active' : ''}${
                      sectionOpen ? ' is-open' : ''
                    }`}
                    onClick={() => toggleSection(section)}
                    aria-expanded={soleLeaf ? undefined : sectionOpen}
                    title={section.label}
                  >
                    <span className="sidebar-group-toggle-main">
                      <span className="sidebar-group-icon">
                        <Icon size={16} />
                      </span>
                      <span>{section.label}</span>
                    </span>
                    {!soleLeaf ? (
                      <ChevronDown
                        size={15}
                        strokeWidth={2.2}
                        className={`sidebar-chevron${showChildren ? ' is-open' : ''}`}
                      />
                    ) : null}
                  </button>

                  {showChildren ? (
                    <div className="sidebar-submenu">
                      {section.children.map((child) => {
                        if (isLeaf(child)) {
                          return renderLeafLink(child, 'sidebar-sublink');
                        }

                        const groupKey = `${section.id}:${child.label}`;
                        const groupOpen = Boolean(openGroups[groupKey]);
                        const groupActive = child.children.some(
                          (nested) =>
                            isLeaf(nested) && pathMatchesLeaf(location.pathname, nested.path)
                        );

                        return (
                          <div
                            key={groupKey}
                            className={`sidebar-nested-group${groupOpen ? ' is-open' : ''}${
                              groupActive ? ' is-current' : ''
                            }`}
                          >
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

                            {groupOpen ? (
                              <div className="sidebar-nested-menu">
                                {child.children.map((nested) =>
                                  isLeaf(nested)
                                    ? renderLeafLink(nested, 'sidebar-nested-link')
                                    : null
                                )}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </>
        )}
      </nav>

      <div className="sidebar-foot">
        <span>{appMenu.length} modules</span>
        <span>Menu</span>
      </div>
    </aside>
  );
}
