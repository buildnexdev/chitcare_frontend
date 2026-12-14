/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the dashboard page.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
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
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui';
import {
  fetchBusinessCollection,
  fetchDashboardSummary,
  type BusinessCollectionReport,
  type DashboardPeriod,
  type DashboardSummary,
} from '../../services/dashboardService';
import { getApiMessage } from '../../services/apiEnvelope';
import '../../styles/dashboard.css';

const PERIOD_OPTIONS: Array<{ id: DashboardPeriod; label: string }> = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'custom', label: 'Custom' },
];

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

/*
 * This function is used to define the formatNumber type.
*/
const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-IN').format(Number.isFinite(value) ? value : 0);

/*
 * This function is used to define the formatCurrency type.
*/
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

/*
 * This function is used to define the formatCompactCurrency type.
*/
const formatCompactCurrency = (value: number) => {
  if (!Number.isFinite(value) || value === 0) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
};

/*
 * This function is used to define the pctChange type.
*/
const pctChange = (current: number, previous: number) => {
  if (!previous && !current) return 0;
  if (!previous) return 100;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
};

/*
 * This function is used to define the DonutChart type.
*/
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

/*
 * This function is used to define the DashboardVariant type.
*/
export type DashboardVariant =
  | 'overall'
  | 'masters'
  | 'transactions'
  | 'utilities'
  | 'reports'
  | 'consolidation'
  | 'security'
  | 'hr';

/*
 * This function is used to define the DashboardPageProps type.
*/
type DashboardPageProps = {
  title?: string;
  description?: string;
  /** Controls which KPI cards and chart blocks are emphasized for each module hub. */
  variant?: DashboardVariant;
};

const VARIANT_COPY: Record<
  DashboardVariant,
  { title: string; description: string }
> = {
  overall: {
    title: 'Overall Dashboard',
    description:
      'Company-wide KPIs, collection charts, and branch summary across all modules.',
  },
  masters: {
    title: 'Masters Dashboard',
    description:
      'Master data totals for members, agents, groups, branches and approvals. Open screens from the left sidebar.',
  },
  transactions: {
    title: 'Transactions Dashboard',
    description:
      'Receipts, auctions, outstanding and month-to-month collection for day-to-day operations.',
  },
  utilities: {
    title: 'Utilities Dashboard',
    description: 'Branch coverage and operational setup health for utility tools.',
  },
  reports: {
    title: 'Reports Dashboard',
    description: 'Collection and group portfolio signals to drive reporting.',
  },
  consolidation: {
    title: 'Consolidation Dashboard',
    description: 'Branch and group consolidation snapshot across the company.',
  },
  security: {
    title: 'Security Dashboard',
    description: 'Access and control overview — manage roles and rights from the left menu.',
  },
  hr: {
    title: 'HR Dashboard',
    description: 'Workforce and branch coverage for HR administration.',
  },
};

/*
 * This function is used to define the KpiItem type.
*/
type KpiItem = {
  key: string;
  label: string;
  value: string;
  hint: string;
  tone: string;
  icon: ReactNode;
};

