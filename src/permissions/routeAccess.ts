import {
  appMenu,
  findGroupInSection,
  flattenMenuLeaves,
  isMenuLeaf,
  pathMatchesLeaf,
  type AppMenuLeaf,
  type AppMenuNode,
  type AppMenuSection,
} from '../constants/appMenu';

const ALWAYS_OPEN = ['/dashboard', '/dashboard/overview', '/profile', '/support'];

export type PermissionActionKey = 'view' | 'add' | 'edit' | 'cancel' | 'delete' | 'export' | 'print';

export const isAlwaysOpenPath = (pathname: string) =>
  ALWAYS_OPEN.some((path) => pathname === path || pathname.startsWith(`${path}/`));

const catalogLeaves = (): AppMenuLeaf[] => flattenMenuLeaves();

export const matchCatalogPath = (pathname: string): string | null => {
  const match = catalogLeaves()
    .filter((leaf) => pathMatchesLeaf(pathname, leaf.path))
    .sort((left, right) => right.path.length - left.path.length)[0];
  return match?.path ?? null;
};

export const requiredActionForPath = (pathname: string, matchedPath: string): PermissionActionKey => {
  const path = pathname.split('?')[0];
  if (matchedPath.endsWith('/add') || path.endsWith('/add') || path.includes('/add/')) return 'add';
  if (path.includes('/edit') || /\/\d+\/edit(?:\/|$)/.test(path)) return 'edit';
  return 'view';
};

const sectionLeaves = (section: AppMenuSection) => flattenMenuLeaves([section]);

export const canOpenPath = (
  pathname: string,
  can: (path: string, action: PermissionActionKey) => boolean
): boolean => {
  if (isAlwaysOpenPath(pathname)) return true;

  const hub = pathname.match(/^\/hub\/([^/]+)(?:\/([^/]+))?/);
  if (hub) {
    if (hub[1] === 'favourites') return true;
    const section = appMenu.find((item) => item.id === hub[1]);
    if (!section) return false;
    if (hub[2]) {
      const group = findGroupInSection(section, hub[2]);
      if (!group) return false;
      return flattenMenuLeaves([
        { id: section.id, label: section.label, children: group.children },
      ]).some((leaf) => can(leaf.path, 'view'));
    }
    return sectionLeaves(section).some((leaf) => can(leaf.path, 'view'));
  }

  const matched = matchCatalogPath(pathname);
  if (!matched) return true;
  const action = requiredActionForPath(pathname, matched);
  if (can(matched, action)) return true;
  if (action !== 'view' && can(matched, 'view')) {
    const listPath = matched.replace(/\/add$/, '');
    return listPath !== matched && can(listPath, action);
  }
  return false;
};

export const filterSectionByView = (
  section: AppMenuSection,
  canView: (path: string) => boolean
): AppMenuSection => ({
  ...section,
  children: filterNodes(section.children, canView),
});

const filterNodes = (
  nodes: Array<AppMenuLeaf | AppMenuNode>,
  canView: (path: string) => boolean
): Array<AppMenuLeaf | AppMenuNode> => {
  const next: Array<AppMenuLeaf | AppMenuNode> = [];
  for (const node of nodes) {
    if (isMenuLeaf(node)) {
      if (canView(node.path)) next.push(node);
      continue;
    }
    const children = filterNodes(node.children, canView);
    if (children.length) next.push({ ...node, children });
  }
  return next;
};
