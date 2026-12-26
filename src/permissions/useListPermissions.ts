import { usePermissions } from './PermissionContext';
import { matchCatalogPath, relatedCreatePath } from './routeAccess';

export const useListPermissions = (listPath: string, entryPath?: string) => {
  const { can } = usePermissions();
  const listCatalog = matchCatalogPath(listPath) ?? listPath;
  const createPath = entryPath
    ? (matchCatalogPath(entryPath) ?? entryPath)
    : relatedCreatePath(listPath);
  const entryDiffers = Boolean(createPath && createPath !== listCatalog);

  return {
    createPath,
    canAdd: can(listCatalog, 'add') && (!entryDiffers || can(createPath as string, 'add')),
    canEdit: can(listCatalog, 'edit') && (!entryDiffers || can(createPath as string, 'edit')),
    canDelete: can(listCatalog, 'delete'),
    canCancel: can(listCatalog, 'cancel'),
    canExport: can(listCatalog, 'export'),
    canPrint: can(listCatalog, 'print'),
  };
};
