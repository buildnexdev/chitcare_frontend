/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the section hub page for the common.
 */
import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type MouseEvent,
} from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  BadgeIndianRupee,
  Banknote,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Database,
  FileSpreadsheet,
  FileText,
  Gavel,
  Landmark,
  ListOrdered,
  MapPinned,
  PiggyBank,
  Scale,
  Shield,
  ShieldCheck,
  Star,
  UserRoundCog,
  Users,
  UsersRound,
} from 'lucide-react';
import {
  findGroupInSection,
  flattenMenuLeaves,
  getSectionById,
  isMenuLeaf,
  menuLeaves,
  slugify,
  type AppMenuLeaf,
  type AppMenuNode,
} from '../../constants/appMenu';
import {
  FAV_EVENT,
  readFavouritePaths,
  toggleFavouritePath,
} from '../../utils/menuFavourites';
import { usePermissions } from '../../permissions/PermissionContext';
import { filterSectionByView } from '../../permissions/routeAccess';
import DashboardPage, {
  type DashboardVariant,
} from '../dashboard/DashboardPage';

/*
 * This function is used to define the IconComp type.
*/
type IconComp = ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;

/*
 * This function is used to define the labelIcon type.
*/
const labelIcon = (label: string): IconComp => {
  const key = label.toLowerCase();
  if (key.includes('member') || key.includes('enrol') || key.includes('subscriber')) return Users;
  if (key.includes('guarantor') || key.includes('surety')) return ShieldCheck;
  if (key.includes('agent')) return UserRoundCog;
  if (key.includes('account') || key.includes('journal') || key.includes('voucher')) {
    return Landmark;
  }
  if (key.includes('staff') || key.includes('employee') || key.includes('payroll') || key.includes('salary')) {
    return BriefcaseBusiness;
  }
  if (key.includes('suite') || key.includes('court') || key.includes('legal') || key.includes('advocate')) {
    return Scale;
  }
  if (key.includes('place') || key.includes('country') || key.includes('state') || key.includes('city') || key.includes('area') || key.includes('route') || key.includes('district')) {
    return MapPinned;
  }
  if (key.includes('bank')) return Banknote;
  if (key.includes('auction') || key.includes('bid')) return Gavel;
  if (key.includes('branch')) return Building2;
  if (key.includes('report') || key.includes('consolidation') || key.includes('trial') || key.includes('balance')) {
    return FileSpreadsheet;
  }
  if (key.includes('collection') || key.includes('receipt') || key.includes('payment') || key.includes('rupee')) {
    return BadgeIndianRupee;
  }
  if (key.includes('tr book') || key.includes('book')) return BookOpen;
  if (key.includes('role') || key.includes('permission') || key.includes('security')) return Shield;
  if (key.includes('attendance') || key.includes('leave')) return ClipboardList;
  return Database;
};

/*
 * This function is used to define the HubItem type.
*/
type HubItem =
  | {
      kind: 'leaf';
      leaf: AppMenuLeaf;
      description?: string;
      entryPath?: string;
      listPath?: string;
    }
  | { kind: 'group'; group: AppMenuNode; href: string; count: number };

/*
 * This function is used to define the isPendingLeaf type.
*/
/** Type tag + a more specific icon than labelIcon, so report tiles are distinguishable. */
const leafKind = (label: string): { tag: string; Icon: IconComp } => {
  const key = label.toLowerCase();
  const tag = key.includes('account copy')
    ? 'Account Copy'
    : key.includes('register')
      ? 'Register'
      : key.includes('statement')
        ? 'Statement'
        : key.includes('report')
          ? 'Report'
          : key.includes('list')
            ? 'List'
            : key.includes('entry')
              ? 'Entry'
              : 'Page';

  let Icon: IconComp;
  if (key.includes('investment') || key.includes('vacant')) Icon = PiggyBank;
  else if (key.includes('daily')) Icon = CalendarDays;
  else if (key.includes('weekly')) Icon = CalendarRange;
  else if (key.includes('inst no') || key.includes('instalment') || key.includes('installment')) {
    Icon = ListOrdered;
  } else if (key.includes('area')) Icon = MapPinned;
  else if (key.includes('transfer')) Icon = ArrowLeftRight;
  else if (key.includes('agent')) Icon = UserRoundCog;
  else if (key.includes('group wise') || key.includes('group')) Icon = UsersRound;
  else if (key.includes('account copy')) Icon = FileText;
  else if (key.includes('register')) Icon = BookOpen;
  else Icon = labelIcon(label);

  return { tag, Icon };
};

