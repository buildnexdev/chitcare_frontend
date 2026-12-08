import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const menuPath = resolve(__dirname, '../src/constants/appMenu.ts');
const outPath = resolve(
  __dirname,
  '../../chitcare_backend/src/modules/access-control/permissionCatalog.generated.json'
);

const SECTION_IDS = new Set([
  'masters',
  'transactions',
  'utilities',
  'reports',
  'consolidation',
  'security',
  'hr',
]);

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const isLeaf = (node) => node && typeof node === 'object' && 'path' in node;

const pageKeyFromLeaf = (leaf) => {
  if (leaf.page && leaf.page !== 'module') return String(leaf.page);
  const path = String(leaf.path || '');
  const parts = path.split('/').filter(Boolean);
  return slugify(parts.slice(-1)[0] || leaf.label);
};

const collectPages = (nodes) => {
  const pages = [];
  const seen = new Set();
  for (const node of nodes) {
    if (!isLeaf(node)) continue;
    const pageKey = pageKeyFromLeaf(node);
    if (seen.has(pageKey)) continue;
    seen.add(pageKey);
    pages.push({
      pageKey,
      pageName: String(node.label),
      path: String(node.path),
    });
  }
  return pages;
};

const buildGroups = (section) => {
  const groups = [];
  const flatLeaves = [];

  for (const child of section.children || []) {
    if (isLeaf(child)) {
      flatLeaves.push(child);
      continue;
    }
    const pages = collectPages(child.children || []);
    if (!pages.length) continue;
    groups.push({
      subModuleKey: slugify(child.label),
      subModuleName: String(child.label),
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

const main = async () => {
  const mod = await import(pathToFileURL(menuPath).href);
  const appMenu = mod.appMenu;
  if (!Array.isArray(appMenu)) {
    throw new Error('appMenu export not found');
  }

  const catalog = appMenu
    .filter((section) => SECTION_IDS.has(section.id))
    .map((section) => ({
      moduleKey: section.id === 'hr' ? 'hr-management' : section.id,
      moduleName:
        section.id === 'masters'
          ? 'Masters'
          : section.id === 'transactions'
            ? 'Transactions'
            : section.id === 'utilities'
              ? 'Utilities'
              : section.id === 'reports'
                ? 'Reports'
                : section.id === 'consolidation'
                  ? 'Consolidation'
                  : section.id === 'security'
                    ? 'Security'
                    : 'HR Management',
      subModules: buildGroups(section),
    }))
    .filter((module) => module.subModules.some((group) => group.pages.length > 0));

  writeFileSync(outPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  const pageCount = catalog.reduce(
    (sum, module) =>
      sum + module.subModules.reduce((inner, group) => inner + group.pages.length, 0),
    0
  );
  console.log(`Wrote ${catalog.length} modules / ${pageCount} pages -> ${outPath}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
