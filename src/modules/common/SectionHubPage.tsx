import { useEffect, useMemo, useState, type ComponentType, type MouseEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BadgeIndianRupee,
  Banknote,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  Database,
  FileSpreadsheet,
  Gavel,
  Landmark,
  MapPinned,
  PieChart,
  Scale,
  Settings2,
  Shield,
  ShieldCheck,
  Star,
  UserRoundCog,
  Users,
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
import { resolveBackNavigation } from '../../utils/backNavigation';
import {
  FAV_EVENT,
  readFavouritePaths,
  toggleFavouritePath,
} from '../../utils/menuFavourites';
import DashboardPage, {
  type DashboardVariant,
} from '../dashboard/DashboardPage';

type IconComp = ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;

const sectionMeta: Record<
  string,
  { Icon: IconComp; description: string }
> = {
  favourites: {
    Icon: Star,
    description: 'Quick access to pages you use most often.',
  },
  masters: {
    Icon: Database,
    description: 'Master data for members, agents, accounts, staff, places and banks.',
  },
  transactions: {
    Icon: ArrowLeftRight,
    description: 'Day-to-day receipts, payments, auctions and related vouchers.',
  },
  utilities: {
    Icon: Settings2,
    description: 'Branch setup, posting tools, footers and system utilities.',
  },
  reports: {
    Icon: BarChart3,
    description: 'Operational, financial and notice reports by category.',
  },
  consolidation: {
    Icon: PieChart,
    description: 'Branch and group consolidation statements.',
  },
  security: {
    Icon: Shield,
    description: 'Roles, permissions and user access control.',
  },
  hr: {
    Icon: BriefcaseBusiness,
    description: 'Employee, attendance, leave and payroll administration.',
  },
};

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

type HubItem =
  | { kind: 'leaf'; leaf: AppMenuLeaf; description?: string }
  | { kind: 'group'; group: AppMenuNode; href: string; count: number };

const leafSubtitle = (leaf: AppMenuLeaf) => {
  if (!leaf.page || leaf.page === 'module') {
    return 'Screen registered · workflow under development';
  }
  return 'Ready to open';
};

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

const buildGroupHubItems = (group: AppMenuNode, groupSlug: string): HubItem[] => {
  if (groupSlug === 'members') {
    return buildMembersHubItems(group);
  }
  return group.children.map((child) =>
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
    return (
      <HubLayout
        heading={group.label}
        sectionId={section.id}
        items={buildGroupHubItems(group, groupSlug)}
        parentHref={`/hub/${sectionId}`}
        parentLabel={section.label}
        emptyHint={`No pages under ${group.label} yet.`}
      />
    );
  }

  // Section hub (e.g. Masters): show module dashboard (pages stay in left sidebar).
  const onlyLeaves = section.children.every(isMenuLeaf);
  if (onlyLeaves) {
    const firstLeaf = flattenMenuLeaves([section])[0];
    if (firstLeaf) {
      return <Navigate to={firstLeaf.path} replace />;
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

function HubLayout({
  heading,
  sectionId,
  items,
  emptyHint,
  parentHref,
  parentLabel,
}: {
  heading: string;
  sectionId: string;
  items: HubItem[];
  emptyHint?: string;
  parentHref?: string;
  parentLabel?: string;
}) {
  const [favourites, setFavourites] = useState<string[]>(() => readFavouritePaths());
  const meta = sectionMeta[sectionId] ?? {
    Icon: Database,
    description: 'Select a page to continue.',
  };
  const SectionIcon = meta.Icon;
  const dense = items.length > 8;
  const hubPath = parentHref
    ? `${parentHref}/${slugify(heading)}`
    : sectionId === 'favourites'
      ? '/hub/favourites'
      : `/hub/${sectionId}`;
  const nav = resolveBackNavigation(hubPath);
  const backTo = parentHref ?? nav?.backTo ?? '/dashboard/overview';
  const backLabel = parentLabel
    ? `Back to ${parentLabel}`
    : nav
      ? `Back to ${nav.backLabel}`
      : 'Back to Dashboard';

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
      <header className="section-hub-header">
        <div className="section-hub-header-main">
          <span className="section-hub-header-icon" aria-hidden="true">
            <SectionIcon size={20} strokeWidth={1.75} />
          </span>
          <div>
            <Link to={backTo} className="section-hub-back">
              <ArrowLeft size={14} strokeWidth={2.25} />
              <span>{backLabel}</span>
            </Link>
            {parentHref && parentLabel ? (
              <div className="section-hub-kicker">
                <Link to={parentHref}>{parentLabel}</Link>
                <span aria-hidden="true">/</span>
                <span>{heading}</span>
              </div>
            ) : null}
            <h2 className="section-hub-title">{heading}</h2>
            <p className="section-hub-desc">
              {parentHref
                ? `Choose an entry or list screen under ${heading}.`
                : meta.description}
            </p>
          </div>
        </div>
        <div className="section-hub-header-meta">
          <span className="section-hub-count">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
          <Link to="/hub/favourites" className="section-hub-fav-link">
            <Star size={14} />
            Manage Favourites
          </Link>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="section-hub-empty-box">
          <Star size={22} />
          <h3>{sectionId === 'favourites' ? 'No favourites yet' : `No ${heading} pages`}</h3>
          <p>{emptyHint ?? 'No pages in this module yet.'}</p>
        </div>
      ) : (
        <div className={`section-hub-grid${dense ? ' is-dense' : ''}`}>
          {items.map((item, index) => {
            const color = hubIconColors[index % hubIconColors.length];
            if (item.kind === 'group') {
              const Icon = labelIcon(item.group.label);
              return (
                <Link key={item.href} to={item.href} className="section-hub-card">
                  <span className="section-hub-icon" style={{ background: color }}>
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                  <span className="section-hub-copy">
                    <strong>{item.group.label}</strong>
                    <span>
                      {item.count} {item.count === 1 ? 'page' : 'pages'} available
                    </span>
                  </span>
                  <ArrowRight size={16} className="section-hub-arrow" />
                </Link>
              );
            }

            const Icon = labelIcon(item.leaf.label);
            const isFav = favourites.includes(item.leaf.path);
            return (
              <Link
                key={`${item.leaf.path}-${item.leaf.label}`}
                to={item.leaf.path}
                className={`section-hub-card${isFav ? ' is-favourite' : ''}`}
              >
                <span className="section-hub-icon" style={{ background: color }}>
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <span className="section-hub-copy">
                  <strong>{item.leaf.label}</strong>
                  <span>{item.description ?? leafSubtitle(item.leaf)}</span>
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
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
