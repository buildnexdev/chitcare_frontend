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

const splitPath = (pathname: string, search = '') => {
  const raw = pathname.split('#')[0];
  const path = raw.split('?')[0];
  const embedded = raw.includes('?') ? raw.slice(raw.indexOf('?')) : '';
  const query = search || embedded;
  return { path, query: query.startsWith('?') || query === '' ? query : `?${query}` };
};

const queryKey = (value: string) => {
  const params = new URLSearchParams(value.startsWith('?') ? value.slice(1) : value);
  return [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, item]) => `${key}=${item}`)
    .join('&');
};

const leafBase = (leafPath: string) => leafPath.split('?')[0];
const leafQuery = (leafPath: string) => (leafPath.includes('?') ? leafPath.slice(leafPath.indexOf('?')) : '');

export const matchCatalogPath = (pathname: string, search = ''): string | null => {
  const { path, query } = splitPath(pathname, search);
  const requestQuery = queryKey(query);
  const matches = catalogLeaves().filter((leaf) => pathMatchesLeaf(path, leaf.path));
  if (!matches.length) return null;

  const queryMatches = requestQuery
    ? matches.filter((leaf) => leafQuery(leaf.path) && queryKey(leafQuery(leaf.path)) === requestQuery)
    : [];
  const plainMatches = matches.filter((leaf) => !leafQuery(leaf.path));
  const pool = queryMatches.length ? queryMatches : plainMatches.length ? plainMatches : matches;

  return (
    pool.sort(
      (left, right) =>
        leafBase(right.path).length - leafBase(left.path).length || right.path.length - left.path.length
    )[0]?.path ?? null
  );
};

const leafLabel = (catalogPath: string) =>
  catalogLeaves().find((leaf) => leaf.path === catalogPath)?.label ?? '';

export const pageUsesPrintPermission = (catalogPath: string) => {
  const path = catalogPath.split('?')[0];
  return path.startsWith('/reports/') || path.startsWith('/consolidation/') || path.includes('/hr-reports/');
};

export const isCreateCatalogPath = (catalogPath: string) => {
  const path = catalogPath.split('?')[0];
  if (path.endsWith('-list') || path.endsWith('/list')) return false;
  const label = leafLabel(catalogPath);
  if (/\blist\b/i.test(label)) return false;
  if (/\b(entry|registration|creation)\b/i.test(label)) return true;
  if (path.endsWith('/add') || path.endsWith('/new')) return true;
  if (/(?:-entry|\/entry)$/.test(path)) return true;
  return (
    path.endsWith('/leave-application') ||
    path.endsWith('/salary-structure') ||
    path.endsWith('/salary-processing') ||
    path.endsWith('/salary-payment') ||
    path.endsWith('/opening-balance')
  );
};

const findPlainLeaf = (candidate: string) => {
  const leaves = catalogLeaves();
  return (
    leaves.find((leaf) => leaf.path === candidate)?.path ??
    leaves.find((leaf) => leafBase(leaf.path) === candidate && !leafQuery(leaf.path))?.path ??
    leaves.find((leaf) => leafBase(leaf.path) === candidate)?.path ??
    null
  );
};

export const relatedCreatePath = (catalogOrPath: string, search = ''): string | null => {
  const matched = matchCatalogPath(catalogOrPath, search) ?? catalogOrPath;
  if (isCreateCatalogPath(matched)) return matched;
  const base = matched.split('?')[0];
  return (
    findPlainLeaf(`${base}/add`) ||
    findPlainLeaf(`${base}/new`) ||
    (base.endsWith('-list') ? findPlainLeaf(base.slice(0, -'-list'.length)) : null)
  );
};

const isEditPath = (pathname: string) => {
  const path = pathname.split('?')[0];
  return path.includes('/edit') || /\/\d+\/edit(?:\/|$)/.test(path);
};

const isQueryEdit = (search: string, matchedPath: string) => {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const recordId = params.get('id') || params.get('userId');
  return Boolean(recordId) && isCreateCatalogPath(matchedPath);
};

export const requiredActionForPath = (
  pathname: string,
  matchedPath: string,
  search = ''
): PermissionActionKey => {
  const path = pathname.split('?')[0];
  if (isEditPath(path) || isQueryEdit(search, matchedPath)) return 'edit';
  if (
    isCreateCatalogPath(matchedPath) ||
    matchedPath.split('?')[0].endsWith('/add') ||
    path.endsWith('/add') ||
    path.endsWith('/new') ||
    path.includes('/add/')
  ) {
    return 'add';
  }
  return 'view';
};

export const permissionTargetForPath = (pathname: string, search = ''): string | null => {
  const matched = matchCatalogPath(pathname, search);
  if (!matched) return null;
  if (isEditPath(pathname.split('?')[0]) || isQueryEdit(search, matched)) {
    return relatedCreatePath(matched) ?? matched;
  }
  return matched;
};

const sectionLeaves = (section: AppMenuSection) => flattenMenuLeaves([section]);

export const canOpenPath = (
  pathname: string,
  can: (path: string, action: PermissionActionKey) => boolean,
  search = ''
): boolean => {
  if (isAlwaysOpenPath(pathname.split('?')[0])) return true;

  const hub = pathname.split('?')[0].match(/^\/hub\/([^/]+)(?:\/([^/]+))?/);
  if (hub) {
    if (hub[1] === 'favourites') return true;
    const section = appMenu.find((item) => item.id === hub[1]);
    if (!section) return false;
    if (hub[2]) {
      const group = findGroupInSection(section, hub[2]);
      if (!group) return sectionLeaves(section).some((leaf) => can(leaf.path, 'view'));
      return flattenMenuLeaves([
        { id: section.id, label: section.label, children: group.children },
      ]).some((leaf) => can(leaf.path, 'view'));
    }
    return sectionLeaves(section).some((leaf) => can(leaf.path, 'view'));
  }

  const target = permissionTargetForPath(pathname, search);
  if (!target) return true;
  const required = requiredActionForPath(pathname, target, search);
  if (target.includes('/salary-structure') && required === 'edit') {
    return can(target, 'edit') || can(target, 'add');
  }
  return can(target, required);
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