/*
 * This function is used to define the pickLeaf type.
*/
const pickLeaf = (
  leaves: AppMenuLeaf[],
  matcher: (leaf: AppMenuLeaf) => boolean,
  preferList = true
): AppMenuLeaf | undefined => {
  const matches = leaves.filter(matcher);
  if (!matches.length) return undefined;
  if (!preferList) return matches[0];
  const list = matches.find(
    (leaf) =>
      /list$/i.test(leaf.label) ||
      (!leaf.path.endsWith('/add') && !leaf.path.endsWith('/new') && !/entry$/i.test(leaf.label))
  );
  return list ?? matches[0];
};

/** Members hub: show feature tiles (Chit Group, Member, Enrolment, …) instead of every Entry/List row. */
const buildMembersHubItems = (group: AppMenuNode): HubItem[] => {
  const leaves = group.children.filter(isMenuLeaf);
  const features: Array<{
    label: string;
    description: string;
    match: (leaf: AppMenuLeaf) => boolean;
    entryPath?: string;
    listPath?: string;
  }> = [
    {
      label: 'Chit Group Entry',
      description: 'Chit Group Entry',
      match: (leaf) => /chit group/i.test(leaf.label),
      entryPath: '/masters/chit-group-management/add',
      listPath: '/masters/chit-group-management',
    },
    {
      label: 'Member Registration',
      description: 'Member Registration',
      match: (leaf) => /member registration/i.test(leaf.label),
      entryPath: '/masters/member-management/add',
      listPath: '/masters/member-management',
    },
    {
      label: 'Enrolment Entry',
      description: 'Enrolment Entry',
      match: (leaf) => /enrol/i.test(leaf.label),
      entryPath: '/masters/members/enrolment-entry',
      listPath: '/masters/members/enrolment-entry-list',
    },
    {
      label: 'Self Chit Entry',
      description: 'Self Chit Entry',
      match: (leaf) => /self chit/i.test(leaf.label),
      entryPath: '/masters/members/self-chit-entry',
      listPath: '/masters/members/self-chit-entry-list',
    },
    {
      label: 'PSO Information',
      description: 'PSO Information',
      match: (leaf) => /\bpso\b/i.test(leaf.label),
      entryPath: '/chit-group/pso-information/add',
      listPath: '/chit-group/pso-information',
    },
    {
      label: 'FDR Information',
      description: 'FDR Information',
      match: (leaf) => /fdr|fixed deposit|\bfd\b/i.test(leaf.label),
      entryPath: '/chit-group/fdr-information/add',
      listPath: '/chit-group/fdr-information',
    },
    {
      label: 'Group Commencement',
      description: 'Group Commencement',
      match: (leaf) => /commencement/i.test(leaf.label),
      entryPath: '/chit-group/group-commencement/add',
      listPath: '/chit-group/group-commencement',
    },
    {
      label: 'Group Subscribers',
      description: 'Group Subscribers',
      match: (leaf) => /subscriber/i.test(leaf.label),
      entryPath: '/chit-group/group-subscribers/add',
      listPath: '/chit-group/group-subscribers',
    },
    {
      label: 'Group Account Statement',
      description: 'Group Account Statement',
      match: (leaf) => /account statement/i.test(leaf.label),
      listPath: '/chit-group/group-account-statement',
    },
  ];

  return features.flatMap((item) => {
    const leaf = pickLeaf(leaves, item.match);
    if (!leaf) return [];
    const listPath = item.listPath && leaves.some((entry) => entry.path === item.listPath)
      ? item.listPath
      : undefined;
    return [
      {
        kind: 'leaf' as const,
        leaf: {
          ...leaf,
          label: item.label,
          path: listPath ?? leaf.path,
        },
        description: item.description,
        entryPath: item.entryPath ?? listPath ?? leaf.path,
        listPath,
      },
    ];
  });
};

/*
 * This function is used to define the listTileLabel type.
*/
const listTileLabel = (label: string) =>
  label
    .replace(/\s+Entry List$/i, '')
    .replace(/\s+List$/i, '')
    .replace(/\bReceipt$/i, 'Receipts');

