/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 21/12/2026
 * @description Company and financial year selection shown right after staff sign-in.
 */
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import PageWatermark from '../../components/layout/PageWatermark';
import { LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, unwrapApiData } from '../../services/apiEnvelope';
import { useAppSelector } from '../../stores/hooks';
import { isFingerprintComplete } from './fingerprintGate';
import {
  COMPANY_KEY,
  FY_KEY,
  markSessionSetupComplete,
} from './sessionSetup';
import '../../styles/session-setup.css';

type SessionSetup = {
  companies: Array<{ companyId: number; companyName: string }>;
  financialYears: Array<{ financialYearId: number; label: string }>;
  ipAddress: string;
  lastLoginTime: string | null;
};

export default function SessionSetupPage() {
  const navigate = useNavigate();
  const token = useAppSelector((state) => state.auth.token);
  const [setup, setSetup] = useState<SessionSetup | null>(null);
  const [companyId, setCompanyId] = useState('');
  const [financialYearId, setFinancialYearId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void api
      .get('/auth/session-setup')
      .then((response) => {
        if (cancelled) return;
        const data = unwrapApiData<SessionSetup>(response.data);
        setSetup(data);
        const savedCompany = localStorage.getItem(COMPANY_KEY);
        const savedYear = localStorage.getItem(FY_KEY);
        const nextCompany =
          data.companies.find((item) => String(item.companyId) === savedCompany)?.companyId ??
          data.companies[0]?.companyId;
        const nextYear =
          data.financialYears.find((item) => String(item.financialYearId) === savedYear)?.financialYearId ??
          data.financialYears[0]?.financialYearId;
        setCompanyId(nextCompany ? String(nextCompany) : '');
        setFinancialYearId(nextYear ? String(nextYear) : '');
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          notifyError('Could not load selection', getApiMessage(err, 'Company and financial year could not be loaded.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;
  if (!isFingerprintComplete(token)) return <Navigate to="/fingerprint" replace />;

  const selectedCompanyName =
    setup?.companies.find((item) => String(item.companyId) === companyId)?.companyName ?? '';

  const continueToApp = () => {
    if (loading) return;
    if (!companyId || !financialYearId) {
      notifyError('Selection required', 'Select a company and a financial year before continuing.');
      return;
    }
    localStorage.setItem(COMPANY_KEY, companyId);
    localStorage.setItem(FY_KEY, financialYearId);
    markSessionSetupComplete(token);
    notifySuccess('Selection saved', 'Company and financial year are ready.');
    navigate('/dashboard/overview', { replace: true });
  };

  return (
    <div className="session-setup-page">
      <PageWatermark companyName={selectedCompanyName} tone="light" />
      <main className="session-setup-body">
        <section className="session-setup-visual">
          <img src="/brand/login-panel.jpg" alt="" className="session-setup-photo" />
          <div className="session-setup-shade" />
          <div className="session-setup-copy">
            <img src="/brand/chit-solution-logo.png" alt="" className="session-setup-logo" />
            <p className="session-setup-kicker">Chit Fund ERP</p>
            <h1 id="session-setup-title">Company and Financial Year Selection</h1>
            <p>
              {selectedCompanyName
                ? `Continue into ${selectedCompanyName} with the financial year for this session.`
                : 'Choose the company and financial year for this session.'}
            </p>
          </div>
        </section>

        <section className="session-setup-panel" aria-labelledby="session-setup-title" aria-busy={loading}>
          <div className="session-setup-card">
            <p className="session-setup-kicker">Workspace setup</p>
            <h2>Select and continue</h2>
            <p className="session-setup-lead">Pick the company and financial year, then open the workspace.</p>

            {loading ? (
              <div className="session-setup-loading">
                <LoadingSpinner label="Loading company and financial year…" />
              </div>
            ) : (
              <form
                className="session-setup-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  continueToApp();
                }}
              >
                <label className="session-setup-field">
                  <span>Company</span>
                  <select
                    value={companyId}
                    onChange={(event) => setCompanyId(event.target.value)}
                    disabled={!setup?.companies.length}
                  >
                    {setup?.companies.length ? (
                      setup.companies.map((item) => (
                        <option key={item.companyId} value={String(item.companyId)}>
                          {item.companyName}
                        </option>
                      ))
                    ) : (
                      <option value="">No company available</option>
                    )}
                  </select>
                </label>

                <label className="session-setup-field">
                  <span>Financial Year</span>
                  <select
                    value={financialYearId}
                    onChange={(event) => setFinancialYearId(event.target.value)}
                    disabled={!setup?.financialYears.length}
                  >
                    {setup?.financialYears.length ? (
                      setup.financialYears.map((item) => (
                        <option key={item.financialYearId} value={String(item.financialYearId)}>
                          {item.label}
                        </option>
                      ))
                    ) : (
                      <option value="">No financial year available</option>
                    )}
                  </select>
                </label>

                <div className="session-setup-meta">
                  <p>
                    <span>IP Address</span>
                    <strong>{setup?.ipAddress || '—'}</strong>
                  </p>
                  <p>
                    <span>Last Login</span>
                    <strong>{setup?.lastLoginTime || '—'}</strong>
                  </p>
                </div>

                <button type="submit" className="session-setup-next">
                  Next
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
