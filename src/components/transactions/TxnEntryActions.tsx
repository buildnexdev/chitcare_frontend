/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 24/12/2026
 * @description Save, Save & New, Save & Print, Print, Cancel and Go To List actions for transaction entry pages.
 */
import { List, Printer, RotateCcw, Save, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEntryPermission } from '../../permissions/useEntryPermission';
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
  showPrint = true,
  showWhatsApp = true,
}: {
  isSubmitting?: boolean;
  saveLabel: string;
  listPath: string;
  onPrint?: () => void;
  saveDisabled?: boolean;
  extra?: ReactNode;
  trailing?: ReactNode;
  isEdit?: boolean;
  saveMode?: { mark: (mode: TxnSaveMode) => void };
  submitForm?: () => void | Promise<unknown>;
  showPrint?: boolean;
  showWhatsApp?: boolean;
}) {
  const navigate = useNavigate();
  const { canSave, canPrint } = useEntryPermission(Boolean(isEdit));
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
        {showPrint && canSave && showSaveModes ? (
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
        {showPrint && canPrint ? (
          <button type="button" className="cg-entry-print" disabled={isSubmitting} onClick={() => onPrint?.()}>
            <Printer size={15} />
            Print
          </button>
        ) : null}
        {showWhatsApp ? <TxnWhatsAppButton kind="entry" /> : null}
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
