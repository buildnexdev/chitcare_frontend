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
  ChevronDown,
  Star,
  Users,
  UserCheck,
  UserRound,
  Wallet,
  Building2,
  FolderOpen,
  MapPin,
  Landmark,
} from 'lucide-react';
import BrandLogo from '../../components/brand/BrandLogo';
import {
  appMenu,
  findMenuSection,
  flattenMenuLeaves,
  getSectionById,
  pathMatchesLeaf,
  slugify,
  type AppMenuLeaf,
  type AppMenuNode,
  type AppMenuSection,
} from '../../constants/appMenu';
import {
  FAV_EVENT,
  readFavouritePaths,
  toggleFavouritePath,
} from '../../utils/menuFavourites';

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

const SECTIONS_KEY = 'chitsolution-sidebar-sections';
const GROUPS_KEY = 'chitsolution-sidebar-groups';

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

const groupIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  members: Users,
  guarantors: UserCheck,
  agent: UserRound,
  accounts: Wallet,
  staff: BriefcaseBusiness,
  'suite-file': FolderOpen,
  places: MapPin,
  banks: Landmark,
};

const isLeaf = (node: AppMenuLeaf | AppMenuNode): node is AppMenuLeaf => 'path' in node;

const sectionHasPath = (section: AppMenuSection, pathname: string) => {
  const walk = (nodes: Array<AppMenuLeaf | AppMenuNode>): boolean =>
    nodes.some((node) =>
      isLeaf(node) ? pathMatchesLeaf(pathname, node.path) : walk(node.children)
    );
  return walk(section.children);
};

const groupHasPath = (group: AppMenuNode, pathname: string) =>
  group.children.some((nested) => isLeaf(nested) && pathMatchesLeaf(pathname, nested.path));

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

const isFavouritesRoute = (pathname: string) =>
  pathname === '/hub/favourites' || pathname.startsWith('/hub/favourites/');

