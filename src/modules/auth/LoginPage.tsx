import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Eye, EyeOff, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Navigate } from 'react-router-dom';
import * as Yup from 'yup';
import BrandLogo from '../../components/brand/BrandLogo';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { clearError, login } from '../../stores/slices/authSlice';
import '../../styles/login.css';

const LoginScene3D = lazy(() => import('../../components/common/login/LoginScene3D'));

const loginSchema = Yup.object({
  username: Yup.string().trim().required('Username is required'),
  password: Yup.string().required('Password is required'),
});

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const { token, loading, error } = useAppSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  if (token) {
    return <Navigate to="/dashboard/overview" replace />;
  }

  return (
    <div className="login-page">
      <Suspense fallback={<div className="login-3d-canvas" aria-hidden="true" />}>
        <LoginScene3D />
      </Suspense>
      <div className="login-overlay" />

      <div className="login-content">
        <section className="login-brand-copy" aria-label="Chit Solution">
          <div className="login-brand-mark">
            <BrandLogo variant="full" className="login-brand-logo" />
          </div>

          <h1>
            Enter the
            <br />
            chit vault.
          </h1>
          <p>
            A secure portal for members, collections, HR, and everyday chit
            operations — built for clarity and control.
          </p>

          <div className="login-brand-footer">
            <span className="login-chip">
              <ShieldCheck size={14} />
              JWT secured access
            </span>
            <span className="login-chip">3D vault portal</span>
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-form-wrap">
            <div className="login-mobile-brand">
              <BrandLogo variant="mark" className="login-mobile-logo" />
              <div className="login-mobile-copy">
                <strong>Chit Solution</strong>
                <span>CHIT FUND ERP</span>
              </div>
            </div>

            <p className="login-kicker">Sign in</p>
            <h2>Welcome back</h2>
            <p className="lead">Continue to your Chit Solution workspace.</p>

            {error ? (
              <div className="login-alert" role="alert">
                {error}
              </div>
            ) : null}

            <Formik
              initialValues={{ username: '', password: '' }}
              validationSchema={loginSchema}
              onSubmit={async (values) => {
                dispatch(clearError());
                await dispatch(
                  login({
                    username: values.username.trim(),
                    password: values.password,
                  })
                );
              }}
            >
              {({ isSubmitting }) => (
                <Form noValidate>
                  <div className="login-field">
                    <label htmlFor="username">Username</label>
                    <div className="login-input-shell">
                      <UserRound size={18} />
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
                    <label htmlFor="password">Password</label>
                    <div className="login-input-shell">
                      <LockKeyhole size={18} />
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
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <div className="login-error">
                      <ErrorMessage name="password" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="login-submit"
                    disabled={loading || isSubmitting}
                  >
                    {loading || isSubmitting ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm"
                          role="status"
                          aria-hidden="true"
                        />
                        Signing in...
                      </>
                    ) : (
                      'Sign in'
                    )}
                  </button>
                </Form>
              )}
            </Formik>

            <p className="login-demo">
              Demo: <strong>admin</strong> / <strong>admin123</strong>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