/*
 * This function is used to define the buildKpis type.
*/
const buildKpis = (data: DashboardSummary, variant: DashboardVariant): KpiItem[] => {
  const all = {
    members: {
      key: 'members',
      label: 'Active Members',
      value: formatNumber(data.totalMembers),
      hint: 'Live member master',
      tone: 'is-members',
      icon: <Users size={18} strokeWidth={2.2} />,
    },
    groups: {
      key: 'groups',
      label: 'Active Chit Groups',
      value: formatNumber(data.activeChitGroups),
      hint: `${formatNumber(data.totalChitGroups)} total groups`,
      tone: 'is-groups',
      icon: <LayoutDashboard size={18} strokeWidth={2.2} />,
    },
    branches: {
      key: 'branches',
      label: 'Branches',
      value: formatNumber(data.totalBranches),
      hint: 'Organization coverage',
      tone: 'is-branches',
      icon: <Building2 size={18} strokeWidth={2.2} />,
    },
    agents: {
      key: 'agents',
      label: 'Agents',
      value: formatNumber(data.totalAgents),
      hint: 'Field force strength',
      tone: 'is-agents',
      icon: <UserRound size={18} strokeWidth={2.2} />,
    },
    approvals: {
      key: 'approvals',
      label: 'Pending Approvals',
      value: formatNumber(data.pendingApprovals),
      hint: 'PSO + commencement + subscribers',
      tone: 'is-approvals',
      icon: <ShieldAlert size={18} strokeWidth={2.2} />,
    },
    auctions: {
      key: 'auctions',
      label: 'Today Auctions',
      value: formatNumber(data.todayAuctions),
      hint: 'Auction runs not posted yet',
      tone: 'is-auctions',
      icon: <Gavel size={18} strokeWidth={2.2} />,
    },
    today: {
      key: 'today',
      label: 'Today Collection',
      value: formatCurrency(data.todayCollection),
      hint: 'Receipts dated today',
      tone: 'is-today',
      icon: <Wallet size={18} strokeWidth={2.2} />,
    },
    collection: {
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
    month: {
      key: 'month',
      label: 'This Month Collection',
      value: formatCurrency(data.thisMonthCollection ?? 0),
      hint: `Last month ${formatCurrency(data.lastMonthCollection ?? 0)}`,
      tone: 'is-collection',
      icon: <IndianRupee size={18} strokeWidth={2.2} />,
    },
    outstanding: {
      key: 'outstanding',
      label: 'Outstanding',
      value: formatCurrency(data.totalOutstanding),
      hint: 'Pending dues exposure',
      tone: 'is-approvals',
      icon: <Wallet size={18} strokeWidth={2.2} />,
    },
  };

  switch (variant) {
    case 'masters':
      return [
        all.members,
        all.groups,
        all.branches,
        all.agents,
        all.approvals,
        { ...all.auctions, hint: 'Linked auction schedule' },
      ];
    case 'transactions':
      return [all.today, all.month, all.outstanding, all.auctions, all.collection, all.groups];
    case 'reports':
    case 'consolidation':
      return [all.collection, all.month, all.outstanding, all.groups, all.members, all.branches];
    case 'utilities':
      return [all.branches, all.groups, all.members, all.agents];
    case 'security':
      return [all.members, all.agents, all.branches, all.approvals];
    case 'hr':
      return [all.branches, all.members, all.agents, all.approvals];
    case 'overall':
    default:
      return [
        all.members,
        all.groups,
        all.branches,
        all.agents,
        all.approvals,
        all.auctions,
        all.today,
        all.collection,
      ];
  }
};

/*
 * This function is used to define the DashboardPage type.
*/
export default function DashboardPage({
  title,
  description,
  variant = 'overall',
}: DashboardPageProps) {
  const copy = VARIANT_COPY[variant] ?? VARIANT_COPY.overall;
  const resolvedTitle = title ?? copy.title;
  const resolvedDescription = description ?? copy.description;
  const showMoneyCharts =
    variant === 'overall' ||
    variant === 'transactions' ||
    variant === 'reports' ||
    variant === 'consolidation';
  const showMasterCharts =
    variant === 'overall' ||
    variant === 'masters' ||
    variant === 'reports' ||
    variant === 'consolidation' ||
    variant === 'utilities' ||
    variant === 'hr';
  const showBusinessCollection =
    variant === 'overall' ||
    variant === 'transactions' ||
    variant === 'reports' ||
    variant === 'consolidation' ||
    variant === 'masters';

  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>('month');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [bcLoading, setBcLoading] = useState(false);
  const [bcError, setBcError] = useState<string | null>(null);
  const [businessCollection, setBusinessCollection] = useState<BusinessCollectionReport | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await fetchDashboardSummary();
      setData(summary);
    } catch (err) {
      setData(null);
      const network =
        (err as { code?: string; message?: string })?.code === 'ERR_NETWORK' ||
        String((err as { message?: string })?.message ?? '').includes('Network Error');
      setError(
        network
          ? 'Cannot reach API. Start MySQL (MAMP) and the backend, then refresh.'
          : getApiMessage(err, 'Failed to load dashboard.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBusinessCollection = useCallback(async () => {
    if (!showBusinessCollection) return;
    setBcLoading(true);
    setBcError(null);
    try {
      const report = await fetchBusinessCollection({
        period,
        from: period === 'custom' ? customFrom : undefined,
        to: period === 'custom' ? customTo : undefined,
      });
      setBusinessCollection(report);
    } catch (err) {
      setBusinessCollection(null);
      setBcError(getApiMessage(err, 'Failed to load business & collection.'));
    } finally {
      setBcLoading(false);
    }
  }, [showBusinessCollection, period, customFrom, customTo]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadBusinessCollection();
  }, [loadBusinessCollection]);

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

  const kpis = useMemo(() => (data ? buildKpis(data, variant) : []), [data, variant]);

  const bcSeriesMax = useMemo(() => {
    if (!businessCollection?.series.length) return 1;
    return Math.max(
      1,
      ...businessCollection.series.map((item) => Math.max(item.collection, item.business))
    );
  }, [businessCollection]);

  return (
    <div className="dash-page">
      <section className="dash-hero">
        <div className="dash-hero-copy">
          <h1>{resolvedTitle}</h1>
          <p>{resolvedDescription}</p>
        </div>
        <div className="dash-hero-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              void load();
              void loadBusinessCollection();
            }}
          >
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

          {showMoneyCharts || showMasterCharts ? (
            <section className="dash-section-grid is-three" aria-label="Summary details">
              {showMoneyCharts ? (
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
                      <div className="dash-metric-value">
                        {formatCurrency(data.todayCollection)}
                      </div>
                      <div className="dash-metric-hint">Posted receipts today</div>
                    </div>
                    <div className="dash-metric is-rose">
                      <div className="dash-metric-label">Outstanding</div>
                      <div className="dash-metric-value">
                        {formatCurrency(data.totalOutstanding)}
                      </div>
                      <div className="dash-metric-hint">Pending dues exposure</div>
                    </div>
                  </div>
                </article>
              ) : null}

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

              {showMasterCharts ? (
                <article className="dash-card">
                  <div className="dash-card-head">
                    <div>
                      <h2 className="dash-card-title">Groups by status</h2>
                      <p className="dash-card-sub">Portfolio mix at a glance</p>
                    </div>
                  </div>
                  <DonutChart items={statusItems} />
                </article>
              ) : null}
            </section>
          ) : null}

          {showMoneyCharts || showMasterCharts ? (
            <section className="dash-section-grid" aria-label="Charts and branch summary">
              {showMoneyCharts ? (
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
                            <div className="dash-bar-amount">
                              {formatCompactCurrency(item.amount)}
                            </div>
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
              ) : null}

              {showMasterCharts ? (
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
              ) : null}
            </section>
          ) : null}

        </>
      ) : null}

      {showBusinessCollection ? (
        <section className="dash-card dash-bc-card" aria-label="Business and collection">
          <div className="dash-card-head dash-bc-head">
            <div>
              <h2 className="dash-card-title">Business &amp; Collection</h2>
              <p className="dash-card-sub">
                View totals by day, week, month, year, or a custom date range
              </p>
            </div>
            <div className="dash-period-group" role="group" aria-label="Period filter">
              {PERIOD_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`dash-period-btn${period === option.id ? ' is-active' : ''}`}
                  onClick={() => setPeriod(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {period === 'custom' ? (
            <div className="dash-custom-range">
              <label>
                From
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={customFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </label>
              <label>
                To
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={customTo}
                  min={customFrom}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => void loadBusinessCollection()}
              >
                Apply
              </button>
            </div>
          ) : null}

          {bcLoading ? <LoadingSkeleton variant="cards" cardCount={4} /> : null}

          {!bcLoading && bcError ? (
            <ErrorState
              title="Business & collection unavailable"
              description={bcError}
              action={
                <button
                  type="button"
                  className="btn btn-sm btn-primary mt-2"
                  onClick={() => void loadBusinessCollection()}
                >
                  Retry
                </button>
              }
            />
          ) : null}

          {!bcLoading && !bcError && businessCollection ? (
            <>
              <div className="dash-bc-kpis">
                <article className="dash-bc-kpi is-collection">
                  <span>Collection</span>
                  <strong>{formatCurrency(businessCollection.collectionTotal)}</strong>
                  <small>
                    {businessCollection.from} → {businessCollection.to}
                  </small>
                </article>
                <article className="dash-bc-kpi is-business">
                  <span>Business</span>
                  <strong>{formatCurrency(businessCollection.businessTotal)}</strong>
                  <small>{formatNumber(businessCollection.receiptCount)} receipts</small>
                </article>
                <article className="dash-bc-kpi is-ticket">
                  <span>Avg ticket</span>
                  <strong>{formatCurrency(businessCollection.averageTicket)}</strong>
                  <small>Per receipt</small>
                </article>
                <article className="dash-bc-kpi is-growth">
                  <span>New business</span>
                  <strong>
                    {formatNumber(businessCollection.newMembers)} /{' '}
                    {formatNumber(businessCollection.newGroups)}
                  </strong>
                  <small>Members / groups</small>
                </article>
              </div>

              {businessCollection.series.length ? (
                <div className="dash-bc-chart">
                  <div className="dash-bc-legend">
                    <span>
                      <i className="is-collection" /> Collection
                    </span>
                    <span>
                      <i className="is-business" /> Business
                    </span>
                  </div>
                  <div className="dash-bars dash-bc-bars">
                    {businessCollection.series.map((item) => {
                      const collectionHeight = Math.max(
                        4,
                        Math.round((item.collection / bcSeriesMax) * 150)
                      );
                      const businessHeight = Math.max(
                        4,
                        Math.round((item.business / bcSeriesMax) * 150)
                      );
                      return (
                        <div key={item.key || item.label} className="dash-bar-col dash-bc-col">
                          <div className="dash-bar-amount">
                            {formatCompactCurrency(item.collection)}
                          </div>
                          <div className="dash-bar-stack dash-bc-stack">
                            <div
                              className="dash-bar is-collection"
                              style={{ height: collectionHeight }}
                              title={`Collection ${formatCurrency(item.collection)}`}
                            />
                            <div
                              className="dash-bar is-business"
                              style={{ height: businessHeight }}
                              title={`Business ${formatCurrency(item.business)} · ${item.receipts} receipts`}
                            />
                          </div>
                          <div className="dash-bar-label" title={item.label}>
                            {item.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No business or collection in this period"
                  description="Try another period or custom date range."
                />
              )}
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
