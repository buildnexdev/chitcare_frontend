import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Gavel,
  IndianRupee,
  LayoutDashboard,
  RefreshCw,
  ShieldAlert,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/ui';
import {
  fetchDashboardSummary,
  type DashboardSummary,
} from '../../services/dashboardService';
import { getApiMessage } from '../../services/apiEnvelope';
import '../../styles/dashboard.css';

const STATUS_COLORS = [
  '#2563eb',
  '#8b5cf6',
  '#14b8a6',
  '#f59e0b',
  '#f43f5e',
  '#0ea5e9',
  '#84cc16',
  '#64748b',
];

const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-IN').format(Number.isFinite(value) ? value : 0);

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const formatCompactCurrency = (value: number) => {
  if (!Number.isFinite(value) || value === 0) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
};

const formatWhen = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const pctChange = (current: number, previous: number) => {
  if (!previous && !current) return 0;
  if (!previous) return 100;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
};

function DonutChart({
  items,
}: {
  items: Array<{ label: string; value: number; color: string }>;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);

  if (!items.length || total <= 0) {
    return (
      <EmptyState
        title="No chart data"
        description="Group status counts will appear when records are available."
      />
    );
  }

  let cursor = 0;
  const stops = items
    .map((item) => {
      const start = cursor;
      const share = (item.value / total) * 100;
      cursor += share;
      return `${item.color} ${start}% ${cursor}%`;
    })
    .join(', ');

  return (
    <div className="dash-donut-wrap">
      <div className="dash-donut" style={{ background: `conic-gradient(${stops})` }}>
        <div className="dash-donut-hole">
          <div>
            <div className="dash-donut-total">{formatNumber(total)}</div>
            <div className="dash-donut-caption">Groups</div>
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
            <span className="dash-legend-value">{formatNumber(item.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await fetchDashboardSummary();
      setData(summary);
    } catch (err) {
      setData(null);
      setError(getApiMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const monthDelta = useMemo(() => {
    if (!data) return 0;
    return pctChange(data.thisMonthCollection ?? 0, data.lastMonthCollection ?? 0);
  }, [data]);

  const statusItems = useMemo(() => {
    if (!data) return [];
    return data.groupsByStatus.map((item, index) => ({
      label: item.status,
      value: item.count,
      color: STATUS_COLORS[index % STATUS_COLORS.length],
    }));
  }, [data]);

  const branchMax = useMemo(() => {
    if (!data?.branchSummary.length) return 1;
    return Math.max(
      1,
      ...data.branchSummary.map((item) => item.memberCount + item.groupCount)
    );
  }, [data]);

  const trendMax = useMemo(() => {
    if (!data?.monthlyTrend?.length) return 1;
    return Math.max(1, ...data.monthlyTrend.map((item) => item.amount));
  }, [data]);

  const comparisonRows = useMemo(() => {
    if (!data) return [];
    const inactiveGroups = Math.max(0, data.totalChitGroups - data.activeChitGroups);
    const rows = [
      {
        label: 'Active vs other groups',
        leftLabel: 'Active',
        leftValue: data.activeChitGroups,
        rightLabel: 'Other',
        rightValue: inactiveGroups,
        tone: 'a' as const,
      },
      {
        label: 'This month vs last month',
        leftLabel: 'This month',
        leftValue: data.thisMonthCollection ?? 0,
        rightLabel: 'Last month',
        rightValue: data.lastMonthCollection ?? 0,
        tone: 'c' as const,
        currency: true,
      },
      {
        label: 'Collection vs outstanding',
        leftLabel: 'Collected',
        leftValue: data.totalCollection,
        rightLabel: 'Outstanding',
        rightValue: data.totalOutstanding,
        tone: 'b' as const,
        currency: true,
      },
      {
        label: 'Members vs agents',
        leftLabel: 'Members',
        leftValue: data.totalMembers,
        rightLabel: 'Agents',
        rightValue: data.totalAgents,
        tone: 'e' as const,
      },
    ];
    return rows;
  }, [data]);

  const kpis = useMemo(() => {
    if (!data) return [];
    return [
      {
        key: 'members',
        label: 'Active Members',
        value: formatNumber(data.totalMembers),
        hint: 'Live member master',
        tone: 'is-members',
        icon: <Users size={18} strokeWidth={2.2} />,
      },
      {
        key: 'groups',
        label: 'Active Chit Groups',
        value: formatNumber(data.activeChitGroups),
        hint: `${formatNumber(data.totalChitGroups)} total groups`,
        tone: 'is-groups',
        icon: <LayoutDashboard size={18} strokeWidth={2.2} />,
      },
      {
        key: 'branches',
        label: 'Branches',
        value: formatNumber(data.totalBranches),
        hint: 'Organization coverage',
        tone: 'is-branches',
        icon: <Building2 size={18} strokeWidth={2.2} />,
      },
      {
        key: 'agents',
        label: 'Agents',
        value: formatNumber(data.totalAgents),
        hint: 'Field force strength',
        tone: 'is-agents',
        icon: <UserRound size={18} strokeWidth={2.2} />,
      },
      {
        key: 'approvals',
        label: 'Pending Approvals',
        value: formatNumber(data.pendingApprovals),
        hint: 'PSO + commencement + subscribers',
        tone: 'is-approvals',
        icon: <ShieldAlert size={18} strokeWidth={2.2} />,
      },
      {
        key: 'auctions',
        label: 'Today Auctions',
        value: formatNumber(data.todayAuctions),
        hint: 'Auction runs not posted yet',
        tone: 'is-auctions',
        icon: <Gavel size={18} strokeWidth={2.2} />,
      },
      {
        key: 'today',
        label: 'Today Collection',
        value: formatCurrency(data.todayCollection),
        hint: 'Receipts dated today',
        tone: 'is-today',
        icon: <Wallet size={18} strokeWidth={2.2} />,
      },
      {
        key: 'collection',
        label: 'Total Collection',
        value: formatCurrency(data.totalCollection),
        hint:
          data.totalOutstanding > 0
            ? `Outstanding ${formatCurrency(data.totalOutstanding)}`
            : 'All active receipts',
        tone: 'is-collection',
        icon: <IndianRupee size={18} strokeWidth={2.2} />,
      },
    ];
  }, [data]);

  return (
    <div className="dash-page">
      <section className="dash-hero">
        <div className="dash-hero-copy">
          <h1>Chit Solution Overview</h1>
          <p>
            Colorful KPIs, collection comparisons, group charts, and branch summary — all on one
            live operations page.
          </p>
        </div>
        <div className="dash-hero-actions">
          <button type="button" className="btn btn-sm" onClick={() => void load()}>
            <RefreshCw size={14} className="me-1" />
            Refresh
          </button>
        </div>
      </section>

      {loading ? <LoadingSkeleton variant="cards" cardCount={8} /> : null}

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

      {!loading && !error && data ? (
        <>
          <section className="dash-kpi-grid" aria-label="Key performance indicators">
            {kpis.map((kpi) => (
              <article key={kpi.key} className={`dash-kpi ${kpi.tone}`}>
                <div className="dash-kpi-top">
                  <span className="dash-kpi-label">{kpi.label}</span>
                  <span className="dash-kpi-icon">{kpi.icon}</span>
                </div>
                <div className="dash-kpi-value">{kpi.value}</div>
                <div className="dash-kpi-hint">{kpi.hint}</div>
              </article>
            ))}
          </section>

          <section className="dash-section-grid is-three" aria-label="Summary details">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Collection snapshot</h2>
                  <p className="dash-card-sub">Month-to-month money movement</p>
                </div>
                <span
                  className={`dash-chip ${
                    monthDelta > 0 ? 'is-up' : monthDelta < 0 ? 'is-down' : 'is-flat'
                  }`}
                >
                  <CalendarClock size={12} />
                  {monthDelta > 0 ? '+' : ''}
                  {monthDelta}% MoM
                </span>
              </div>
              <div className="dash-dual">
                <div className="dash-metric is-green">
                  <div className="dash-metric-label">This month</div>
                  <div className="dash-metric-value">
                    {formatCurrency(data.thisMonthCollection ?? 0)}
                  </div>
                  <div className="dash-metric-hint">Current calendar month</div>
                </div>
                <div className="dash-metric is-amber">
                  <div className="dash-metric-label">Last month</div>
                  <div className="dash-metric-value">
                    {formatCurrency(data.lastMonthCollection ?? 0)}
                  </div>
                  <div className="dash-metric-hint">Previous calendar month</div>
                </div>
                <div className="dash-metric">
                  <div className="dash-metric-label">Today</div>
                  <div className="dash-metric-value">{formatCurrency(data.todayCollection)}</div>
                  <div className="dash-metric-hint">Posted receipts today</div>
                </div>
                <div className="dash-metric is-rose">
                  <div className="dash-metric-label">Outstanding</div>
                  <div className="dash-metric-value">{formatCurrency(data.totalOutstanding)}</div>
                  <div className="dash-metric-hint">Pending dues exposure</div>
                </div>
              </div>
            </article>

            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Comparison view</h2>
                  <p className="dash-card-sub">Side-by-side operational ratios</p>
                </div>
              </div>
              <div className="dash-compare-list">
                {comparisonRows.map((row) => {
                  const max = Math.max(1, row.leftValue, row.rightValue);
                  const leftPct = Math.max(2, Math.round((row.leftValue / max) * 100));
                  const rightPct = Math.max(2, Math.round((row.rightValue / max) * 100));
                  const fmt = row.currency ? formatCompactCurrency : formatNumber;
                  return (
                    <div key={row.label} className="dash-compare-row">
                      <div className="dash-compare-meta">
                        <span className="dash-compare-label">{row.label}</span>
                        <span className="dash-compare-value">
                          {fmt(row.leftValue)} / {fmt(row.rightValue)}
                        </span>
                      </div>
                      <div className="dash-compare-track" title={row.leftLabel}>
                        <div
                          className={`dash-compare-fill is-${row.tone}`}
                          style={{ width: `${leftPct}%` }}
                        />
                      </div>
                      <div className="dash-compare-track" title={row.rightLabel}>
                        <div
                          className={`dash-compare-fill is-${row.tone}`}
                          style={{ width: `${rightPct}%`, opacity: 0.55 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Groups by status</h2>
                  <p className="dash-card-sub">Portfolio mix at a glance</p>
                </div>
              </div>
              <DonutChart items={statusItems} />
            </article>
          </section>

          <section className="dash-section-grid" aria-label="Charts and branch summary">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Collection trend</h2>
                  <p className="dash-card-sub">Last 6 months receipt totals</p>
                </div>
              </div>
              {data.monthlyTrend?.length ? (
                <div className="dash-bars">
                  {data.monthlyTrend.map((item) => {
                    const height = Math.max(4, Math.round((item.amount / trendMax) * 150));
                    return (
                      <div key={item.month || item.label} className="dash-bar-col">
                        <div className="dash-bar-amount">{formatCompactCurrency(item.amount)}</div>
                        <div className="dash-bar-stack">
                          <div className="dash-bar" style={{ height }} />
                        </div>
                        <div className="dash-bar-label" title={item.label}>
                          {item.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="dash-empty">No monthly collection trend yet.</div>
              )}
            </article>

            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Branch summary</h2>
                  <p className="dash-card-sub">Members and groups by branch</p>
                </div>
              </div>
              {data.branchSummary.length ? (
                <>
                  <div className="dash-branch-bars">
                    {data.branchSummary.slice(0, 8).map((branch) => {
                      const total = branch.memberCount + branch.groupCount;
                      const memberPct =
                        total > 0
                          ? Math.max(2, Math.round((branch.memberCount / branchMax) * 100))
                          : 0;
                      const groupPct =
                        total > 0
                          ? Math.max(2, Math.round((branch.groupCount / branchMax) * 100))
                          : 0;
                      return (
                        <div key={branch.branchId} className="dash-branch-row">
                          <div className="dash-branch-meta">
                            <span className="dash-branch-name" title={branch.branchName}>
                              {branch.branchName}
                            </span>
                            <span className="dash-branch-stats">
                              {formatNumber(branch.memberCount)} mem ·{' '}
                              {formatNumber(branch.groupCount)} grp
                            </span>
                          </div>
                          <div className="dash-branch-track">
                            <div
                              className="dash-branch-members"
                              style={{ width: `${memberPct}%` }}
                            />
                            <div
                              className="dash-branch-groups"
                              style={{ width: `${groupPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="dash-branch-legend">
                    <span>
                      <i style={{ background: '#0284c7' }} /> Members
                    </span>
                    <span>
                      <i style={{ background: '#7c3aed' }} /> Groups
                    </span>
                  </div>
                </>
              ) : (
                <EmptyState
                  title="No branch data"
                  description="Branch member and group counts will appear here."
                />
              )}
            </article>
          </section>

          <section className="dash-card" aria-label="Recent activity">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Recent activity</h2>
                <p className="dash-card-sub">Latest logins and group updates</p>
              </div>
            </div>
            {data.recentActivities.length === 0 ? (
              <EmptyState
                title="No recent activity"
                description="Login history and group updates will show here."
              />
            ) : (
              <ul className="dash-activity">
                {data.recentActivities.map((item) => {
                  const iconTone =
                    item.type === 'login'
                      ? 'is-login'
                      : item.type === 'group' || item.type === 'group-status'
                        ? 'is-group'
                        : 'is-other';
                  return (
                    <li key={item.id} className="dash-activity-item">
                      <span className={`dash-activity-icon ${iconTone}`} aria-hidden="true">
                        {item.type === 'login' ? (
                          <UserRound size={16} />
                        ) : (
                          <LayoutDashboard size={16} />
                        )}
                      </span>
                      <div>
                        <p className="dash-activity-title">{item.title}</p>
                        <p className="dash-activity-meta">
                          <StatusBadge tone="neutral">{item.type}</StatusBadge>
                          <span className="ms-2">{formatWhen(item.occurredAt)}</span>
                          {item.detail ? <span className="ms-2">· {item.detail}</span> : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
