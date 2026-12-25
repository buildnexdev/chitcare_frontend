/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description Staff sign-in with username and password.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import PageWatermark from '../../components/layout/PageWatermark';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { clearError, login } from '../../stores/slices/authSlice';
import '../../styles/login.css';
import { isFingerprintComplete } from './fingerprintGate';
import { isSessionSetupComplete } from './sessionSetup';

/* Login schema */
const loginSchema = Yup.object({
  username: Yup.string().trim().required('Username is required'),
  password: Yup.string().required('Password is required'),
});

/* Forgot password schema */
const forgotSchema = Yup.object({
  identifier: Yup.string().trim().required('Username or email is required'),
});

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const forgotRequested = searchParams.get('forgot') === '1';
  const { token, loading, error } = useAppSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'forgot'>(forgotRequested ? 'forgot' : 'login');
  const [forgotDone, setForgotDone] = useState(false);

  useEffect(() => {
    if (!forgotRequested) return;
    setMode('forgot');
    setForgotDone(false);
  }, [forgotRequested]);

  if (token && !forgotRequested) {
    if (!isFingerprintComplete(token)) return <Navigate to="/fingerprint" replace />;
    return <Navigate to={isSessionSetupComplete(token) ? '/dashboard/overview' : '/session-setup'} replace />;
  }

  const startPasswordLogin = async (username: string, password: string) => {
    dispatch(clearError());
    const result = await dispatch(login({ username, password }));
    if (login.fulfilled.match(result)) {
      navigate('/fingerprint', { replace: true });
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
          <p>
            Manage members, chit groups, collections, auctions and accounts from one secure workspace.
          </p>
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

          {mode === 'login' ? (
            <>
              <div className="login-form-head">
                <p className="login-kicker">Secure access</p>
                <h2>Sign in</h2>
                <p className="lead">Use your staff credentials to open the workspace.</p>
              </div>

              {error ? (
                <div className="login-alert" role="alert">
                  {error}
                </div>
              ) : null}

              <Formik
                initialValues={{ username: '', password: '' }}
                validationSchema={loginSchema}
                onSubmit={async (values) => {
                  await startPasswordLogin(values.username.trim(), values.password);
                }}
              >
                {({ isSubmitting }) => (
                  <Form noValidate className="login-form">
                    <div className="login-field">
                      <label htmlFor="username">Username</label>
                      <div className="login-input-shell">
                        <UserRound size={17} />
                        <Field
                          id="username"
                          name="username"
                          type="text"
                          placeholder="Username, email, or phone"
                          autoComplete="username"
                        />
                      </div>
                      <div className="login-error">
                        <ErrorMessage name="username" />
                      </div>
                    </div>

                    <div className="login-field">
                      <div className="login-field-row">
                        <label htmlFor="password">Password</label>
                        <button
                          type="button"
                          className="login-forgot-link"
                          onClick={() => {
                            dispatch(clearError());
                            setForgotDone(false);
                            setMode('forgot');
                          }}
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="login-input-shell">
                        <LockKeyhole size={17} />
                        <Field
                          id="password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter your password"
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          className="login-eye-btn"
                          onClick={() => setShowPassword((open) => !open)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                      <div className="login-error">
                        <ErrorMessage name="password" />
                      </div>
                    </div>

                    <button type="submit" className="login-submit" disabled={loading || isSubmitting}>
                      {loading || isSubmitting ? 'Signing in...' : 'Sign in'}
                    </button>
                  </Form>
                )}
              </Formik>
            </>
          ) : (
            <>
              <div className="login-form-head">
                <p className="login-kicker">Account recovery</p>
                <h2>Forgot password</h2>
                <p className="lead">Enter your username or email. Your administrator can help reset access.</p>
              </div>

              {forgotDone ? (
                <div className="login-alert login-alert--success" role="status">
                  If an account matches, your administrator will be notified to reset the password.
                </div>
              ) : (
                <Formik
                  initialValues={{ identifier: '' }}
                  validationSchema={forgotSchema}
                  onSubmit={async (_values, helpers) => {
                    await new Promise((resolve) => setTimeout(resolve, 450));
                    setForgotDone(true);
                    helpers.setSubmitting(false);
                  }}
                >
                  {({ isSubmitting }) => (
                    <Form noValidate className="login-form">
                      <div className="login-field">
                        <label htmlFor="identifier">Username or email</label>
                        <div className="login-input-shell">
                          <UserRound size={17} />
                          <Field id="identifier" name="identifier" type="text" placeholder="Username or email" autoComplete="username" />
                        </div>
                        <div className="login-error">
                          <ErrorMessage name="identifier" />
                        </div>
                      </div>
                      <button type="submit" className="login-submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Submitting...' : 'Submit request'}
                      </button>
                    </Form>
                  )}
                </Formik>
              )}

              <button
                type="button"
                className="login-back-link"
                onClick={() => {
                  if (token) {
                    navigate(isFingerprintComplete(token) ? (isSessionSetupComplete(token) ? '/dashboard/overview' : '/session-setup') : '/fingerprint');
                    return;
                  }
                  setMode('login');
                  setForgotDone(false);
                }}
              >
                {token ? 'Back to workspace' : 'Back to sign in'}
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
