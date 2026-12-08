import { useMemo, type ComponentType } from 'react';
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
  | { kind: 'leaf'; leaf: AppMenuLeaf }
  | { kind: 'group'; group: AppMenuNode; href: string; count: number };

const FAV_KEY = 'chitsolution-menu-favourites';

const countLeaves = (node: AppMenuNode): number => {
  let total = 0;
  for (const child of node.children) {
    if (isMenuLeaf(child)) total += 1;
    else total += countLeaves(child);
  }
  return total;
};

const readFavourites = (): AppMenuLeaf[] => {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const paths = raw ? (JSON.parse(raw) as string[]) : [];
    return paths
      .map((path) => menuLeaves.find((leaf) => leaf.path === path))
      .filter((leaf): leaf is AppMenuLeaf => Boolean(leaf));
  } catch {
    return [];
  }
};

const leafSubtitle = (leaf: AppMenuLeaf) => {
  if (!leaf.page || leaf.page === 'module') {
    return 'Screen registered · workflow under development';
  }
  return 'Ready to open';
};

export default function SectionHubPage() {
  const { sectionId = '', groupSlug } = useParams<{
    sectionId: string;
    groupSlug?: string;
  }>();

  const favouriteLeaves = useMemo(
    () => (sectionId === 'favourites' ? readFavourites() : []),
    [sectionId]
  );

  if (sectionId === 'favourites') {
    return (
      <HubLayout
        heading="Favourites"
        sectionId="favourites"
        items={favouriteLeaves.map((leaf) => ({ kind: 'leaf' as const, leaf }))}
        emptyHint="Star pages from the sidebar to pin them here for quick access."
      />
    );
  }

  const section = getSectionById(sectionId);
  if (!section) {
    return <Navigate to="/dashboard/overview" replace />;
  }

  let items: HubItem[] = [];
  let heading = section.label;
  let parentHref: string | undefined;

  if (groupSlug) {
    const group = findGroupInSection(section, groupSlug);
    if (!group) {
      return <Navigate to={`/hub/${sectionId}`} replace />;
    }
    heading = group.label;
    parentHref = `/hub/${sectionId}`;
    items = group.children.map((child) =>
      isMenuLeaf(child)
        ? { kind: 'leaf' as const, leaf: child }
        : {
            kind: 'group' as const,
            group: child,
            href: `/hub/${sectionId}/${slugify(child.label)}`,
            count: countLeaves(child),
          }
    );
  } else {
    const onlyLeaves = section.children.every(isMenuLeaf);
    if (onlyLeaves) {
      items = flattenMenuLeaves([section]).map((leaf) => ({
        kind: 'leaf' as const,
        leaf,
      }));
    } else {
      items = section.children.map((child) =>
        isMenuLeaf(child)
          ? { kind: 'leaf' as const, leaf: child }
          : {
              kind: 'group' as const,
              group: child,
              href: `/hub/${sectionId}/${slugify(child.label)}`,
              count: countLeaves(child),
            }
      );
    }
  }

  return (
    <HubLayout
      heading={heading}
      sectionId={section.id}
      items={items}
      parentHref={parentHref}
      parentLabel={section.label}
    />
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
          <h3>No favourites yet</h3>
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
            const ready = Boolean(item.leaf.page && item.leaf.page !== 'module');
            return (
              <Link key={item.leaf.path} to={item.leaf.path} className="section-hub-card">
                <span className="section-hub-icon" style={{ background: color }}>
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <span className="section-hub-copy">
                  <strong>{item.leaf.label}</strong>
                  <span>{leafSubtitle(item.leaf)}</span>
                </span>
                <span className={`section-hub-badge${ready ? ' is-ready' : ''}`}>
                  {ready ? 'Ready' : 'Soon'}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
