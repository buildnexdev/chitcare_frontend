/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sidebar for the layouts admin layout.
 */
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
  List,
  SlidersHorizontal,
  FileX2,
  Settings,
  FileBarChart2,
  HandCoins,
  Scale,
  TrendingUp,
  Gavel,
  CalendarDays,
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
import { usePermissions } from '../../permissions/PermissionContext';
import { filterSectionByView } from '../../permissions/routeAccess';

/*
 * This function is used to define the SidebarProps type.
*/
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

/*
 * This function is used to define the IconType type.
*/
type IconType = ComponentType<{ size?: number; className?: string }>;

const leafIcons: Record<string, IconType> = {
  '/organization/branch-management/add': Building2,
  '/organization/branch-management': Building2,
  '/organization/branch-wise-settings': SlidersHorizontal,
  '/settings/receipt-cancellation/add': FileX2,
  '/settings/receipt-cancellation': FileX2,
  '/settings/general-settings': Settings,
};

/**
 * A tab shown in the focused sidebar. `also` lists extra routes (e.g. the entry form of a list)
 * that are folded into this tab: hidden from the sidebar and highlighting this tab instead.
 */
type FocusedTab = string | { path: string; label: string; also: string[] };

/** Optional sub-headings for sections whose pages are listed flat in the focused sidebar. */
const leafGroups: Record<string, { label: string; tabs: FocusedTab[] }[]> = {
  security: [
    {
      label: '',
      tabs: [
        {
          path: '/user-access/role-management',
          label: 'Role',
          also: ['/user-access/role-management/add'],
        },
        { path: '/user-access/user-access-control', label: 'Role Permission', also: [] },
        {
          path: '/user-access/user-creation',
          label: 'User Creation',
          also: ['/user-access/user-creation/add'],
        },
        { path: '/user-access/login-history', label: 'Login History', also: [] },
        { path: '/user-access/audit-logs', label: 'Audit History', also: [] },
      ],
    },
  ],
  utilities: [
    {
      label: 'Branch',
      tabs: [
        {
          path: '/organization/branch-management',
          label: 'Branch Entry',
          also: ['/organization/branch-management/add'],
        },
      ],
    },
    {
      label: 'Receipt Cancellation',
      tabs: [
        {
          path: '/settings/receipt-cancellation',
          label: 'Cancel Member Receipts',
          also: ['/settings/receipt-cancellation/add'],
        },
      ],
    },
  ],
  consolidation: [
    {
      label: 'Group Wise',
      tabs: [
        {
          path: '/consolidation/group-wise-consolidation-report',
          label: 'Consolidation Report',
          also: [],
        },
        { path: '/consolidation/group-wise-consolidation-for-sb', label: 'For SB', also: [] },
        { path: '/consolidation/group-wise-consolidation-for-sf', label: 'For SF', also: [] },
        { path: '/consolidation/group-wise-consolidation-for-nps', label: 'For NPS', also: [] },
        { path: '/consolidation/group-wise-consolidation-for-ps', label: 'For PS', also: [] },
      ],
    },
    {
      label: 'Analysis',
      tabs: [
        { path: '/consolidation/groupwise-trailbalance', label: 'Trail Balance', also: [] },
        { path: '/consolidation/collection-report', label: 'Collection Report', also: [] },
        { path: '/consolidation/day-to-day-collection', label: 'Day To Day Collection', also: [] },
        { path: '/consolidation/group-wise-recovery-analysis', label: 'Recovery Analysis', also: [] },
        {
          path: '/consolidation/newly-commenced-auction-turnover',
          label: 'New Auction Turnover',
          also: [],
        },
      ],
    },
  ],
};

/*
 * This function is used to define the tabPath type.
*/
const tabPath = (tab: FocusedTab) => (typeof tab === 'string' ? tab : tab.path);

/*
 * This function is used to define the tabRoutes type.
*/
const tabRoutes = (tab: FocusedTab) => (typeof tab === 'string' ? [tab] : [tab.path, ...tab.also]);

/** Picks the tab owning the longest route that matches the URL. */
const activeTabPath = (tabs: FocusedTab[], pathname: string) => {
  let best: { route: string; tab: string } | null = null;
  for (const tab of tabs) {
    for (const route of tabRoutes(tab)) {
      if (pathMatchesLeaf(pathname, route) && (!best || route.length > best.route.length)) {
        best = { route, tab: tabPath(tab) };
      }
    }
  }
  return best?.tab ?? null;
};

/*
 * This function is used to define the focusedTabCount type.
*/
const focusedTabCount = (sectionId: string, fallback: number) => {
  const groups = leafGroups[sectionId];
  return groups ? groups.reduce((sum, group) => sum + group.tabs.length, 0) : fallback;
};

/*
 * This function is used to define the leafIconFor type.
*/
const leafIconFor = (leaf: AppMenuLeaf, fallback: IconType): IconType => {
  const explicit = leafIcons[leaf.path.split('?')[0]];
  if (explicit) return explicit;
  const label = leaf.label.toLowerCase();
  if (label.includes('trail')) return Scale;
  if (label.includes('day to day')) return CalendarDays;
  if (label.includes('collection')) return HandCoins;
  if (label.includes('recovery')) return TrendingUp;
  if (label.includes('auction')) return Gavel;
  if (label.includes('report') || label.includes('consolidation')) return FileBarChart2;
  if (label.endsWith(' list')) return List;
  return fallback;
};

