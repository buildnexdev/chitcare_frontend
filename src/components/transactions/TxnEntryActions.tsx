/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 24/12/2026
 * @description Save, Save & New, Save & Print, Print, Cancel and Go To List actions for transaction entry pages.
 */
import { List, Printer, RotateCcw, Save, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePermissions } from '../../permissions/PermissionContext';
import { matchCatalogPath, requiredActionForPath } from '../../permissions/routeAccess';
import type { TxnSaveMode } from './txnSaveMode';
import TxnWhatsAppButton from './TxnWhatsAppButton';

export default function TxnEntryActions({
  isSubmitting,
  saveLabel,
  listPath,
  onPrint,
  saveDisabled,
  extra,
  trailing,
  isEdit,
  saveMode,
  submitForm,
}: {
  isSubmitting?: boolean;
  saveLabel: string;
  listPath: string;
  onPrint: () => void;
  saveDisabled?: boolean;
  extra?: ReactNode;
  trailing?: ReactNode;
  isEdit?: boolean;
  saveMode?: { mark: (mode: TxnSaveMode) => void };
  submitForm?: () => void | Promise<unknown>;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { can } = usePermissions();
  const pagePath = matchCatalogPath(location.pathname) ?? location.pathname;
  const writeAction = isEdit ? 'edit' : requiredActionForPath(location.pathname, pagePath);
  const canSave =
    can(pagePath, writeAction === 'view' ? (isEdit ? 'edit' : 'add') : writeAction) ||
    can(listPath, isEdit ? 'edit' : 'add');
  const canPrint = can(pagePath, 'print') || can(pagePath, 'view') || can(listPath, 'print');
  const showSaveModes = Boolean(saveMode && submitForm);

  const runSaveMode = (mode: TxnSaveMode) => {
    saveMode?.mark(mode);
    void Promise.resolve(submitForm?.()).finally(() => {
      saveMode?.mark('list');
    });
  };

  return (
    <div className="cg-entry-actions">
      <div className="cg-entry-buttons">
        {canSave ? (
          <button type="submit" className="cg-entry-save" disabled={isSubmitting || saveDisabled}>
            <Save size={15} />
            {isSubmitting ? 'Saving...' : saveLabel}
          </button>
        ) : null}
        {canSave && showSaveModes && !isEdit ? (
          <button
            type="button"
            className="cg-entry-new"
            disabled={isSubmitting || saveDisabled}
            onClick={() => runSaveMode('new')}
          >
            <RotateCcw size={15} />
            Save & New
          </button>
        ) : null}
        {canSave && showSaveModes ? (
          <button
            type="button"
            className="cg-entry-print"
            disabled={isSubmitting || saveDisabled}
            onClick={() => runSaveMode('print')}
          >
            <Printer size={15} />
            {isEdit ? 'Update & Print' : 'Save & Print'}
          </button>
        ) : null}
        {extra}
        {canPrint ? (
          <button type="button" className="cg-entry-print" disabled={isSubmitting} onClick={onPrint}>
            <Printer size={15} />
            Print
          </button>
        ) : null}
        <TxnWhatsAppButton kind="entry" />
        <button type="button" className="cg-entry-cancel" onClick={() => navigate(listPath)}>
          <X size={15} />
          Cancel
        </button>
        <button type="button" className="cg-entry-list" onClick={() => navigate(listPath)}>
          <List size={14} />
          Go To List
        </button>
        {trailing}
      </div>
    </div>
  );
}
