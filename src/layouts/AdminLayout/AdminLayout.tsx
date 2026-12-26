/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the admin layout for the app.
 */
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  findGroupInSection,
  findMenuLeaf,
  findMenuParentLabel,
  findMenuSection,
  getSectionById,
} from '../../constants/appMenu';
import PageWatermark from '../../components/layout/PageWatermark';
import { LoadingSpinner } from '../../components/ui';
import { isFingerprintComplete } from '../../modules/auth/fingerprintGate';
import { isSessionSetupComplete } from '../../modules/auth/sessionSetup';
import { usePermissions } from '../../permissions/PermissionContext';
import { useAppSelector } from '../../stores/hooks';
import { resolveBackNavigation } from '../../utils/backNavigation';
import Footer from './Footer';
import Header from './Header';
import ModuleTopNav from './ModuleTopNav';
import Sidebar from './Sidebar';
import SubHeader from './SubHeader';
import '../../styles/security.css';

const SIDEBAR_KEY = 'chitsolution-sidebar-open';

/* Pages that open full width without the left sidebar: the dashboard, My Profile and Help & Support. */
const isOverallDashboard = (pathname: string) =>
  pathname === '/profile' ||
  pathname === '/support' ||
  pathname.startsWith('/support/') ||
  pathname === '/dashboard' ||
  pathname === '/dashboard/overview' ||
  pathname.startsWith('/dashboard/overview/');

/*
 * This function is used to define the useHubTrail type.
*/
function useHubTrail(pathname: string): { sectionLabel: string; pageLabel: string } | null {
  const hubMatch = pathname.match(/^\/hub\/([^/]+)(?:\/([^/]+))?/);
  if (!hubMatch) return null;

  const sectionId = hubMatch[1];
  const groupSlug = hubMatch[2];

  if (sectionId === 'favourites') {
    return { sectionLabel: 'Favourites', pageLabel: 'Favourites' };
  }

  const section = getSectionById(sectionId);
  if (!section) return { sectionLabel: 'Chit Solution', pageLabel: sectionId };

  if (groupSlug) {
    const group = findGroupInSection(section, groupSlug);
    return {
      sectionLabel: section.label,
      pageLabel: group?.label ?? groupSlug,
    };
  }

  return { sectionLabel: section.label, pageLabel: section.label };
}

/*
 * This function is used to define the AdminLayout type.
*/
export default function AdminLayout() {
  const { token } = useAppSelector((state) => state.auth);
  const permissions = usePermissions();
  const location = useLocation();
  const navigate = useNavigate();
  const overallDashboard = isOverallDashboard(location.pathname);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined' && isOverallDashboard(window.location.pathname)) {
      return false;
    }
    const saved = localStorage.getItem(SIDEBAR_KEY);
    return saved !== null ? saved === 'true' : true;
  });
  const [readyPath, setReadyPath] = useState(location.pathname);
  const pageLoading = readyPath !== location.pathname;

  useEffect(() => {
    if (overallDashboard) return;
    localStorage.setItem(SIDEBAR_KEY, String(sidebarOpen));
  }, [sidebarOpen, overallDashboard]);

  useEffect(() => {
    if (overallDashboard) {
      setSidebarOpen(false);
      return;
    }
    setSidebarOpen(true);
  }, [overallDashboard]);

  useEffect(() => {
    if (readyPath === location.pathname) return;
    const timer = window.setTimeout(() => setReadyPath(location.pathname), 450);
    return () => window.clearTimeout(timer);
  }, [location.pathname, readyPath]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!isFingerprintComplete(token)) {
    return <Navigate to="/fingerprint" replace />;
  }

  if (!isSessionSetupComplete(token)) {
    return <Navigate to="/session-setup" replace />;
  }

  const accessDenied = permissions.ready && !permissions.canOpen(location.pathname, location.search);

  const hubTrail = useHubTrail(location.pathname);
  const leaf = findMenuLeaf(location.pathname);
  const section = findMenuSection(location.pathname);

  const title = hubTrail
    ? hubTrail.pageLabel
    : location.pathname.endsWith('/new')
      ? 'Add New Employee'
      : (leaf?.label ?? section?.label ?? 'Dashboard');

  const sectionLabel = hubTrail
    ? hubTrail.sectionLabel
    : location.pathname.endsWith('/new')
      ? 'Human Resource'
      : (findMenuParentLabel(location.pathname) ?? section?.label ?? 'Dashboard');

  const pageLabel = hubTrail
    ? hubTrail.pageLabel
    : location.pathname.endsWith('/new')
      ? 'Add New Employee'
      : leaf?.label ?? (section?.label === sectionLabel ? undefined : section?.label);

  const nav = resolveBackNavigation(location.pathname);

  return (
    <div className={`app-shell${overallDashboard ? ' is-overall-dashboard' : ''}`}>
      {!overallDashboard && sidebarOpen ? (
        <button
          type="button"
          className="app-sidebar-backdrop d-lg-none border-0"
          aria-label="Close sidebar overlay"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {overallDashboard ? null : (
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      )}

      <div className="app-shell-body">
      <div className="app-main">
        <Header
          isSidebarOpen={overallDashboard ? false : sidebarOpen}
          onToggleSidebar={() => {
            if (overallDashboard) return;
            setSidebarOpen((open) => !open);
          }}
          hideSidebarToggle={overallDashboard}
        />

        <ModuleTopNav onNavigate={() => setSidebarOpen(true)} />

        <SubHeader
          sectionLabel={sectionLabel}
          pageLabel={pageLabel ?? title}
          backTo={nav?.backTo}
          backLabel={nav?.backLabel}
          crumbs={nav?.crumbs}
        />

        <div className="app-content">
          <div className={`content-panel${hubTrail ? ' content-panel--hub' : ''}`}>
            {pageLoading ? (
              <div className="ui-page-loading-overlay">
                <LoadingSpinner label="Loading page…" />
              </div>
            ) : null}
            <div
              key={location.pathname}
              className={`content-panel-page${pageLoading ? ' is-waiting' : ' is-entered'}`}
            >
              {!permissions.ready ? (
                <LoadingSpinner label="Loading permissions…" />
              ) : accessDenied ? (
                <div className="sec-perm-denied">
                  <h3>Access denied</h3>
                  <p>Your role does not include permission to open this page.</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate('/dashboard/overview')}
                  >
                    Go to Dashboard
                  </button>
                </div>
              ) : (
                <Outlet />
              )}
            </div>
          </div>
          <PageWatermark />
        </div>
      </div>
      <Footer />
      </div>
    </div>
  );
}
