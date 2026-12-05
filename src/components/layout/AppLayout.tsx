import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  findMenuLeaf,
  findMenuParentLabel,
  findMenuSection,
} from '../../config/appMenu';
import { useAppSelector } from '../../store/hooks';
import Footer from './Footer';
import Header from './Header';
import Sidebar from './Sidebar';

const SIDEBAR_KEY = 'chitcare-sidebar-open';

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

  const leaf = findMenuLeaf(location.pathname);
  const section = findMenuSection(location.pathname);
  const title =
    location.pathname.endsWith('/new')
      ? 'Add New Employee'
      : leaf?.label ?? section?.label ?? 'Dashboard';
  const breadcrumb =
    location.pathname.endsWith('/new')
      ? 'HR Management'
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
          <div className="content-panel">
            <Outlet />
          </div>
          <Footer pageLabel={title} />
        </div>
      </div>
    </div>
  );
}