const resolveFocusedSectionId = (pathname: string): string | undefined => {
  if (isFavouritesRoute(pathname)) return undefined;
  const hubMatch = pathname.match(/^\/hub\/([^/]+)/);
  if (hubMatch?.[1] && hubMatch[1] !== 'favourites') {
    return hubMatch[1];
  }
  return findMenuSection(pathname)?.id;
};

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const closeOnMobile = () => {
    if (isMobileViewport()) onClose();
  };

  const moduleSections = useMemo(
    () => appMenu.filter((section) => section.id !== 'dashboard'),
    []
  );

  const favouritesMode = useMemo(
    () => isFavouritesRoute(location.pathname),
    [location.pathname]
  );

  const focusedSectionId = useMemo(
    () => resolveFocusedSectionId(location.pathname),
    [location.pathname]
  );

  const focusedSection = useMemo(() => {
    if (!focusedSectionId || focusedSectionId === 'dashboard') return undefined;
    return getSectionById(focusedSectionId);
  }, [focusedSectionId]);

  const hubGroupSlug = useMemo(() => {
    const match = location.pathname.match(/^\/hub\/[^/]+\/([^/]+)/);
    return match?.[1] ?? null;
  }, [location.pathname]);

  const activeSectionId = useMemo(
    () =>
      focusedSectionId && focusedSectionId !== 'dashboard'
        ? focusedSectionId
        : moduleSections.find((section) => sectionHasPath(section, location.pathname))?.id,
    [focusedSectionId, location.pathname, moduleSections]
  );

  const allLeaves = useMemo(() => flattenMenuLeaves(), []);

  const [favourites, setFavourites] = useState<string[]>(() => readFavouritePaths());
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const saved = readJson<Record<string, boolean>>(SECTIONS_KEY, {});
    return {
      ...Object.fromEntries(moduleSections.map((section) => [section.id, false])),
      ...saved,
      ...(activeSectionId ? { [activeSectionId]: true } : {}),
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
    const syncFavourites = (event: Event) => {
      const detail = (event as CustomEvent<string[]>).detail;
      setFavourites(Array.isArray(detail) ? detail : readFavouritePaths());
    };
    window.addEventListener(FAV_EVENT, syncFavourites);
    return () => window.removeEventListener(FAV_EVENT, syncFavourites);
  }, []);

  useEffect(() => {
    if (!activeSectionId) return;
    setOpenSections((current) => ({
      ...current,
      [activeSectionId]: true,
    }));

    const section = getSectionById(activeSectionId);
    if (!section) return;

    for (const child of section.children) {
      if (!isLeaf(child)) {
        const groupKey = `${section.id}:${child.label}`;
        if (groupHasPath(child, location.pathname)) {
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
    setFavourites(toggleFavouritePath(path));
  };

  const favouriteLeaves = useMemo(
    () =>
      favourites
        .map((path) => allLeaves.find((leaf) => leaf.path === path))
        .filter((leaf): leaf is AppMenuLeaf => Boolean(leaf)),
    [favourites, allLeaves]
  );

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

  const renderFocusedModuleTabs = (section: AppMenuSection) => (
    <>
      <div className="sidebar-section-label">{section.label}</div>
      {section.children.map((child) => {
        if (isLeaf(child)) {
          const Icon = sectionIcons[section.id] ?? Database;
          const active = pathMatchesLeaf(location.pathname, child.path);
          return (
            <div
              key={child.path}
              className={`sidebar-group${active ? ' is-current' : ''}`}
            >
              <NavLink
                to={child.path}
                className={() => `sidebar-group-toggle${active ? ' active' : ''}`}
                end={child.path.split('/').length <= 3}
                onClick={closeOnMobile}
                title={child.label}
              >
                <span className="sidebar-group-toggle-main">
                  <span className="sidebar-group-icon">
                    <Icon size={16} />
                  </span>
                  <span>{child.label}</span>
                </span>
              </NavLink>
            </div>
          );
        }

        const slug = slugify(child.label);
        const soleLeaf =
          child.children.length === 1 && isLeaf(child.children[0]) ? child.children[0] : null;
        const to = soleLeaf ? soleLeaf.path : `/hub/${section.id}/${slug}`;
        const Icon = groupIcons[slug] ?? Building2;
        const active = hubGroupSlug === slug || groupHasPath(child, location.pathname);

        return (
          <div
            key={`${section.id}:${child.label}`}
            className={`sidebar-group${active ? ' is-current' : ''}`}
          >
            <NavLink
              to={to}
              className={() => `sidebar-group-toggle${active ? ' active' : ''}`}
              onClick={closeOnMobile}
              title={child.label}
            >
              <span className="sidebar-group-toggle-main">
                <span className="sidebar-group-icon">
                  <Icon size={16} />
                </span>
                <span>{child.label}</span>
              </span>
            </NavLink>
          </div>
        );
      })}
    </>
  );

  const renderAllModules = () => (
    <>
      <div className="sidebar-section-label">Modules</div>
      {moduleSections.map((section) => {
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
                  const groupActive = groupHasPath(child, location.pathname);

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
  );

  return (
    <aside className={`app-sidebar ${isOpen ? '' : 'is-collapsed'}`} aria-label="Application menu">
      <div className="sidebar-brand">
        <NavLink
          to="/dashboard/overview"
          className="sidebar-brand-mark"
          onClick={closeOnMobile}
          aria-label="Chit Solution — Overall Dashboard"
        >
          <BrandLogo variant="lockup" />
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

      <nav className="sidebar-nav" aria-label="Main">
        {favouritesMode ? (
          <div className="sidebar-group sidebar-group--favs">
            <div className="sidebar-section-label">Favourites</div>
            {favouriteLeaves.length > 0 ? (
              <div className="sidebar-submenu is-static">
                {favouriteLeaves.map((leaf) => renderLeafLink(leaf, 'sidebar-sublink'))}
              </div>
            ) : (
              <p className="sidebar-fav-empty">
                No favourites yet. Star pages from other modules to pin them here.
              </p>
            )}
          </div>
        ) : focusedSection ? (
          renderFocusedModuleTabs(focusedSection)
        ) : (
          renderAllModules()
        )}
      </nav>

      <div className="sidebar-foot">
        <span>
          {favouritesMode
            ? `${favouriteLeaves.length} favourites`
            : focusedSection
              ? `${focusedSection.children.length} tabs`
              : `${moduleSections.length} modules`}
        </span>
        <span>Menu</span>
      </div>
    </aside>
  );
}
