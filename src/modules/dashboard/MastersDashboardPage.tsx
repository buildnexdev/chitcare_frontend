/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the masters dashboard page.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookUser,
  Briefcase,
  CalendarRange,
  Landmark,
  Layers,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
  WalletCards,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  fetchMastersDashboard,
  type DashboardStatusCount,
  type MasterCardTotals,
  type MasterEntityKey,
  type MastersDashboard,
} from '../../services/dashboardService';
import '../../styles/dashboard.css';
import '../../styles/masters-dashboard.css';

/*
 * This function is used to define the RangePreset type.
*/
type RangePreset =
  | 'today'
  | 'yesterday'
  | 'thisWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisYear'
  | 'custom';

const RANGE_OPTIONS: Array<{ id: RangePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'lastWeek', label: 'Previous Week' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'lastMonth', label: 'Previous Month' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'custom', label: 'Custom Date' },
];

const PALETTE = ['#2563eb', '#16a34a', '#f59e0b', '#8b5cf6', '#f43f5e', '#0ea5e9', '#84cc16', '#64748b'];

/*
 * This function is used to define the iso type.
*/
const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/*
 * This function is used to define the shift type.
*/
const shift = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

/*
 * This function is used to define the resolveRange type.
*/
const resolveRange = (preset: RangePreset, custom: { from: string; to: string }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monday = shift(today, -((today.getDay() + 6) % 7));
  switch (preset) {
    case 'today':
      return { from: iso(today), to: iso(today) };
    case 'yesterday': {
      const day = shift(today, -1);
      return { from: iso(day), to: iso(day) };
    }
    case 'thisWeek':
      return { from: iso(monday), to: iso(today) };
    case 'lastWeek':
      return { from: iso(shift(monday, -7)), to: iso(shift(monday, -1)) };
    case 'lastMonth':
      return {
        from: iso(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
        to: iso(new Date(today.getFullYear(), today.getMonth(), 0)),
      };
    case 'thisYear':
      return { from: iso(new Date(today.getFullYear(), 0, 1)), to: iso(today) };
    case 'custom':
      return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
    case 'thisMonth':
    default:
      return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  }
};

/*
 * This function is used to define the fmt type.
*/
const fmt = (value: number) => new Intl.NumberFormat('en-IN').format(value || 0);

/*
 * This function is used to define the displayDate type.
*/
const displayDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

/*
 * This function is used to define the Donut type.
*/
function Donut({
  items,
  caption,
  emptyText,
}: {
  items: Array<{ label: string; value: number; color: string }>;
  caption: string;
  emptyText: string;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return <div className="dash-empty">{emptyText}</div>;
  let cursor = 0;
  const stops = items
    .map((item) => {
      const start = cursor;
      cursor += (item.value / total) * 100;
      return `${item.color} ${start}% ${cursor}%`;
    })
    .join(', ');
  return (
    <div className="dash-donut-wrap">
      <div className="dash-donut" style={{ background: `conic-gradient(${stops})` }}>
        <div className="dash-donut-hole">
          <div>
            <div className="dash-donut-total">{fmt(total)}</div>
            <div className="dash-donut-caption">{caption}</div>
          </div>
        </div>
      </div>
      <div className="dash-legend">
        {items.map((item) => (
          <div key={item.label} className="dash-legend-item">
            <span className="dash-legend-swatch" style={{ background: item.color }} />
            <span className="dash-legend-label" title={item.label}>
              {item.label}
            </span>
            <span className="dash-legend-value">
              {fmt(item.value)}
              <small className="md-legend-pct"> {Math.round((item.value / total) * 100)}%</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/*
 * This function is used to define the statusItems type.
*/
const statusItems = (rows: DashboardStatusCount[]) =>
  rows.map((row, index) => ({
    label: row.status,
    value: row.count,
    color: PALETTE[index % PALETTE.length],
  }));

const TREND_SERIES = [
  { key: 'members', label: 'Members', color: '#2563eb' },
  { key: 'enrollments', label: 'Enrollments', color: '#16a34a' },
  { key: 'guarantors', label: 'Guarantors', color: '#f59e0b' },
] as const;

/*
 * This function is used to define the TrendChart type.
*/
function TrendChart({ data }: { data: MastersDashboard['trend'] }) {
  const max = Math.max(1, ...data.flatMap((point) => TREND_SERIES.map((s) => point[s.key])));
  const total = data.reduce(
    (sum, point) => sum + TREND_SERIES.reduce((inner, s) => inner + point[s.key], 0),
    0
  );
  if (!data.length || total === 0) {
    return <div className="dash-empty">No new registrations in this period.</div>;
  }
  const width = 100;
  const height = 100;
  const x = (index: number) => (data.length === 1 ? width / 2 : (index / (data.length - 1)) * width);
  const y = (value: number) => height - (value / max) * (height - 6);
  const labelStep = Math.max(1, Math.ceil(data.length / 8));
  return (
    <div className="md-trend">
      <div className="md-trend-legend">
        {TREND_SERIES.map((series) => (
          <span key={series.key}>
            <i style={{ background: series.color }} />
            {series.label}
            <strong>{fmt(data.reduce((sum, point) => sum + point[series.key], 0))}</strong>
          </span>
        ))}
      </div>
      <div className="md-trend-plot">
        <div className="md-trend-axis">
          <span>{fmt(max)}</span>
          <span>{fmt(Math.round(max / 2))}</span>
          <span>0</span>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="md-trend-svg">
          {[0, 50, 100].map((line) => (
            <line key={line} x1={0} x2={width} y1={line} y2={line} className="md-trend-grid" />
          ))}
          {TREND_SERIES.map((series) => {
            const points = data.map((point, index) => `${x(index)},${y(point[series.key])}`);
            return (
              <g key={series.key}>
                <polygon
                  points={`0,${height} ${points.join(' ')} ${width},${height}`}
                  fill={series.color}
                  opacity={0.08}
                />
                <polyline
                  points={points.join(' ')}
                  fill="none"
                  stroke={series.color}
                  strokeWidth={2.2}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        </svg>
        <div className="md-trend-labels">
          {data.map((point, index) => (
            <span key={point.key} title={point.label}>
              {index % labelStep === 0 || index === data.length - 1 ? point.label : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/*
 * This function is used to define the CardDef type.
*/
type CardDef = MasterCardTotals & {
  key: MasterEntityKey;
  label: string;
  activeLabel: string;
  inactiveLabel: string;
  tone: string;
  icon: ReactNode;
  path: string;
};

/*
 * This function is used to define the MastersDashboardPage type.
*/
export default function MastersDashboardPage() {
  const navigate = useNavigate();
  const [preset, setPreset] = useState<RangePreset>('thisMonth');
  const [custom, setCustom] = useState(() => {
    const today = new Date();
    return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  });
  const [branchId, setBranchId] = useState('');
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [data, setData] = useState<MastersDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(() => resolveRange(preset, custom), [preset, custom]);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 100 })
      .then((result) => setBranches(result.data))
      .catch(() => setBranches([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(
        await fetchMastersDashboard({
          from: range.from,
          to: range.to,
          branchId: branchId ? Number(branchId) : undefined,
        })
      );
    } catch (err) {
      setData(null);
      setError(getApiMessage(err, 'Failed to load masters dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, branchId]);

  useEffect(() => {
    void load();
  }, [load]);

  const cards: CardDef[] = useMemo(() => {
    if (!data) return [];
    const defs: Array<[MasterEntityKey, string, string, string, ReactNode, string]> = [
      ['members', 'Members', 'Inactive', 'is-blue', <Users size={17} />, '/masters/member-management'],
      ['chitGroups', 'Chit Groups', 'Other', 'is-indigo', <Layers size={17} />, '/masters/chit-group-management'],
      ['enrollments', 'Enrollments', 'Withdrawn', 'is-teal', <UserPlus size={17} />, '/masters/members/enrolment-entry-list'],
      ['selfChits', 'Self Chits', 'Inactive', 'is-purple', <BookUser size={17} />, '/masters/members/self-chit-entry-list'],
      ['guarantors', 'Guarantors', 'Inactive', 'is-amber', <ShieldCheck size={17} />, '/masters/guarantor-management'],
      ['accounts', 'Accounts', 'Inactive', 'is-rose', <WalletCards size={17} />, '/masters/accounts'],
      ['staff', 'Staff', 'Inactive', 'is-sky', <Briefcase size={17} />, '/masters/staffpage'],
      ['banks', 'Banks', 'Inactive', 'is-slate', <Landmark size={17} />, '/masters/banks'],
    ];
    return defs.map(([key, label, inactiveLabel, tone, icon, path]) => ({
      key,
      label,
      activeLabel: key === 'chitGroups' ? 'Running' : 'Active',
      inactiveLabel,
      tone,
      icon,
      path,
      ...data.cards[key],
    }));
  }, [data]);

  const overview = useMemo(() => {
    if (!data) return [];
    const labels: Array<[keyof MastersDashboard['cards'], string]> = [
      ['members', 'Members'],
      ['chitGroups', 'Chit Groups'],
      ['enrollments', 'Enrollments'],
      ['selfChits', 'Self Chits'],
      ['guarantors', 'Guarantors'],
      ['accounts', 'Accounts'],
      ['staff', 'Staff'],
      ['banks', 'Banks'],
    ];
    return labels.map(([key, label]) => ({ key, label, ...data.cards[key] }));
  }, [data]);
  const overviewMax = Math.max(1, ...overview.map((row) => row.total));
  const branchMax = Math.max(
    1,
    ...(data?.branchSummary ?? []).map((row) => row.members + row.chitGroups + row.enrollments + row.staff)
  );
  const branchName = branches.find((item) => String(item.branchID) === branchId)?.branchName;

  return (
    <div className="dash-page md-page">
      <section className="dash-hero md-hero">
        <div className="dash-hero-copy">
          <h1>Masters Dashboard</h1>
          <p>
            {displayDate(range.from)} – {displayDate(range.to)} · {branchName ?? 'All branches'}
          </p>
        </div>
        <div className="md-filters">
          <label className="md-filter">
            <CalendarRange size={14} />
            <select
              aria-label="Date range"
              value={preset}
              onChange={(event) => setPreset(event.target.value as RangePreset)}
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {preset === 'custom' ? (
            <>
              <label className="md-filter">
                <span>From</span>
                <input
                  type="date"
                  value={custom.from}
                  max={custom.to}
                  onChange={(event) => setCustom((c) => ({ ...c, from: event.target.value }))}
                />
              </label>
              <label className="md-filter">
                <span>To</span>
                <input
                  type="date"
                  value={custom.to}
                  min={custom.from}
                  onChange={(event) => setCustom((c) => ({ ...c, to: event.target.value }))}
                />
              </label>
            </>
          ) : null}
          <label className="md-filter">
            <Landmark size={14} />
            <select
              aria-label="Branch"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              <option value="">All Branches</option>
              {branches.map((item) => (
                <option key={item.branchID} value={item.branchID}>
                  {item.branchName}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-sm" onClick={() => void load()} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </section>

      {loading && !data ? <LoadingSkeleton variant="cards" cardCount={9} /> : null}

      {!loading && error ? (
        <ErrorState
          title="Dashboard unavailable"
          description={error}
          action={
            <button type="button" className="btn btn-sm btn-primary mt-2" onClick={() => void load()}>
              Retry
            </button>
          }
        />
      ) : null}

      {data && !error ? (
        <div className={loading ? 'md-body is-loading' : 'md-body'}>
          <section className="md-cards" aria-label="Master totals">
            {cards.map((card) => {
              const activePct = card.total ? (card.active / card.total) * 100 : 0;
              return (
                <button
                  key={card.key}
                  type="button"
                  className={`md-card ${card.tone}`}
                  onClick={() => navigate(card.path)}
                  title={`Open ${card.label}`}
                >
                  <span className="md-card-top">
                    <span className="md-card-icon">{card.icon}</span>
                    {card.newInPeriod ? (
                      <span className="md-card-badge">+{fmt(card.newInPeriod)} new</span>
                    ) : null}
                  </span>
                  <span className="md-card-label">{card.label}</span>
                  <span className="md-card-value">{fmt(card.total)}</span>
                  <span className="md-card-bar" aria-hidden="true">
                    <span style={{ width: `${activePct}%` }} />
                  </span>
                  <span className="md-card-split">
                    <span className="is-active">
                      <i />
                      {fmt(card.active)} {card.activeLabel}
                    </span>
                    <span className="is-inactive">
                      <i />
                      {fmt(card.inactive)} {card.inactiveLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </section>

          <section className="dash-section-grid" aria-label="Registrations">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">New registrations</h2>
                  <p className="dash-card-sub">
                    Members, enrollments and guarantors added per {data.bucket}
                  </p>
                </div>
              </div>
              <TrendChart data={data.trend} />
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Member status</h2>
                  <p className="dash-card-sub">Active vs inactive members</p>
                </div>
              </div>
              <Donut
                caption="Members"
                emptyText="No members yet."
                items={[
                  { label: 'Active', value: data.cards.members.active, color: '#16a34a' },
                  { label: 'Inactive', value: data.cards.members.inactive, color: '#f43f5e' },
                ]}
              />
            </article>
          </section>

          <section className="dash-section-grid is-three" aria-label="Status breakdowns">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Chit groups by status</h2>
                  <p className="dash-card-sub">Portfolio mix</p>
                </div>
              </div>
              <Donut caption="Groups" emptyText="No chit groups yet." items={statusItems(data.groupsByStatus)} />
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Enrollment approvals</h2>
                  <p className="dash-card-sub">Approval status of enrollments</p>
                </div>
              </div>
              <Donut
                caption="Enrolled"
                emptyText="No enrollments yet."
                items={statusItems(data.enrollmentsByApproval)}
              />
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Guarantor verification</h2>
                  <p className="dash-card-sub">Verification status of guarantors</p>
                </div>
              </div>
              <Donut
                caption="Guarantors"
                emptyText="No guarantors yet."
                items={statusItems(data.guarantorsByVerification)}
              />
            </article>
          </section>

          <section className="dash-section-grid is-equal" aria-label="Overview and branches">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Masters overview</h2>
                  <p className="dash-card-sub">Active and inactive records per master</p>
                </div>
              </div>
              <div className="md-hbars">
                {overview.map((row) => (
                  <div key={row.key} className="md-hbar">
                    <span className="md-hbar-label">{row.label}</span>
                    <span className="md-hbar-track">
                      <span
                        className="md-hbar-fill is-active"
                        style={{ width: `${(row.active / overviewMax) * 100}%` }}
                        title={`Active ${fmt(row.active)}`}
                      />
                      <span
                        className="md-hbar-fill is-inactive"
                        style={{ width: `${(row.inactive / overviewMax) * 100}%` }}
                        title={`Inactive ${fmt(row.inactive)}`}
                      />
                    </span>
                    <span className="md-hbar-value">{fmt(row.total)}</span>
                  </div>
                ))}
              </div>
              <div className="dash-branch-legend">
                <span>
                  <i style={{ background: '#16a34a' }} /> Active
                </span>
                <span>
                  <i style={{ background: '#fda4af' }} /> Inactive
                </span>
              </div>
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Branch summary</h2>
                  <p className="dash-card-sub">Members, groups, enrollments and staff by branch</p>
                </div>
              </div>
              {data.branchSummary.length ? (
                <>
                  <div className="dash-branch-bars">
                    {data.branchSummary.slice(0, 10).map((row) => (
                      <div key={row.branchId} className="dash-branch-row">
                        <div className="dash-branch-meta">
                          <span className="dash-branch-name" title={row.branchName}>
                            {row.branchName}
                          </span>
                          <span className="dash-branch-stats">
                            {fmt(row.members)} mem · {fmt(row.chitGroups)} grp ·{' '}
                            {fmt(row.enrollments)} enr · {fmt(row.staff)} staff
                          </span>
                        </div>
                        <div className="dash-branch-track">
                          {(
                            [
                              ['members', '#2563eb'],
                              ['chitGroups', '#8b5cf6'],
                              ['enrollments', '#16a34a'],
                              ['staff', '#f59e0b'],
                            ] as const
                          ).map(([key, color]) => (
                            <div
                              key={key}
                              style={{ width: `${(row[key] / branchMax) * 100}%`, background: color }}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="dash-branch-legend">
                    <span><i style={{ background: '#2563eb' }} /> Members</span>
                    <span><i style={{ background: '#8b5cf6' }} /> Groups</span>
                    <span><i style={{ background: '#16a34a' }} /> Enrollments</span>
                    <span><i style={{ background: '#f59e0b' }} /> Staff</span>
                  </div>
                </>
              ) : (
                <EmptyState title="No branch data" description="Branch counts will appear here." />
              )}
            </article>
          </section>
        </div>
      ) : null}
    </div>
  );
}