/** List pages whose entry form lives at `${list}/add`. */
const ADD_LIST_PATHS = new Set([
  '/masters/member-management',
  '/masters/chit-group-management',
  '/chit-group/pso-information',
  '/chit-group/fdr-information',
  '/chit-group/group-commencement',
  '/chit-group/group-subscribers',
  '/masters/guarantor-management',
  '/masters/agent-management',
  '/masters/account-groups',
  '/masters/accounts',
  '/masters/cost-categories',
  '/masters/cost-centers',
  '/masters/standard-narrations',
  '/masters/transaction-types',
  '/masters/account-budgets',
  '/masters/banks',
  '/masters/tr-book-management',
  '/suite-file-masters/courts',
  '/suite-file-masters/advocates',
  '/suite-file-masters/suit-causes',
  '/suite-file-masters/legal-handovers',
  '/suite-file-masters/suit-files',
  '/organization/branch-management',
  '/organization/department-management',
  '/organization/designation-management',
  '/settings/receipt-cancellation',
  '/user-access/user-management',
  '/user-access/user-creation',
  '/user-access/role-management',
]);

/** List pages whose entry form lives at `${list}/new`. */
const NEW_LIST_PATHS = new Set([
  '/masters/staffpage',
  '/masters/tr-book-entries',
  '/masters/tr-book-issues',
  '/hr/employee-information',
]);

const resolveHubTargets = (leaf: AppMenuLeaf, leaves: AppMenuLeaf[]) => {
  const path = leaf.path;
  const listSibling =
    leaves.find((other) => other !== leaf && other.path === `${path}-list`) ||
    leaves.find(
      (other) =>
        other !== leaf &&
        other.label.toLowerCase() === `${leaf.label} list`.toLowerCase()
    );
  if (listSibling) return { entryPath: path, listPath: listSibling.path };

  const entrySibling =
    leaves.find(
      (other) =>
        other !== leaf &&
        (path === `${other.path}-list` || path === other.path.replace(/-entry$/, '-list'))
    ) ||
    leaves.find(
      (other) =>
        other !== leaf &&
        leaf.label.toLowerCase() === `${other.label} list`.toLowerCase()
    );
  if (entrySibling) return { entryPath: entrySibling.path, listPath: path };

  if (path.endsWith('-list')) {
    const entryPath = path.replace(/-list$/, '-entry');
    if (leaves.some((other) => other.path === entryPath)) {
      return { entryPath, listPath: path };
    }
  }

  if (path.endsWith('/add') || path.endsWith('/new')) {
    return { entryPath: path, listPath: path.replace(/\/(add|new)$/, '') };
  }

  if (ADD_LIST_PATHS.has(path)) return { entryPath: `${path}/add`, listPath: path };
  if (NEW_LIST_PATHS.has(path)) return { entryPath: `${path}/new`, listPath: path };

  return { entryPath: path, listPath: undefined };
};

/** Collapse "X Entry" + "X Entry List" leaf pairs into a single list tile (the list page has Add). */
const collapseEntryListPairs = (children: AppMenuNode['children']) => {
  const leaves = children.filter(isMenuLeaf);
  const hasListFor = (leaf: AppMenuLeaf) =>
    leaves.some(
      (other) =>
        other !== leaf &&
        (other.path === `${leaf.path}-list` ||
          other.label.toLowerCase() === `${leaf.label} list`.toLowerCase() ||
          (leaf.path.endsWith('-entry') && other.path === leaf.path.replace(/-entry$/, '-list')))
    );
  const isListOfPair = (leaf: AppMenuLeaf) =>
    leaves.some(
      (other) =>
        other !== leaf &&
        (leaf.path === `${other.path}-list` ||
          leaf.label.toLowerCase() === `${other.label} list`.toLowerCase() ||
          (leaf.path.endsWith('-list') && other.path === leaf.path.replace(/-list$/, '-entry')))
    );
  return children
    .filter((child) => !isMenuLeaf(child) || !hasListFor(child))
    .map((child) =>
      isMenuLeaf(child) && isListOfPair(child)
        ? { ...child, label: listTileLabel(child.label) }
        : child
    );
};

