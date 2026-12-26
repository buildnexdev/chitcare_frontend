/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the header for the admin layout.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Clock3,
  Inbox,
  KeyRound,
  LogOut,
  Menu,
  PanelLeftClose,
  UserRound,
} from 'lucide-react';
import BrandLogo from '../../components/brand/BrandLogo';
import { FY_KEY, isSessionSetupComplete } from '../../modules/auth/sessionSetup';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { logout } from '../../stores/slices/authSlice';
import api from '../../services/apiClient';
import { unwrapApiData } from '../../services/apiEnvelope';
import {
  fetchActiveFinancialYear,
  type FinancialYearLookup,
} from '../../services/dashboardService';
import { generalSettingsApi } from '../../services/generalSettingsService';

/* Create the header props */
type HeaderProps = {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  hideSidebarToggle?: boolean;
};

/* Create the year option */
type YearOption = {
  financialYearId: number;
  yearCode: string;
  yearName: string;
  label: string;
};

/* Create the branch option */
type BranchOption = {
  branchId: number;
  branchCode: string;
  branchName: string;
  label: string;
};

/* Create the financial year key */
const BRANCH_KEY = 'chitsolution-active-branch-id';
let financialYearCache: FinancialYearLookup | null | undefined;
let yearOptionsCache: YearOption[] | undefined;
let branchOptionsCache: BranchOption[] | undefined;
let companyNameCache: string | undefined;
/* Lookup caches belong to one signed-in user (company / branch scope differs per user). */
let cacheOwner: number | null = null;

/* Create the format day label */
const formatDay = (value?: string | null) => {
  const raw = String(value ?? '').slice(0, 10);
  const [year, month, day] = raw.split('-');
  if (!year || !month || !day) return '';
  return `${day}-${month}-${year}`;
};

/* Create the format financial year range */
const formatFyRange = (start?: string | null, end?: string | null, fallback = '') => {
  const from = formatDay(start);
  const to = formatDay(end);
  if (from && to) return `${from} to ${to}`;
  const parts = fallback.split(/\s+-\s+/);
  if (parts.length === 2 && parts[0].includes('/')) {
    return `${parts[0].replaceAll('/', '-')} to ${parts[1].replaceAll('/', '-')}`;
  }
  return fallback || 'Financial Year';
};

/* Create the pad clock part */
const padClock = (value: number) => String(value).padStart(2, '0');

