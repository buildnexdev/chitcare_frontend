/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the back navigation for the utils.
 */
import {
  appMenu,
  findMenuLeaf,
  findMenuSection,
  isMenuLeaf,
  slugify,
  type AppMenuLeaf,
  type AppMenuNode,
  type AppMenuSection,
} from '../constants/appMenu';
import type { BreadcrumbItem } from '../components/ui/Breadcrumb';

/*
 * This function is used to define the BackNavigation type.
*/
export type BackNavigation = {
  backTo: string;
  backLabel: string;
  crumbs: BreadcrumbItem[];
};

const CRUD_TAIL =
  /\/(add|new|edit|view|register|permissions)(?:\/[^/]+)?$/i;
const ID_CRUD_TAIL = /\/[^/]+\/(edit|view|register)(?:\/.*)?$/i;
const EDIT_ID_TAIL = /\/edit\/[^/]+$/i;

/*
 * This function is used to define the stripCrudSegment type.
*/
const stripCrudSegment = (pathname: string): string | null => {
  if (EDIT_ID_TAIL.test(pathname)) {
    return pathname.replace(EDIT_ID_TAIL, '');
  }
  if (ID_CRUD_TAIL.test(pathname)) {
    return pathname.replace(ID_CRUD_TAIL, '');
  }
  if (CRUD_TAIL.test(pathname)) {
    return pathname.replace(CRUD_TAIL, '');
  }
  return null;
};

/*
 * This function is used to define the findLeafContext type.
*/
const findLeafContext = (
  pathname: string
): { section: AppMenuSection; group?: AppMenuNode; leaf: AppMenuLeaf } | null => {
  const leaf = findMenuLeaf(pathname);
  if (!leaf) return null;

  for (const section of appMenu) {
    for (const child of section.children) {
      if (isMenuLeaf(child)) {
        if (child.path === leaf.path || pathname === child.path || pathname.startsWith(`${child.path}/`)) {
          return { section, leaf: child };
        }
      } else {
        for (const nested of child.children) {
          if (
            isMenuLeaf(nested) &&
            (nested.path === leaf.path ||
              pathname === nested.path ||
              pathname.startsWith(`${nested.path}/`))
          ) {
            return { section, group: child, leaf: nested };
          }
        }
      }
    }
  }

  const section = findMenuSection(pathname);
  if (section && leaf) return { section, leaf };
  return null;
};

/*
 * This function is used to define the hubFor type.
*/
const hubFor = (sectionId: string, group?: AppMenuNode) =>
  group ? `/hub/${sectionId}/${slugify(group.label)}` : `/hub/${sectionId}`;

/**
 * Resolves back target + breadcrumb trail for any admin route.
 */
export const resolveBackNavigation = (pathname: string): BackNavigation | null => {
  if (!pathname || pathname === '/' || pathname === '/dashboard/overview') {
    return null;
  }

  const hubMatch = pathname.match(/^\/hub\/([^/]+)(?:\/([^/]+))?\/?$/);
  if (hubMatch) {
    const sectionId = hubMatch[1];
    const groupSlug = hubMatch[2];

    if (sectionId === 'favourites') {
      return {
        backTo: '/dashboard/overview',
        backLabel: 'Dashboard',
        crumbs: [
          { label: 'Dashboard', to: '/dashboard/overview' },
          { label: 'Favourites' },
        ],
      };
    }

    const section = appMenu.find((item) => item.id === sectionId);
    const sectionLabel = section?.label ?? sectionId;

    if (groupSlug && section) {
      const group = section.children.find(
        (child) => !isMenuLeaf(child) && slugify(child.label) === groupSlug
      ) as AppMenuNode | undefined;

      return {
        backTo: `/hub/${sectionId}`,
        backLabel: sectionLabel,
        crumbs: [
          { label: 'Dashboard', to: '/dashboard/overview' },
          { label: sectionLabel, to: `/hub/${sectionId}` },
          { label: group?.label ?? groupSlug },
        ],
      };
    }

    return {
      backTo: '/dashboard/overview',
      backLabel: 'Dashboard',
      crumbs: [
        { label: 'Dashboard', to: '/dashboard/overview' },
        { label: sectionLabel },
      ],
    };
  }

  const listPath = stripCrudSegment(pathname);
  if (listPath && listPath !== pathname) {
    const ctx = findLeafContext(listPath) ?? findLeafContext(pathname);
    const listLeaf = findMenuLeaf(listPath);
    const crumbs: BreadcrumbItem[] = [{ label: 'Dashboard', to: '/dashboard/overview' }];

    if (ctx?.section) {
      crumbs.push({
        label: ctx.section.label,
        to: `/hub/${ctx.section.id}`,
      });
      if (ctx.group) {
        crumbs.push({
          label: ctx.group.label,
          to: hubFor(ctx.section.id, ctx.group),
        });
      }
    }

    crumbs.push({
      label: listLeaf?.label ?? 'List',
      to: listPath,
    });

    const actionLabel = pathname.includes('/add') || pathname.endsWith('/new')
      ? 'Add'
      : pathname.includes('/edit')
        ? 'Edit'
        : pathname.includes('/view')
          ? 'View'
          : 'Details';
    crumbs.push({ label: actionLabel });

    return {
      backTo: listPath,
      backLabel: listLeaf?.label ?? 'Back to list',
      crumbs,
    };
  }

  const ctx = findLeafContext(pathname);
  if (ctx) {
    const backTo = hubFor(ctx.section.id, ctx.group);
    const crumbs: BreadcrumbItem[] = [
      { label: 'Dashboard', to: '/dashboard/overview' },
      { label: ctx.section.label, to: `/hub/${ctx.section.id}` },
    ];
    if (ctx.group) {
      crumbs.push({
        label: ctx.group.label,
        to: hubFor(ctx.section.id, ctx.group),
      });
    }
    crumbs.push({ label: ctx.leaf.label });

    return {
      backTo,
      backLabel: ctx.group?.label ?? ctx.section.label,
      crumbs,
    };
  }

  const section = findMenuSection(pathname);
  if (section && section.id !== 'dashboard') {
    return {
      backTo: `/hub/${section.id}`,
      backLabel: section.label,
      crumbs: [
        { label: 'Dashboard', to: '/dashboard/overview' },
        { label: section.label, to: `/hub/${section.id}` },
        { label: findMenuLeaf(pathname)?.label ?? 'Page' },
      ],
    };
  }

  if (pathname.startsWith('/support/tickets')) {
    const isList = pathname === '/support/tickets';
    return {
      backTo: isList ? '/dashboard/overview' : '/support/tickets',
      backLabel: isList ? 'Dashboard' : 'Help & Support',
      crumbs: [
        { label: 'Dashboard', to: '/dashboard/overview' },
        { label: 'Help & Support', ...(isList ? {} : { to: '/support/tickets' }) },
        ...(isList ? [] : [{ label: pathname.endsWith('/new') ? 'Raise Ticket' : 'Ticket' }]),
      ],
    };
  }

  return {
    backTo: '/dashboard/overview',
    backLabel: 'Dashboard',
    crumbs: [
      { label: 'Dashboard', to: '/dashboard/overview' },
      { label: findMenuLeaf(pathname)?.label ?? (pathname === '/profile' ? 'My Profile' : 'Page') },
    ],
  };
};