/*
 * This function is used to define the buildGroupHubItems type.
*/
const buildGroupHubItems = (
  group: AppMenuNode,
  groupSlug: string,
  sectionId: string
): HubItem[] => {
  if (sectionId === 'masters' && groupSlug === 'members') {
    return buildMembersHubItems(group);
  }
  const leaves = group.children.filter(isMenuLeaf);
  return collapseEntryListPairs(group.children).map((child) => {
    if (!isMenuLeaf(child)) {
      return {
        kind: 'group' as const,
        group: child,
        href: `/hub/${sectionId}/${slugify(child.label)}`,
        count: child.children.length,
      };
    }
    const originalLeaf = leaves.find((leaf) => leaf.path === child.path) ?? child;
    const targets = resolveHubTargets(originalLeaf, leaves);
    return {
      kind: 'leaf' as const,
      leaf: child,
      description: child.label,
      entryPath: targets.entryPath,
      listPath: targets.listPath,
    };
  });
};

const hubLeafItem = (leaf: AppMenuLeaf, leaves: AppMenuLeaf[]): HubItem => {
  const targets = resolveHubTargets(leaf, leaves);
  return {
    kind: 'leaf',
    leaf,
    description: leaf.label,
    entryPath: targets.entryPath,
    listPath: targets.listPath,
  };
};

/*
 * This function is used to define the SectionHubPage type.
*/
export default function SectionHubPage() {
  const { sectionId = '', groupSlug } = useParams<{
    sectionId: string;
    groupSlug?: string;
  }>();
  const { canView } = usePermissions();
  const [favouritePaths, setFavouritePaths] = useState<string[]>(() => readFavouritePaths());

  useEffect(() => {
    const syncFavourites = (event: Event) => {
      const detail = (event as CustomEvent<string[]>).detail;
      setFavouritePaths(Array.isArray(detail) ? detail : readFavouritePaths());
    };
    window.addEventListener(FAV_EVENT, syncFavourites);
    return () => window.removeEventListener(FAV_EVENT, syncFavourites);
  }, []);

  const favouriteLeaves = useMemo(
    () =>
      sectionId === 'favourites'
        ? favouritePaths
            .map((path) => menuLeaves.find((leaf) => leaf.path === path))
            .filter((leaf): leaf is AppMenuLeaf => Boolean(leaf && canView(leaf.path)))
        : [],
    [favouritePaths, sectionId, canView]
  );

  if (sectionId === 'favourites') {
    return (
      <HubLayout
        heading="Favourites"
        sectionId="favourites"
        items={favouriteLeaves.map((leaf) => hubLeafItem(leaf, menuLeaves))}
        emptyHint="Star pages from hub cards or the sidebar to pin them here for quick access."
      />
    );
  }

  const sectionSource = getSectionById(sectionId);
  const section = sectionSource ? filterSectionByView(sectionSource, canView) : undefined;
  if (!section) {
    return <Navigate to="/hub/masters" replace />;
  }

  // Group hub (e.g. Masters > Members): show feature tiles on the right.
  if (groupSlug) {
    const group = findGroupInSection(section, groupSlug);
    if (!group) {
      return <Navigate to={`/hub/${sectionId}`} replace />;
    }
    return (
      <HubLayout
        heading={group.label}
        sectionId={section.id}
        items={buildGroupHubItems(group, groupSlug, section.id)}
        parentHref={`/hub/${sectionId}`}
        parentLabel={section.label}
        emptyHint={`No pages under ${group.label} yet.`}
      />
    );
  }

  // Section hub (e.g. Masters): show module dashboard (pages stay in left sidebar).
  const onlyLeaves = section.children.every(isMenuLeaf);
  if (onlyLeaves && section.id !== 'dashboard') {
    const leaves = section.children.filter(isMenuLeaf);
    const hiddenUtilitiesCards = new Set([
      '/organization/branch-management',
      '/settings/receipt-cancellation',
      '/settings/general-settings',
      '/organization/branch-wise-settings',
    ]);
    const visibleLeaves =
      section.id === 'utilities'
        ? leaves.filter((leaf) => !hiddenUtilitiesCards.has(leaf.path))
        : section.id === 'security'
          ? leaves.filter((leaf) => !leaf.path.endsWith('/add'))
          : leaves;
    return (
      <HubLayout
        heading={section.label}
        sectionId={section.id}
        items={visibleLeaves.map((leaf) => hubLeafItem(leaf, leaves))}
        emptyHint={`No pages under ${section.label} yet.`}
      />
    );
  }

  // Modules have no dashboard: open the first group hub (feature tiles) or first page.
  {
    if (findGroupInSection(section, 'members')) {
      return <Navigate to={`/hub/${section.id}/members`} replace />;
    }
    const firstGroup = section.children.find((child) => !isMenuLeaf(child));
    if (firstGroup) {
      return <Navigate to={`/hub/${section.id}/${slugify(firstGroup.label)}`} replace />;
    }
    const first = flattenMenuLeaves([section])[0]?.path;
    if (first) {
      return <Navigate to={first} replace />;
    }
  }

  const variant = (
    ['masters', 'transactions', 'utilities', 'reports', 'consolidation', 'security', 'hr'].includes(
      section.id
    )
      ? section.id
      : 'overall'
  ) as DashboardVariant;

  return (
    <div className="section-hub section-hub--dashboard">
      <DashboardPage variant={variant} />
    </div>
  );
}