/** Longest leaf path matching the URL, so "/x/add" doesn't also light up its "/x" list sibling. */
const bestLeafPath = (leaves: AppMenuLeaf[], pathname: string) =>
  leaves
    .filter((leaf) => pathMatchesLeaf(pathname, leaf.path))
    .reduce<string | null>(
      (best, leaf) => (!best || leaf.path.length > best.length ? leaf.path : best),
      null
    );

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
      isLeaf(node) ? pathMatchesLeaf(pathname, node.path) : walk(node.children)
    );
  return walk(section.children);
};

/*
 * This function is used to define the groupHasPath type.
*/
const groupHasPath = (group: AppMenuNode, pathname: string) =>
  group.children.some((nested) => isLeaf(nested) && pathMatchesLeaf(pathname, nested.path));

/*
 * This function is used to define the isMobileViewport type.
*/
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

/*
 * This function is used to define the isFavouritesRoute type.
*/
const isFavouritesRoute = (pathname: string) =>
  pathname === '/hub/favourites' || pathname.startsWith('/hub/favourites/');

/*
 * This function is used to define the resolveFocusedSectionId type.
*/
const resolveFocusedSectionId = (pathname: string): string | undefined => {
  if (isFavouritesRoute(pathname)) return undefined;
  const hubMatch = pathname.match(/^\/hub\/([^/]+)/);
  if (hubMatch?.[1] && hubMatch[1] !== 'favourites') {
    return hubMatch[1];
  }
  return findMenuSection(pathname)?.id;
};

/*
 * This function is used to define the Sidebar type.
*/
export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { canView } = usePermissions();
  const closeOnMobile = () => {
    if (isMobileViewport()) onClose();
  };

  const moduleSections = useMemo(
    () =>
      appMenu
        .filter((section) => section.id !== 'dashboard')
        .map((section) => filterSectionByView(section, canView))
        .filter((section) => section.children.length > 0),
    [canView]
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
    const section = getSectionById(focusedSectionId);
    return section ? filterSectionByView(section, canView) : undefined;
  }, [focusedSectionId, canView]);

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

  const allLeaves = useMemo(
    () => flattenMenuLeaves().filter((leaf) => canView(leaf.path)),
    [canView]
  );
  const activeLeafPathAll = useMemo(
    () => bestLeafPath(allLeaves, location.pathname),
    [allLeaves, location.pathname]
  );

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
    const active = child.path === activeLeafPathAll;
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

  const renderFocusedModuleTabs = (section: AppMenuSection) => {
    const sectionLeaves = section.children.filter(isLeaf);
    const activeLeafPath = bestLeafPath(sectionLeaves, location.pathname);
    const fallbackIcon = sectionIcons[section.id] ?? Database;

    const renderTab = (child: AppMenuLeaf, activePath: string | null = activeLeafPath) => {
      const Icon = leafIconFor(child, fallbackIcon);
      const active = child.path === activePath;
      return (
        <div key={child.path} className={`sidebar-group sidebar-tab${active ? ' is-current' : ''}`}>
          <NavLink
            to={child.path}
            className={() => `sidebar-group-toggle${active ? ' active' : ''}`}
            end
            onClick={closeOnMobile}
            title={child.label}
            aria-current={active ? 'page' : undefined}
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
    };

    const groups = leafGroups[section.id];
    if (groups) {
      const allTabs = groups.flatMap((group) => group.tabs);
      const covered = new Set(allTabs.flatMap(tabRoutes));
      const hiddenUtilitiesTabs = new Set([
        '/organization/branch-wise-settings',
        '/settings/general-settings',
      ]);
      const leftovers = sectionLeaves.filter(
        (leaf) =>
          !covered.has(leaf.path) &&
          !(section.id === 'utilities' && hiddenUtilitiesTabs.has(leaf.path))
      );
      const activeTab = activeTabPath(
        [...allTabs, ...leftovers.map((leaf) => leaf.path)],
        location.pathname
      );
      return (
        <>
          <div className="sidebar-section-label">{section.label}</div>
          {groups.map((group) => {
            const leaves = group.tabs
              .map((tab) => {
                const leaf = sectionLeaves.find((item) => item.path === tabPath(tab));
                if (!leaf) return null;
                return typeof tab === 'string' ? leaf : { ...leaf, label: tab.label };
              })
              .filter((leaf): leaf is AppMenuLeaf => Boolean(leaf));
            if (!leaves.length) return null;
            return (
              <div key={group.label || section.id} className="sidebar-tab-group">
                {group.label ? <div className="sidebar-tab-heading">{group.label}</div> : null}
                {leaves.map((leaf) => renderTab(leaf, activeTab))}
              </div>
            );
          })}
          {leftovers.length ? (
            <div className="sidebar-tab-group">
              <div className="sidebar-tab-heading">More</div>
              {leftovers.map((leaf) => renderTab(leaf, activeTab))}
            </div>
          ) : null}
        </>
      );
    }

    return (
    <>
      <div className="sidebar-section-label">{section.label}</div>
      {section.children.map((child) => {
        if (isLeaf(child)) return renderTab(child);

        const slug = slugify(child.label);
        const to = `/hub/${section.id}/${slug}`;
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
  };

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
              ? `${focusedTabCount(focusedSection.id, focusedSection.children.length)} tabs`
              : `${moduleSections.length} modules`}
        </span>
        <span>Menu</span>
      </div>
    </aside>
  );
}
