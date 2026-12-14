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
  type CSSProperties,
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
import DashboardPage, {
  type DashboardVariant,
} from '../dashboard/DashboardPage';

/*
 * This function is used to define the IconComp type.
*/
type IconComp = ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;

const hubIconColors = [
  '#1d4ed8',
  '#15803d',
  '#b91c1c',
  '#7e22ce',
  '#c2410c',
  '#0f766e',
  '#4338ca',
  '#be185d',
  '#1e40af',
  '#0369a1',
];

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
  | { kind: 'leaf'; leaf: AppMenuLeaf; description?: string }
  | { kind: 'group'; group: AppMenuNode; href: string; count: number };

/*
 * This function is used to define the isPendingLeaf type.
*/
const isPendingLeaf = (leaf: AppMenuLeaf) => !leaf.page || leaf.page === 'module';

/*
 * This function is used to define the leafSubtitle type.
*/
const leafSubtitle = (leaf: AppMenuLeaf) => {
  if (isPendingLeaf(leaf)) {
    return 'Workflow under development';
  }
  const key = leaf.label.toLowerCase();
  if (key.includes('account copy')) return 'View and print member account copy';
  if (key.includes('register')) return 'Generate and print register';
  if (key.includes('report') || key.includes('statement')) return 'Filter, view and export report';
  if (key.includes('list')) return 'Browse, search and export records';
  if (key.includes('entry')) return 'Create and update entries';
  if (key.includes('summary')) return 'Monthly totals and day-wise view';
  return 'Open page';
};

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
  const features: Array<{ label: string; description: string; leaf?: AppMenuLeaf }> = [
    {
      label: 'Chit Group',
      description: 'Create and manage chit groups',
      leaf: pickLeaf(leaves, (leaf) => /chit group/i.test(leaf.label)),
    },
    {
      label: 'Member',
      description: 'Member registration and list',
      leaf: pickLeaf(leaves, (leaf) => /member registration/i.test(leaf.label)),
    },
    {
      label: 'Enrolment',
      description: 'Enrol members into groups',
      leaf: pickLeaf(leaves, (leaf) => /enrol/i.test(leaf.label)),
    },
    {
      label: 'Self Chit',
      description: 'Self chit entry and list',
      leaf: pickLeaf(leaves, (leaf) => /self chit/i.test(leaf.label)),
    },
    {
      label: 'PSO',
      description: 'PSO information',
      leaf: pickLeaf(leaves, (leaf) => /\bpso\b/i.test(leaf.label)),
    },
    {
      label: 'FD / FDR',
      description: 'FDR information',
      leaf: pickLeaf(leaves, (leaf) => /fdr|fixed deposit|\bfd\b/i.test(leaf.label)),
    },
    {
      label: 'Group Commencement',
      description: 'Start group operations',
      leaf: pickLeaf(leaves, (leaf) => /commencement/i.test(leaf.label)),
    },
    {
      label: 'Group Subscribers',
      description: 'Group subscriber records',
      leaf: pickLeaf(leaves, (leaf) => /subscriber/i.test(leaf.label)),
    },
    {
      label: 'Group Account Statement',
      description: 'Group account statements',
      leaf: pickLeaf(leaves, (leaf) => /account statement/i.test(leaf.label)),
    },
  ];

  return features
    .filter((item): item is { label: string; description: string; leaf: AppMenuLeaf } =>
      Boolean(item.leaf)
    )
    .map((item) => ({
      kind: 'leaf' as const,
      leaf: {
        ...item.leaf,
        label: item.label,
      },
      description: item.description,
    }));
};

/*
 * This function is used to define the listTileLabel type.
*/
const listTileLabel = (label: string) =>
  label
    .replace(/\s+Entry List$/i, '')
    .replace(/\s+List$/i, '')
    .replace(/\bReceipt$/i, 'Receipts');