/*
 * This function is used to define the HubLayout type.
*/
function HubLayout({
  heading,
  sectionId,
  items,
  emptyHint,
}: {
  heading: string;
  sectionId: string;
  items: HubItem[];
  emptyHint?: string;
  parentHref?: string;
  parentLabel?: string;
}) {
  const [favourites, setFavourites] = useState<string[]>(() => readFavouritePaths());
  useEffect(() => {
    const syncFavourites = (event: Event) => {
      const detail = (event as CustomEvent<string[]>).detail;
      setFavourites(Array.isArray(detail) ? detail : readFavouritePaths());
    };
    window.addEventListener(FAV_EVENT, syncFavourites);
    return () => window.removeEventListener(FAV_EVENT, syncFavourites);
  }, []);

  const onToggleFavourite = (event: MouseEvent, path: string) => {
    event.preventDefault();
    event.stopPropagation();
    setFavourites(toggleFavouritePath(path));
  };

  return (
    <div className="section-hub section-hub--legacy">
      {items.length === 0 ? (
        <div className="section-hub-empty-box">
          <Star size={22} />
          <h3>{sectionId === 'favourites' ? 'No favourites yet' : `No ${heading} pages`}</h3>
          <p>{emptyHint ?? 'No pages in this module yet.'}</p>
        </div>
      ) : (
        <div className="section-hub-menu">
          {items.map((item) => {
            if (item.kind === 'group') {
              const Icon = labelIcon(item.group.label);
              return (
                <Link key={item.group.label} to={item.href} className="section-hub-menu-item">
                  <span className="section-hub-menu-icon">
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="section-hub-menu-copy">
                    <strong>{item.group.label}</strong>
                    <span>{item.count} {item.count === 1 ? 'page' : 'pages'}</span>
                  </span>
                </Link>
              );
            }

            const { Icon } = leafKind(item.leaf.label);
            const isFav = favourites.includes(item.leaf.path);
            const entryPath = item.entryPath ?? item.leaf.path;
            const showList = Boolean(item.listPath && item.listPath !== entryPath);
            return (
              <div key={`${item.leaf.path}-${item.leaf.label}`} className="section-hub-menu-item">
                <Link to={entryPath} className="section-hub-menu-main">
                  <span className="section-hub-menu-icon">
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="section-hub-menu-copy">
                    <strong>{item.leaf.label}</strong>
                    <span>{item.description ?? item.leaf.label}</span>
                  </span>
                </Link>
                <button
                  type="button"
                  className={`section-hub-menu-star${isFav ? ' is-active' : ''}`}
                  title={isFav ? 'Remove favourite' : 'Save favourite'}
                  aria-label={isFav ? 'Remove favourite' : 'Save favourite'}
                  onClick={(event) => onToggleFavourite(event, item.leaf.path)}
                >
                  <Star size={13} fill={isFav ? 'currentColor' : 'none'} />
                </button>
                {showList && item.listPath ? (
                  <Link
                    to={item.listPath}
                    className="section-hub-menu-list"
                    aria-label={`Open ${item.leaf.label} list`}
                  >
                    LIST
                  </Link>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
      {sectionId === 'favourites' ? null : (
        <Link to="/hub/favourites" className="section-hub-manage-fav">
          Manage Favourites
        </Link>
      )}
    </div>
  );
}
