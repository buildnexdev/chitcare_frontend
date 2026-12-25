import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appMenu, isMenuLeaf, type AppMenuLeaf, type AppMenuNode } from '../src/constants/appMenu';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(
  __dirname,
  '../../chitcare_backend/src/modules/access-control/permissionCatalog.generated.json'
);

const SECTION_IDS = new Set([
  'dashboard',
  'masters',
  'transactions',
  'utilities',
  'reports',
  'consolidation',
  'security',
  'hr',
]);

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  masters: 'Masters',
  transactions: 'Transactions',
  utilities: 'Utilities',
  reports: 'Reports',
  consolidation: 'Consolidation',
  security: 'Security',
  hr: 'Human Resource',
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const pageKeyFromLeaf = (leaf: AppMenuLeaf) => {
  const pathKey = slugify(String(leaf.path || '').replace(/^\//, ''));
  if (pathKey) return pathKey;
  if (leaf.page && leaf.page !== 'module') return String(leaf.page);
  return slugify(leaf.label);
};

const collectPages = (nodes: Array<AppMenuLeaf | AppMenuNode>) => {
  const pages: Array<{ pageKey: string; pageName: string; path: string }> = [];
  const seen = new Set<string>();
  for (const node of nodes) {
    if (!isMenuLeaf(node)) continue;
    const pageKey = pageKeyFromLeaf(node);
    if (seen.has(pageKey)) continue;
    seen.add(pageKey);
    pages.push({
      pageKey,
      pageName: node.label,
      path: node.path,
    });
  }
  return pages;
};

const buildGroups = (children: Array<AppMenuLeaf | AppMenuNode>) => {
  const groups: Array<{
    subModuleKey: string;
    subModuleName: string;
    pages: Array<{ pageKey: string; pageName: string; path: string }>;
  }> = [];
  const flatLeaves: AppMenuLeaf[] = [];

  for (const child of children) {
    if (isMenuLeaf(child)) {
      flatLeaves.push(child);
      continue;
    }
    const pages = collectPages(child.children || []);
    if (!pages.length) continue;
    groups.push({
      subModuleKey: slugify(child.label),
      subModuleName: child.label,
      pages,
    });
  }

  if (flatLeaves.length) {
    groups.unshift({
      subModuleKey: 'general',
      subModuleName: 'General',
      pages: collectPages(flatLeaves),
    });
  }

  return groups;
};

const catalog = appMenu
  .filter((section) => SECTION_IDS.has(section.id))
  .map((section) => ({
    moduleKey: section.id,
    moduleName: MODULE_LABELS[section.id] || section.label,
    subModules: buildGroups(section.children),
  }))
  .filter((module) => module.subModules.some((group) => group.pages.length > 0));

writeFileSync(outPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

const pageCount = catalog.reduce(
  (sum, module) =>
    sum + module.subModules.reduce((inner, group) => inner + group.pages.length, 0),
  0
);
console.log(`Wrote ${catalog.length} modules / ${pageCount} pages -> ${outPath}`);