/* Create the header */
export default function Header({
  isSidebarOpen,
  onToggleSidebar,
  hideSidebarToggle = false,
}: HeaderProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);
  const canOpenMainMenu = isSessionSetupComplete(token) && location.pathname !== '/session-setup';

  if (cacheOwner !== (user?.userId ?? null)) {
    if (cacheOwner !== null) {
      localStorage.removeItem(BRANCH_KEY);
      localStorage.removeItem(FY_KEY);
    }
    financialYearCache = undefined;
    yearOptionsCache = undefined;
    branchOptionsCache = undefined;
    companyNameCache = undefined;
    cacheOwner = user?.userId ?? null;
  }

  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [companyName, setCompanyName] = useState(companyNameCache ?? '');
  const [yearOptions, setYearOptions] = useState<YearOption[]>(yearOptionsCache ?? []);
  const [selectedFyId, setSelectedFyId] = useState<string>(() => localStorage.getItem(FY_KEY) ?? '');
  const [financialYear, setFinancialYear] = useState<FinancialYearLookup | null>(
    financialYearCache === undefined ? null : financialYearCache
  );
  const [fyRange, setFyRange] = useState('');
  const [now, setNow] = useState(() => new Date());
  const profileRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);

  const displayName = user?.fullName || user?.userName || 'Admin';

  /* Create the use effect */
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [activeFy, settings, lookups] = await Promise.all([
          financialYearCache === undefined
            ? fetchActiveFinancialYear()
            : Promise.resolve(financialYearCache),
          companyNameCache === undefined
            ? generalSettingsApi.get().catch(() => null)
            : Promise.resolve(null),
          yearOptionsCache === undefined || branchOptionsCache === undefined
            ? generalSettingsApi.lookups().catch(() => null)
            : Promise.resolve(null),
        ]);

        if (cancelled) return;

        if (financialYearCache === undefined) {
          financialYearCache = activeFy;
        }
        setFinancialYear(financialYearCache ?? null);

        if (settings?.company?.companyName) {
          companyNameCache = settings.company.companyName;
          setCompanyName(settings.company.companyName);
        } else if (companyNameCache) {
          setCompanyName(companyNameCache);
        }

        if (lookups?.branches) {
          const options = lookups.branches.map((item) => ({
            branchId: item.branchId,
            branchCode: item.branchCode,
            branchName: item.branchName,
            label: item.branchCode
              ? `${item.branchCode} - ${item.branchName}`
              : item.branchName,
          }));
          branchOptionsCache = options;
          const savedBranch = localStorage.getItem(BRANCH_KEY) ?? '';
          if (!savedBranch || !options.some((item) => String(item.branchId) === savedBranch)) {
            const defaultId = String(
              settings?.defaults?.defaultBranchId ||
                user?.branchId ||
                options[0]?.branchId ||
                ''
            );
            if (defaultId) localStorage.setItem(BRANCH_KEY, defaultId);
          }
        }

        if (lookups?.financialYears) {
          const options = lookups.financialYears.map((item) => ({
            financialYearId: item.financialYearId,
            yearCode: item.yearCode,
            yearName: item.yearName,
            label: item.yearName || item.yearCode,
          }));
          yearOptionsCache = options;
          setYearOptions(options);
          setSelectedFyId((prev) => {
            if (prev) return prev;
            const defaultId = String(
              settings?.defaults?.defaultFinancialYearId ||
                activeFy?.financialYearId ||
                options[0]?.financialYearId ||
                ''
            );
            if (defaultId) localStorage.setItem(FY_KEY, defaultId);
            return defaultId;
          });
        } else if (yearOptionsCache) {
          setYearOptions(yearOptionsCache);
        } else if (activeFy?.financialYearId) {
          const option = {
            financialYearId: activeFy.financialYearId,
            yearCode: activeFy.yearCode ?? '',
            yearName: activeFy.yearName ?? '',
            label: formatFyRange(activeFy.startDate, activeFy.endDate, activeFy.yearName ?? ''),
          };
          yearOptionsCache = [option];
          setYearOptions([option]);
          setSelectedFyId((prev) => {
            if (prev) return prev;
            const id = String(option.financialYearId);
            localStorage.setItem(FY_KEY, id);
            return id;
          });
        }
      } catch {
        if (!cancelled && financialYearCache === undefined) {
          financialYearCache = null;
          setFinancialYear(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /* Create the use effect */
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  /* Create the use effect */
  useEffect(() => {
    let cancelled = false;
    void api
      .get('/auth/session-setup')
      .then((response) => {
        if (cancelled) return;
        const data = unwrapApiData<{
          financialYears: Array<{ financialYearId: number; label: string }>;
        }>(response.data);
        const selectedId = localStorage.getItem(FY_KEY) || selectedFyId;
        const selected = data.financialYears.find((item) => String(item.financialYearId) === selectedId);
        setFyRange(formatFyRange(null, null, selected?.label ?? ''));
      })
      .catch(() => {
        if (!cancelled) setFyRange('');
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFyId]);

  /* Create the use effect */
  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!profileRef.current?.contains(target)) setProfileOpen(false);
      if (!helpRef.current?.contains(target)) setHelpOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  /* Create the selected fy label */
  const selectedFyLabel =
    fyRange ||
    (financialYear && String(financialYear.financialYearId) === selectedFyId
      ? formatFyRange(financialYear.startDate, financialYear.endDate, financialYear.yearName ?? '')
      : '') ||
    yearOptions.find((item) => String(item.financialYearId) === selectedFyId)?.label ||
    'Financial Year';

  const dateLabel = `${padClock(now.getDate())}-${padClock(now.getMonth() + 1)}-${now.getFullYear()}`;
  const timeLabel = `${padClock(now.getHours())}:${padClock(now.getMinutes())}:${padClock(now.getSeconds())}`;

  const companyLabel = companyName;
  const companyBlock = (
    <>
      <span className="header-brand header-icon-anim is-logo" aria-hidden="true">
        <BrandLogo variant="mark" />
      </span>
      <strong className="header-company-name">{companyLabel}</strong>
    </>
  );

  return (
    <header className="app-header">
      <div className="header-left">
        {hideSidebarToggle ? null : (
          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          >
            {isSidebarOpen ? <PanelLeftClose size={16} /> : <Menu size={16} />}
          </button>
        )}

        {canOpenMainMenu ? (
          <Link to="/dashboard/overview" className="header-company header-company-link" title="Go to main menu">
            {companyBlock}
          </Link>
        ) : (
          <div className="header-company" title={companyLabel}>
            {companyBlock}
          </div>
        )}
      </div>

      <div className="header-center">
        <div className="header-session" title={`Financial year ${selectedFyLabel}`}>
          <span className="header-session-icon header-icon-anim is-fy" aria-hidden="true">
            <CalendarDays size={13} />
          </span>
          <span className="header-session-copy">
            <span className="header-session-kicker">Financial Year</span>
            <strong>{selectedFyLabel}</strong>
          </span>
          <button
            type="button"
            className="header-session-btn"
            onClick={() => navigate('/session-setup')}
          >
            Change
          </button>
        </div>
        <div className="header-clock" aria-live="polite">
          <span className="header-clock-icon header-icon-anim is-clock" aria-hidden="true">
            <Clock3 size={13} />
          </span>
          <span>{dateLabel}</span>
          <span className="header-clock-time">{timeLabel}</span>
        </div>
      </div>

      <div className="header-right">
        <Link to="/masters/website-enquiries" className="header-help-btn" title="Website enquiries">
          <span className="header-help-icon header-icon-anim is-help" aria-hidden="true">
            <Inbox size={13} />
          </span>
          Enquiry
        </Link>
        <div className="header-help-wrap" ref={helpRef}>
          <button
            type="button"
            className="header-help-btn"
            title="Help and Support"
            aria-expanded={helpOpen}
            onClick={() => {
              setHelpOpen((open) => !open);
              setProfileOpen(false);
            }}
          >
            <span className="header-help-icon header-icon-anim is-help" aria-hidden="true">
              <CircleHelp size={13} />
            </span>
            Help and Support
          </button>
          {helpOpen ? (
            <div className="header-help-menu" role="menu">
              <div className="header-help-title">Help &amp; Support</div>
              <p className="header-help-text">
                Need assistance with Chit Solution? Raise a ticket and track the reply.
              </p>
              <Link
                to="/support/tickets/new"
                className="header-help-link"
                onClick={() => setHelpOpen(false)}
              >
                Raise a ticket
              </Link>
              <Link
                to="/support/tickets"
                className="header-help-link"
                onClick={() => setHelpOpen(false)}
              >
                View tickets
              </Link>
            </div>
          ) : null}
        </div>

        <div className="profile-wrap" ref={profileRef}>
          <button
            type="button"
            className={`header-user-btn${profileOpen ? ' is-open' : ''}`}
            onClick={() => {
              setProfileOpen((open) => !open);
              setHelpOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            <span className="header-user-icon header-icon-anim is-user" aria-hidden="true">
              <UserRound size={13} />
            </span>
            <span>{displayName}</span>
            <ChevronDown size={13} aria-hidden="true" />
          </button>

          {profileOpen ? (
            <div className="profile-menu" role="menu">
              <div className="profile-menu-list">
                <button
                  type="button"
                  className="profile-menu-item"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/login?forgot=1');
                  }}
                >
                  <span className="header-menu-icon is-key" aria-hidden="true">
                    <KeyRound size={14} />
                  </span>
                  Forgot password
                </button>
                <button
                  type="button"
                  className="profile-menu-item profile-menu-item--danger"
                  onClick={() => {
                    setProfileOpen(false);
                    void dispatch(logout());
                  }}
                >
                  <span className="header-menu-icon is-logout" aria-hidden="true">
                    <LogOut size={14} />
                  </span>
                  Logout
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
