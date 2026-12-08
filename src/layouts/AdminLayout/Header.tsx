import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { logout } from '../../stores/slices/authSlice';
import {
  fetchActiveFinancialYear,
  type FinancialYearLookup,
} from '../../services/dashboardService';

type HeaderProps = {
  title: string;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
};

let financialYearCache: FinancialYearLookup | null | undefined;

export default function Header({
  title,
  isSidebarOpen,
  onToggleSidebar,
}: HeaderProps) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [financialYear, setFinancialYear] = useState<FinancialYearLookup | null>(
    financialYearCache === undefined ? null : financialYearCache
  );
  const profileRef = useRef<HTMLDivElement>(null);

  const displayName = user?.fullName || user?.userName || 'Admin';
  const initial = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setDateStr(
        now.toLocaleDateString('en-GB', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        })
      );
      setTimeStr(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (financialYearCache !== undefined) {
      setFinancialYear(financialYearCache);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const fy = await fetchActiveFinancialYear();
        financialYearCache = fy;
        if (!cancelled) setFinancialYear(fy);
      } catch {
        financialYearCache = null;
        if (!cancelled) setFinancialYear(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const fyLabel =
    financialYear?.yearCode || financialYear?.yearName
      ? financialYear.yearCode || financialYear.yearName
      : null;

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          {isSidebarOpen ? <PanelLeftClose size={18} /> : <Menu size={18} />}
        </button>

        <div className="header-page-icon" aria-hidden="true">
          <LayoutDashboard size={18} />
        </div>

        <div>
          <h1 className="header-title">{title}</h1>
        </div>

        <div className="datetime-capsule ms-2">
          <CalendarDays size={15} />
          <span>{dateStr}</span>
          <span className="divider" />
          <span className="live-dot" />
          <Clock3 size={15} />
          <span>{timeStr}</span>
        </div>
      </div>

      <div className="header-right">
        {fyLabel ? (
          <div className="fy-capsule" title={financialYear?.yearName ?? undefined}>
            <span className="fy-label">FY</span>
            <strong>{fyLabel}</strong>
          </div>
        ) : null}

        <button type="button" className="header-icon-btn" title="Notifications">
          <Bell size={16} />
          <span className="notif-dot" />
        </button>

        <div className="profile-wrap" ref={profileRef}>
          <button
            type="button"
            className="profile-pill"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
          >
            <span className="profile-avatar">{initial}</span>
            <span className="profile-meta">
              <strong>{displayName}</strong>
              <span>{user?.role || 'User'}</span>
            </span>
          </button>

          {profileOpen && (
            <div className="profile-menu" role="menu">
              <div className="profile-menu-head">
                <span className="profile-avatar">{initial}</span>
                <div>
                  <strong>{displayName}</strong>
                  <div className="text-muted small">{user?.role || 'User'}</div>
                </div>
              </div>
              <button
                type="button"
                className="profile-logout"
                onClick={() => {
                  setProfileOpen(false);
                  void dispatch(logout());
                }}
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
