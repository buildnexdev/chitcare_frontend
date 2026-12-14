/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the login page for the auth.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Eye, EyeOff, LockKeyhole, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import * as Yup from 'yup';
import LoginSceneSafe from '../../components/common/login/LoginSceneSafe';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { clearError, login } from '../../stores/slices/authSlice';
import '../../styles/login.css';

const loginSchema = Yup.object({
  username: Yup.string().trim().required('Username is required'),
  password: Yup.string().required('Password is required'),
  captcha: Yup.string().trim().required('Captcha is required'),
});

const forgotSchema = Yup.object({
  identifier: Yup.string().trim().required('Username or email is required'),
});

/*
 * This function is used to define the makeCaptchaCode type.
*/
const makeCaptchaCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]!;
  }
  return code;
};

/*
 * This function is used to define the LoginPage type.
*/
export default function LoginPage() {
  const dispatch = useAppDispatch();
  const { token, loading, error } = useAppSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [captchaCode, setCaptchaCode] = useState(makeCaptchaCode);
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [forgotDone, setForgotDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const drawCaptcha = useCallback((code: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#dbeafe');
    gradient.addColorStop(1, '#eff6ff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 5; i += 1) {
      ctx.strokeStyle = `rgba(30, 64, 175, ${0.18 + Math.random() * 0.25})`;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.lineTo(Math.random() * width, Math.random() * height);
      ctx.stroke();
    }

    for (let i = 0; i < 24; i += 1) {
      ctx.fillStyle = `rgba(15, 23, 42, ${0.08 + Math.random() * 0.18})`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const step = width / (code.length + 1);
    for (let i = 0; i < code.length; i += 1) {
      const char = code[i]!;
      const size = 20 + Math.floor(Math.random() * 6);
      ctx.font = `700 ${size}px Manrope, Segoe UI, sans-serif`;
      ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#1d4ed8';
      ctx.save();
      ctx.translate(step * (i + 1), height / 2 + (Math.random() * 6 - 3));
      ctx.rotate((Math.random() * 22 - 11) * (Math.PI / 180));
      ctx.fillText(char, 0, 0);
      ctx.restore();
    }
  }, []);

  const refreshCaptcha = useCallback(() => {
    const next = makeCaptchaCode();
    setCaptchaCode(next);
    setCaptchaError(null);
    requestAnimationFrame(() => drawCaptcha(next));
  }, [drawCaptcha]);

  useEffect(() => {
    drawCaptcha(captchaCode);
  }, [captchaCode, drawCaptcha]);

  if (token) {
    return <Navigate to="/dashboard/overview" replace />;
  }

  return (
    <div className="login-page">
      <section className="login-visual" aria-hidden="true">
        <LoginSceneSafe />
        <div className="login-visual-shade" />
        <div className="login-stage-glow" />
      </section>

      <section className="login-auth">
        <div className="login-form-wrap">
          <div className="login-emblem" aria-hidden="true">
            <img src="/brand/chit-solution-logo.png" alt="" decoding="async" />
          </div>
          <div className="login-wordmark">
            <span className="login-wordmark-name">
              <span className="login-wordmark-chit">Chit</span>{' '}
              <span className="login-wordmark-solution">Solution</span>
            </span>
            <span className="login-wordmark-tag">Chit Fund ERP</span>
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
                initialValues={{ username: '', password: '', captcha: '' }}
                validationSchema={loginSchema}
                onSubmit={async (values, helpers) => {
                  if (values.captcha.trim().toUpperCase() !== captchaCode) {
                    setCaptchaError('Captcha does not match. Try again.');
                    refreshCaptcha();
                    helpers.setFieldValue('captcha', '');
                    return;
                  }
                  setCaptchaError(null);
                  dispatch(clearError());
                  const result = await dispatch(
                    login({
                      username: values.username.trim(),
                      password: values.password,
                    })
                  );
                  if (login.rejected.match(result)) {
                    refreshCaptcha();
                    helpers.setFieldValue('captcha', '');
                  }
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

                    <div className="login-field">
                      <label htmlFor="captcha">Captcha</label>
                      <div className="login-captcha">
                        <canvas
                          ref={canvasRef}
                          className="login-captcha-canvas"
                          width={148}
                          height={44}
                          aria-label="Captcha image"
                        />
                        <button
                          type="button"
                          className="login-captcha-refresh"
                          onClick={refreshCaptcha}
                          aria-label="Refresh captcha"
                          title="Refresh captcha"
                        >
                          <RefreshCw size={15} />
                        </button>
                        <div className="login-input-shell login-captcha-input">
                          <ShieldCheck size={17} />
                          <Field
                            id="captcha"
                            name="captcha"
                            type="text"
                            placeholder="Enter captcha"
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            onInput={() => setCaptchaError(null)}
                          />
                        </div>
                      </div>
                      <div className="login-error">
                        {captchaError || <ErrorMessage name="captcha" />}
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
                            className="ui-loading-spinner-ring login-submit-spinner"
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
            </>
          ) : (
            <>
              <div className="login-form-head">
                <p className="login-kicker">Account recovery</p>
                <h2>Forgot password</h2>
                <p className="lead">
                  Enter your username or email. Your administrator can help reset access.
                </p>
              </div>

              {forgotDone ? (
                <div className="login-alert login-alert--success" role="status">
                  If an account matches, your administrator will be notified to reset the
                  password.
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
                          <Field
                            id="identifier"
                            name="identifier"
                            type="text"
                            placeholder="Username or email"
                            autoComplete="username"
                          />
                        </div>
                        <div className="login-error">
                          <ErrorMessage name="identifier" />
                        </div>
                      </div>

                      <button type="submit" className="login-submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <span
                              className="ui-loading-spinner-ring login-submit-spinner"
                              aria-hidden="true"
                            />
                            Submitting...
                          </>
                        ) : (
                          'Submit request'
                        )}
                      </button>
                    </Form>
                  )}
                </Formik>
              )}

              <button
                type="button"
                className="login-back-link"
                onClick={() => {
                  setMode('login');
                  setForgotDone(false);
                  refreshCaptcha();
                }}
              >
                Back to sign in
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
