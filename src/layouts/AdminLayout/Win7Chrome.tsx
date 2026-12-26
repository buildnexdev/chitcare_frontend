import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Search, Square, Minus } from 'lucide-react';
import { flattenMenuLeaves } from '../../constants/appMenu';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { logout } from '../../stores/slices/authSlice';

type Win7ChromeProps = {
  children: ReactNode;
  windowTitle: string;
  onToggleSidebar: () => void;
};

const PINNED = [
  { label: 'Dashboard', path: '/dashboard/overview' },
  { label: 'Favourites', path: '/hub/favourites' },
  { label: 'Masters', path: '/hub/masters' },
  { label: 'Enquiry', path: '/masters/website-enquiries' },
  { label: 'Transactions', path: '/hub/transactions' },
  { label: 'Reports', path: '/hub/reports' },
  { label: 'HR', path: '/hub/hr' },
  { label: 'My Profile', path: '/profile' },
  { label: 'Help & Support', path: '/support/tickets' },
];

export default function Win7Chrome({ children, windowTitle, onToggleSidebar }: Win7ChromeProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [startOpen, setStartOpen] = useState(false);
  const [maximized, setMaximized] = useState(true);
  const [query, setQuery] = useState('');
  const [clock, setClock] = useState(() => new Date());

  const displayName = user?.fullName || user?.userName || 'Admin';

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!startOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return flattenMenuLeaves()
      .filter((leaf) => leaf.label.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query]);

  const timeLabel = clock.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const dateLabel = clock.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const closeStart = () => {
    setStartOpen(false);
    setQuery('');
  };

  return (
    <div className={`win7-desktop${maximized ? ' is-max' : ''}`}>
      <div className="win7-window">
        <div className="win7-titlebar">
          <div className="win7-titlebar-icon" aria-hidden="true">
            <span className="win7-flag" />
          </div>
          <div className="win7-titlebar-label" title={windowTitle}>
            {windowTitle} — Chit Solution
          </div>
          <div className="win7-caption">
            <button
              type="button"
              className="win7-caption-btn"
              title="Minimize navigation"
              aria-label="Minimize navigation"
              onClick={onToggleSidebar}
            >
              <Minus size={12} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              className="win7-caption-btn"
              title={maximized ? 'Restore' : 'Maximize'}
              aria-label={maximized ? 'Restore window' : 'Maximize window'}
              onClick={() => setMaximized((open) => !open)}
            >
              <Square size={10} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              className="win7-caption-btn win7-caption-btn--close"
              title="Sign out"
              aria-label="Sign out"
              onClick={() => void dispatch(logout())}
            >
              ×
            </button>
          </div>
        </div>
        <div className="win7-window-body">{children}</div>
      </div>

      {startOpen ? (
        <button type="button" className="win7-start-scrim" aria-label="Close Start menu" onClick={closeStart} />
      ) : null}

      {startOpen ? (
        <div className="win7-start" role="dialog" aria-label="Start menu">
          <div className="win7-start-user">
            <div className="win7-start-avatar">{displayName.charAt(0).toUpperCase()}</div>
            <div>
              <strong>{displayName}</strong>
              <span>{user?.role || 'User'}</span>
            </div>
          </div>
          <div className="win7-start-cols">
            <div className="win7-start-left">
              <label className="win7-start-search">
                <Search size={14} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search programs and files"
                  autoFocus
                />
              </label>
              {query.trim() ? (
                <div className="win7-start-results">
                  {results.length === 0 ? (
                    <p className="win7-start-empty">No matches for “{query.trim()}”.</p>
                  ) : (
                    results.map((leaf) => (
                      <button
                        key={leaf.path}
                        type="button"
                        onClick={() => {
                          navigate(leaf.path);
                          closeStart();
                        }}
                      >
                        {leaf.label}
                      </button>
                    ))
                  )}
                </div>
              ) : (
                PINNED.map((item) => (
                  <NavLink key={item.path} to={item.path} onClick={closeStart}>
                    {item.label}
                  </NavLink>
                ))
              )}
            </div>
            <div className="win7-start-right">
              <p>Places</p>
              <NavLink to="/dashboard/overview" onClick={closeStart}>
                Home
              </NavLink>
              <NavLink to="/hub/masters" onClick={closeStart}>
                Documents
              </NavLink>
              <NavLink to="/hub/reports" onClick={closeStart}>
                Reports
              </NavLink>
              <NavLink to="/settings/general-settings" onClick={closeStart}>
                Control Panel
              </NavLink>
              <button
                type="button"
                className="win7-start-power"
                onClick={() => {
                  closeStart();
                  void dispatch(logout());
                }}
              >
                <LogOut size={14} />
                Shut down
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <footer className="win7-taskbar">
        <button
          type="button"
          className={`win7-orb${startOpen ? ' is-open' : ''}`}
          aria-label="Start"
          title="Start"
          onClick={() => setStartOpen((open) => !open)}
        >
          <span className="win7-flag win7-flag--orb" />
        </button>
        <button type="button" className="win7-task" title={windowTitle}>
          <span className="win7-flag win7-flag--tiny" />
          <span>Chit Solution</span>
        </button>
        <div className="win7-tray">
          <div className="win7-clock">
            <strong>{timeLabel}</strong>
            <span>{dateLabel}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
