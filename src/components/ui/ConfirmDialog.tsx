/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the confirm dialog for the components ui.
 */
import { AlertTriangle, CircleHelp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/*
 * This function is used to define the ConfirmDialogProps type.
*/
type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const LEAVE_MS = 280;

/*
 * This function is used to define the ConfirmDialog type.
*/
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setLeaving(false);
      return;
    }
    if (!mounted) return;
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setLeaving(false);
    }, LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  if (!mounted) return null;

  const Icon = danger ? AlertTriangle : CircleHelp;

  return createPortal(
    <div
      className={`ui-dialog-backdrop${leaving ? ' is-leaving' : ''}`}
      role="presentation"
      onClick={() => {
        if (!busy && !leaving) onCancel();
      }}
    >
      <div
        className={`ui-dialog ui-dialog--confirm${danger ? ' is-danger' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ui-confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="ui-dialog-accent" aria-hidden="true" />
        <div className="ui-dialog-icon" aria-hidden="true">
          <span className="ui-dialog-icon-ring" />
          <Icon size={22} strokeWidth={2.2} />
        </div>
        <h3 id="ui-confirm-title" className="ui-dialog-title">
          {title}
        </h3>
        <p className="ui-dialog-message">{message}</p>
        <div className="ui-dialog-actions">
          <button type="button" className="btn ui-dialog-cancel" onClick={onCancel} disabled={busy || leaving}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ui-dialog-confirm${danger ? ' is-danger' : ''}`}
            onClick={onConfirm}
            disabled={busy || leaving}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
