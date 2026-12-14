/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the header for the components layout.
 */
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
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { logout } from '../../store/slices/authSlice';

/*
 * This function is used to define the HeaderProps type.
*/
type HeaderProps = {
  title: string;
  breadcrumb?: string;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
};

/*
 * This function is used to define the Header type.
*/
export default function Header({
  title,
  breadcrumb,
  isSidebarOpen,
  onToggleSidebar,
}: HeaderProps) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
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
    const onDocClick = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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
          <div className="header-breadcrumb">
            Chit Solution
            {breadcrumb ? (
              <>
                <span className="mx-1">&gt;</span> {breadcrumb}
              </>
            ) : null}
            <span className="mx-1">&gt;</span> {title}
          </div>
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
