/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the header for the admin layout.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Clock3,
  LogOut,
  Menu,
  PanelLeftClose,
  UserRound,
} from 'lucide-react';
import BrandLogo from '../../components/brand/BrandLogo';
import { useAppDispatch, useAppSelector } from '../../stores/hooks';
import { logout } from '../../stores/slices/authSlice';
import {
  fetchActiveFinancialYear,
  type FinancialYearLookup,
} from '../../services/dashboardService';
import { generalSettingsApi } from '../../services/generalSettingsService';
import { resolveUploadUrl } from '../../services/groupSubscriberService';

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
const FY_KEY = 'chitsolution-active-fy-id';
const BRANCH_KEY = 'chitsolution-active-branch-id';
let financialYearCache: FinancialYearLookup | null | undefined;
let yearOptionsCache: YearOption[] | undefined;
let branchOptionsCache: BranchOption[] | undefined;
let companyNameCache: string | undefined;
/* Lookup caches belong to one signed-in user (company / branch scope differs per user). */
let cacheOwner: number | null = null;

/* Create the format financial year label */
const formatFyLabel = (yearCode: string, yearName: string, start?: string | null, end?: string | null) => {
  if (start && end) {
    const fromYear = start.slice(0, 4);
    const toYear = end.slice(0, 4);
    if (fromYear && toYear) return `${fromYear} to ${toYear}`;
  }
  const code = yearCode || yearName;
  const match = code.match(/(20\d{2})\s*[-/to]+\s*(20\d{2}|\d{2})/i);
  if (match) {
    const endYear = match[2].length === 2 ? `${match[1].slice(0, 2)}${match[2]}` : match[2];
    return `${match[1]} to ${endYear}`;
  }
  return code || 'Financial Year';
};

