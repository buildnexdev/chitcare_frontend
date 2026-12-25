/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Fingerprint check shown after a successful username and password sign-in.
 */
import { FingerprintPattern } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import PageWatermark from '../../components/layout/PageWatermark';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { applySession, logout } from '../../stores/slices/authSlice';
import type { AuthUser } from '../../stores/slices/authSlice';
import '../../styles/login.css';
import { biometricSupported, loginWithBiometric, registerBiometric } from './biometric';
import { isFingerprintComplete, markFingerprintComplete } from './fingerprintGate';
import { isSessionSetupComplete } from './sessionSetup';

  
export default function FingerprintAuthPage() {

  /**
   * @description Dispatch
   */
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { token, user } = useAppSelector((state) => state.auth);
  const [bioReady, setBioReady] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void biometricSupported().then(setBioReady);
  }, []);

  if (!token) return <Navigate to="/login" replace />;
  if (isFingerprintComplete(token)) {
    return <Navigate to={isSessionSetupComplete(token) ? '/dashboard/overview' : '/session-setup'} replace />;
  }

  const continueAfterFingerprint = (nextToken: string) => {
    markFingerprintComplete(nextToken);
    navigate(isSessionSetupComplete(nextToken) ? '/dashboard/overview' : '/session-setup', { replace: true });
  };

  const authenticate = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (localStorage.getItem('chit-biometric-id')) {
        const session = await loginWithBiometric();
        const verified = session.user as AuthUser;
        if (user?.userId && verified.userId !== user.userId) {
          throw new Error('This fingerprint belongs to another account. Sign in again.');
        }
        dispatch(
          applySession({
            token: session.token,
            refreshToken: session.refreshToken,
            user: verified,
          })
        );
        continueAfterFingerprint(session.token);
        return;
      }

      await registerBiometric();
      continueAfterFingerprint(token);
    } catch (err) {
      if (err instanceof Error && err.name === 'InvalidStateError') {
        localStorage.setItem('chit-biometric', '1');
        continueAfterFingerprint(token);
        return;
      }
      setMessage(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Fingerprint authentication was cancelled or timed out. Try again.'
          : err instanceof Error
            ? err.message
            : 'Fingerprint authentication failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <PageWatermark tone="light" />
      <section className="login-visual">
        <img src="/brand/login-panel.jpg" alt="" className="login-visual-photo" />
        <div className="login-visual-shade" />
        <div className="login-visual-copy">
          <img src="/brand/chit-solution-logo.png" alt="" className="login-visual-logo" />
          <p className="login-kicker">Chit Fund ERP</p>
          <h1>Every Chit Operation. One Connected Platform.</h1>
          <p>Manage members, chit groups, collections, auctions and accounts from one secure workspace.</p>
        </div>
      </section>

      <section className="login-auth">
        <div className="login-form-wrap">
          <div className="login-wordmark">
            <span className="login-wordmark-name">
              <span className="login-wordmark-chit">Chit</span>{' '}
              <span className="login-wordmark-solution">Solution</span>
            </span>
            <span className="login-wordmark-tag">Staff sign in</span>
          </div>

          <div className="login-form-head">
            <p className="login-kicker">Second step</p>
            <h2>Fingerprint authentication</h2>
            <p className="lead">Confirm your fingerprint to open the workspace.</p>
          </div>

          {message ? (
            <div className="login-alert" role="alert">
              {message}
            </div>
          ) : null}

          {bioReady === false ? (
            <div className="login-alert" role="status">
              Fingerprint authentication needs a device with a fingerprint reader or Windows Hello.
            </div>
          ) : (
            <button
              type="button"
              className="login-submit"
              onClick={() => void authenticate()}
              disabled={busy || bioReady !== true}
            >
              <FingerprintPattern size={18} />
              {busy ? 'Waiting for fingerprint...' : 'Authenticate with fingerprint'}
            </button>
          )}

          <button
            type="button"
            className="login-bio-btn login-skip-btn"
            onClick={() => continueAfterFingerprint(token)}
          >
            Skip now
          </button>

          <button
            type="button"
            className="login-back-link"
            onClick={() => {
              void dispatch(logout());
              navigate('/login', { replace: true });
            }}
            disabled={busy}
          >
            Back to sign in
          </button>
        </div>
      </section>
    </div>
  );
}
