/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Modal shown when this account signs in on another device.
 */
import { MonitorSmartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../../services/apiClient';
import { SESSION_CONFLICT_EVENT } from '../../services/sessionConflict';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { clearSession, logout } from '../../stores/slices/authSlice';

const CHECK_MS = 10000;

export default function SessionConflictModal() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const token = useAppSelector((state) => state.auth.token);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(SESSION_CONFLICT_EVENT, show);
    return () => window.removeEventListener(SESSION_CONFLICT_EVENT, show);
  }, []);

  useEffect(() => {
    if (!token) {
      setOpen(false);
      return;
    }
    if (open) return;

    const check = () => {
      void api.get('/auth/me').catch(() => undefined);
    };
    check();
    const timer = window.setInterval(check, CHECK_MS);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [token, open]);

  if (!open || !token) return null;

  const leave = async (action: 'login' | 'logout') => {
    setBusy(true);
    if (action === 'logout') {
      await dispatch(logout());
    } else {
      dispatch(clearSession());
    }
    setOpen(false);
    setBusy(false);
    navigate('/login', { replace: true });
  };

  return createPortal(
    <div className="ui-dialog-backdrop session-conflict-backdrop" role="presentation">
      <div
        className="ui-dialog ui-dialog--confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-conflict-title"
      >
        <span className="ui-dialog-accent" aria-hidden="true" />
        <div className="ui-dialog-icon" aria-hidden="true">
          <span className="ui-dialog-icon-ring" />
          <MonitorSmartphone size={22} strokeWidth={2.2} />
        </div>
        <h3 id="session-conflict-title" className="ui-dialog-title">
          Signed in on another device
        </h3>
        <p className="ui-dialog-message">
          This account was signed in on another device. Choose Login to sign in again, or Logout to leave this session.
        </p>
        <div className="ui-dialog-actions">
          <button
            type="button"
            className="btn ui-dialog-confirm"
            onClick={() => void leave('login')}
            disabled={busy}
          >
            Login
          </button>
          <button
            type="button"
            className="btn ui-dialog-cancel"
            onClick={() => void leave('logout')}
            disabled={busy}
          >
            Logout
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