/** Collapse "X Entry" + "X Entry List" leaf pairs into a single list tile (the list page has Add). */
const collapseEntryListPairs = (children: AppMenuNode['children']) => {
  const leaves = children.filter(isMenuLeaf);
  const hasListFor = (leaf: AppMenuLeaf) =>
    leaves.some(
      (other) =>
        other !== leaf &&
        (other.path === `${leaf.path}-list` ||
          other.label.toLowerCase() === `${leaf.label} list`.toLowerCase())
    );
  const isListOfPair = (leaf: AppMenuLeaf) =>
    leaves.some(
      (other) =>
        other !== leaf &&
        (leaf.path === `${other.path}-list` ||
          leaf.label.toLowerCase() === `${other.label} list`.toLowerCase())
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
  return collapseEntryListPairs(group.children).map((child) =>
    isMenuLeaf(child)
      ? { kind: 'leaf' as const, leaf: child }
      : {
          kind: 'group' as const,
          group: child,
          href: `#`,
          count: child.children.length,
        }
  );
};

/** Landing page for leaf-only sections when it shouldn't be the first menu item. */
const SECTION_LANDING: Record<string, string> = {
  utilities: '/organization/branch-management',
};

/*
 * This function is used to define the SectionHubPage type.
*/
export default function SectionHubPage() {
  const { sectionId = '', groupSlug } = useParams<{
    sectionId: string;
    groupSlug?: string;
  }>();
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
            .filter((leaf): leaf is AppMenuLeaf => Boolean(leaf))
        : [],
    [favouritePaths, sectionId]
  );

  if (sectionId === 'favourites') {
    return (
      <HubLayout
        heading="Favourites"
        sectionId="favourites"
        items={favouriteLeaves.map((leaf) => ({ kind: 'leaf' as const, leaf }))}
        emptyHint="Star pages from hub cards or the sidebar to pin them here for quick access."
      />
    );
  }

  const section = getSectionById(sectionId);
  if (!section) {
    return <Navigate to="/hub/masters" replace />;
  }

  // Group hub (e.g. Masters > Members): show feature tiles on the right.
  if (groupSlug) {
    const group = findGroupInSection(section, groupSlug);
    if (!group) {
      return <Navigate to={`/hub/${sectionId}`} replace />;
    }
    const soleLeaf =
      'children' in group && group.children.length === 1 && isMenuLeaf(group.children[0])
        ? group.children[0]
        : null;
    if (soleLeaf) {
      return <Navigate to={soleLeaf.path} replace />;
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
  if (onlyLeaves) {
    const landing = SECTION_LANDING[section.id] ?? flattenMenuLeaves([section])[0]?.path;
    if (landing) {
      return <Navigate to={landing} replace />;
    }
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
    <div className="section-hub">
      {items.length === 0 ? (
        <div className="section-hub-empty-box">
          <Star size={22} />
          <h3>{sectionId === 'favourites' ? 'No favourites yet' : `No ${heading} pages`}</h3>
          <p>{emptyHint ?? 'No pages in this module yet.'}</p>
        </div>
      ) : (
        <div className="section-hub-tiles">
          {items.map((item, index) => {
            const color = hubIconColors[index % hubIconColors.length];
            const accent = { '--hub-accent': color } as CSSProperties;
            if (item.kind === 'group') {
              const Icon = labelIcon(item.group.label);
              return (
                <Link key={item.href} to={item.href} className="section-hub-tile" style={accent}>
                  <span className="section-hub-tile-top">
                    <span className="section-hub-tile-icon">
                      <Icon size={20} strokeWidth={1.9} />
                    </span>
                  </span>
                  <strong className="section-hub-tile-title">{item.group.label}</strong>
                  <span className="section-hub-tile-desc">
                    {item.count} {item.count === 1 ? 'page' : 'pages'} available
                  </span>
                </Link>
              );
            }

            const { Icon } = leafKind(item.leaf.label);
            const isFav = favourites.includes(item.leaf.path);
            return (
              <Link
                key={`${item.leaf.path}-${item.leaf.label}`}
                to={item.leaf.path}
                className={`section-hub-tile${isFav ? ' is-favourite' : ''}`}
                style={accent}
              >
                <span className="section-hub-tile-top">
                  <span className="section-hub-tile-icon">
                    <Icon size={20} strokeWidth={1.9} />
                  </span>
                  <button
                    type="button"
                    className={`section-hub-fav-btn${isFav ? ' is-active' : ''}`}
                    title={isFav ? 'Remove favourite' : 'Save favourite'}
                    aria-label={isFav ? 'Remove favourite' : 'Save favourite'}
                    onClick={(event) => onToggleFavourite(event, item.leaf.path)}
                  >
                    <Star size={14} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </span>
                <strong className="section-hub-tile-title" title={item.leaf.label}>
                  {item.leaf.label}
                </strong>
                <span className="section-hub-tile-desc">
                  {item.description ?? leafSubtitle(item.leaf)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