/* Create the header */
export default function Header({
  isSidebarOpen,
  onToggleSidebar,
  hideSidebarToggle = false,
}: HeaderProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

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

  /* Create the date string */
  const [dateStr, setDateStr] = useState('');

  /* Create the time string */
  const [timeStr, setTimeStr] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [companyName, setCompanyName] = useState(companyNameCache ?? 'Chit Solution');
  const [yearOptions, setYearOptions] = useState<YearOption[]>(yearOptionsCache ?? []);
  const [branchOptions, setBranchOptions] = useState<BranchOption[]>(branchOptionsCache ?? []);
  const [selectedFyId, setSelectedFyId] = useState<string>(() => localStorage.getItem(FY_KEY) ?? '');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    () => localStorage.getItem(BRANCH_KEY) ?? ''
  );
  const [financialYear, setFinancialYear] = useState<FinancialYearLookup | null>(
    financialYearCache === undefined ? null : financialYearCache
  );
  const profileRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);

  const displayName = user?.fullName || user?.userName || 'Admin';
  const roleLabel = user?.role || 'User';
  const initial = displayName.charAt(0).toUpperCase();
  const photoUrl = resolveUploadUrl(user?.employeePhoto) || '';

  /* Create the use effect */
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
        }).toLowerCase()
      );
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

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
          setBranchOptions(options);
          setSelectedBranchId((prev) => {
            if (prev && options.some((item) => String(item.branchId) === prev)) return prev;
            const defaultId = String(
              settings?.defaults?.defaultBranchId ||
                user?.branchId ||
                options[0]?.branchId ||
                ''
            );
            if (defaultId) localStorage.setItem(BRANCH_KEY, defaultId);
            return defaultId;
          });
        } else if (branchOptionsCache) {
          setBranchOptions(branchOptionsCache);
        }

        if (lookups?.financialYears) {
          const options = lookups.financialYears.map((item) => ({
            financialYearId: item.financialYearId,
            yearCode: item.yearCode,
            yearName: item.yearName,
            label: formatFyLabel(item.yearCode, item.yearName),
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
            label: formatFyLabel(
              activeFy.yearCode ?? '',
              activeFy.yearName ?? '',
              activeFy.startDate,
              activeFy.endDate
            ),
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
    const onDocClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!profileRef.current?.contains(target)) setProfileOpen(false);
      if (!helpRef.current?.contains(target)) setHelpOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  /* Create the on fy change */
  const onFyChange = (value: string) => {
    setSelectedFyId(value);
    localStorage.setItem(FY_KEY, value);
    const selected = yearOptions.find((item) => String(item.financialYearId) === value);
    if (selected) {
      setFinancialYear({
        financialYearId: selected.financialYearId,
        yearCode: selected.yearCode,
        yearName: selected.yearName,
        startDate: null,
        endDate: null,
        status: 'Active',
      });
    }
  };

  /* Create the on branch change */
  const onBranchChange = (value: string) => {
    setSelectedBranchId(value);
    localStorage.setItem(BRANCH_KEY, value);
  };

  /* Create the selected fy label */
  const selectedFyLabel =
    yearOptions.find((item) => String(item.financialYearId) === selectedFyId)?.label ||
    (financialYear
      ? formatFyLabel(
          financialYear.yearCode ?? '',
          financialYear.yearName ?? '',
          financialYear.startDate,
          financialYear.endDate
        )
      : 'Select year');

  const selectedBranchLabel =
    branchOptions.find((item) => String(item.branchId) === selectedBranchId)?.label ||
    'Select branch';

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

        <div className="header-brand" aria-hidden="true">
          <BrandLogo variant="mark" />
        </div>
      </div>

      <div className="header-center">
        <div className="header-company" title={companyName}>
          <strong className="header-company-name">{companyName}</strong>
        </div>

        <label className="header-select">
          <span className="header-select-label">Branch</span>
          <span className="header-select-control">
            <select
              className="header-select-input"
              value={selectedBranchId}
              onChange={(event) => onBranchChange(event.target.value)}
              aria-label="Branch filter"
            >
              {branchOptions.length === 0 ? (
                <option value="">{selectedBranchLabel}</option>
              ) : (
                branchOptions.map((item) => (
                  <option key={item.branchId} value={String(item.branchId)}>
                    {item.label}
                  </option>
                ))
              )}
            </select>
            <ChevronDown size={12} className="header-select-chevron" aria-hidden="true" />
          </span>
        </label>

        <label className="header-select">
          <span className="header-select-label">FY</span>
          <span className="header-select-control">
            <select
              className="header-select-input header-select-input--fy"
              value={selectedFyId}
              onChange={(event) => onFyChange(event.target.value)}
              aria-label="Financial year filter"
            >
              {yearOptions.length === 0 ? (
                <option value="">{selectedFyLabel}</option>
              ) : (
                yearOptions.map((item) => (
                  <option key={item.financialYearId} value={String(item.financialYearId)}>
                    {item.label}
                  </option>
                ))
              )}
            </select>
            <ChevronDown size={12} className="header-select-chevron" aria-hidden="true" />
          </span>
        </label>
      </div>

      <div className="header-right">
        <div className="header-datetime" aria-live="polite">
          <CalendarDays size={14} />
          <span>{dateStr}</span>
          <span className="header-datetime-sep">,</span>
          <Clock3 size={14} />
          <span>{timeStr}</span>
        </div>

        <div className="header-actions">
          <div className="header-help-wrap" ref={helpRef}>
            <button
              type="button"
              className="header-icon-btn"
              title="Help and Support"
              aria-expanded={helpOpen}
              onClick={() => {
                setHelpOpen((open) => !open);
                setProfileOpen(false);
              }}
            >
              <CircleHelp size={14} />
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

          <button type="button" className="header-icon-btn" title="Notifications">
            <Bell size={14} />
            <span className="notif-dot" />
          </button>
        </div>

        <div className="profile-wrap" ref={profileRef}>
          <button
            type="button"
            className={`profile-trigger${profileOpen ? ' is-open' : ''}`}
            onClick={() => {
              setProfileOpen((open) => !open);
              setHelpOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label={`${displayName}, ${roleLabel}`}
          >
            {photoUrl ? (
              <img src={photoUrl} alt="" className="profile-avatar-img" />
            ) : (
              <span className="profile-avatar">{initial}</span>
            )}
          </button>

          {profileOpen ? (
            <div className="profile-menu" role="menu">
              <div className="profile-menu-head">
                <strong>{displayName}</strong>
                <span className="profile-menu-role">{roleLabel}</span>
              </div>
              <div className="profile-menu-list">
                <button
                  type="button"
                  className="profile-menu-item"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/profile');
                  }}
                >
                  <UserRound size={16} />
                  Profile
                </button>
                <button
                  type="button"
                  className="profile-menu-item profile-menu-item--danger"
                  onClick={() => {
                    setProfileOpen(false);
                    void dispatch(logout());
                  }}
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
