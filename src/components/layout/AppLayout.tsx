/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the app layout for the components layout.
 */
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  findMenuLeaf,
  findMenuParentLabel,
  findMenuSection,
} from '../../config/appMenu';
import { isFingerprintComplete } from '../../modules/auth/fingerprintGate';
import { useAppSelector } from '../../store/hooks';
import Header from './Header';
import Sidebar from './Sidebar';

const SIDEBAR_KEY = 'chitcare-sidebar-open';

/*
 * This function is used to define the AppLayout type.
*/
export default function AppLayout() {
  const { token } = useAppSelector((state) => state.auth);
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY);
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, String(sidebarOpen));
  }, [sidebarOpen]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!isFingerprintComplete(token)) {
    return <Navigate to="/fingerprint" replace />;
  }

  const leaf = findMenuLeaf(location.pathname);
  const section = findMenuSection(location.pathname);
  const title =
    location.pathname.endsWith('/new')
      ? 'Add New Employee'
      : leaf?.label ?? section?.label ?? 'Dashboard';
  const breadcrumb =
    location.pathname.endsWith('/new')
      ? 'Human Resource'
      : findMenuParentLabel(location.pathname) ?? section?.label;

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="app-sidebar-backdrop d-lg-none border-0"
          aria-label="Close sidebar overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="app-main">
        <Header
          title={title}
          breadcrumb={breadcrumb}
          isSidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
        />

        <div className="app-content">
          <div className="content-panel" key={location.pathname}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
