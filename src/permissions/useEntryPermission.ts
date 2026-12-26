import { useLocation } from 'react-router-dom';
import { usePermissions } from './PermissionContext';
import {
  pageUsesPrintPermission,
  permissionTargetForPath,
  requiredActionForPath,
} from './routeAccess';

export const useEntryPermission = (isEdit = false) => {
  const location = useLocation();
  const { can } = usePermissions();
  const target = permissionTargetForPath(location.pathname, location.search) ?? location.pathname;
  const editing = isEdit || location.pathname.split('?')[0].includes('/edit');
  const required = editing
    ? 'edit'
    : requiredActionForPath(location.pathname, target, location.search);
  const canSave =
    required === 'view' ? can(target, 'edit') || can(target, 'add') : can(target, required);
  const canPrint = !pageUsesPrintPermission(target) || can(target, 'print');

  return { target, canSave, canPrint, canEdit: can(target, 'edit') };
};
