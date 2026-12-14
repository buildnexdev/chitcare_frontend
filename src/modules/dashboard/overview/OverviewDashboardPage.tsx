/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the overview dashboard page.
 */
import {
  Building2,
  CalendarDays,
  Layers,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ErrorState, LoadingSkeleton } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { fetchDashboardOverview, type DashboardOverview } from '../../../services/dashboardService';
import { useAppSelector } from '../../../stores/hooks';
import '../../../styles/dashboard-overview.css';
import { AreaChart, BarChart, DonutChart, HBars, PALETTE, compact, rupees } from './charts';

/* ---------------- date presets ---------------- */
type PresetId = 'today' | 'yesterday' | 'thisWeek' | 'thisMonth' | 'prevWeek' | 'prevMonth' | 'custom';

const PRESETS: Array<{ id: PresetId; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'prevWeek', label: 'Previous Week' },
  { id: 'prevMonth', label: 'Previous Month' },
  { id: 'custom', label: 'Custom Date' },
];

/*
 * This function is used to define the iso type.
*/
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/*
 * This function is used to define the addDays type.
*/
const addDays = (d: Date, n: number) => {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
};

/*
 * This function is used to define the rangeFor type.
*/
const rangeFor = (preset: Exclude<PresetId, 'custom'>): { from: string; to: string } => {
  const now = new Date();
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  switch (preset) {
    case 'today':
      return { from: iso(now), to: iso(now) };
    case 'yesterday':
      return { from: iso(addDays(now, -1)), to: iso(addDays(now, -1)) };
    case 'thisWeek':
      return { from: iso(monday), to: iso(now) };
    case 'prevWeek':
      return { from: iso(addDays(monday, -7)), to: iso(addDays(monday, -1)) };
    case 'prevMonth':
      return {
        from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        to: iso(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    default:
      return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) };
  }
};

/*
 * This function is used to define the pretty type.
*/
const pretty = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

/*
 * This function is used to define the greeting type.
*/
const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

/* ---------------- small building blocks ---------------- */
function StatCard({
  tone,
  icon: Icon,
  label,
  value,
  active,
  activeLabel,
  newInRange,
  newLabel,
}: {
  tone: string;
  icon: LucideIcon;
  label: string;
  value: number;
  active: number;
  activeLabel: string;
  newInRange?: number;
  newLabel?: string;
}) {
  const pct = value > 0 ? Math.min(100, Math.round((active / value) * 100)) : 0;
  return (
    <div className={`ov-stat ov-stat--${tone}`}>
      <div className="ov-stat-top">
        <span className="ov-stat-label">{label}</span>
        <span className="ov-stat-icon">
          <Icon size={18} />
        </span>
      </div>
      <strong className="ov-stat-value">{new Intl.NumberFormat('en-IN').format(value)}</strong>
      <div className="ov-stat-meter" title={`${pct}% ${activeLabel}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="ov-stat-foot">
        <span>
          <b>{active}</b> {activeLabel}
        </span>
        {newInRange !== undefined ? (
          <span className="ov-stat-new">
            +{newInRange} {newLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/*
 * This function is used to define the Panel type.
*/
function Panel({
  title,
  subtitle,
  className = '',
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  className?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`ov-panel ${className}`.trim()}>
      <header className="ov-panel-head">
        <div>
          <h3>{title}</h3>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions}
      </header>
      <div className="ov-panel-body">{children}</div>
    </section>
  );
}

/*
 * This function is used to define the Mini type.
*/
function Mini({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className={`ov-mini ${tone ? `ov-mini--${tone}` : ''}`}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

/* ---------------- page ---------------- */
export default function OverviewDashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  const displayName = (user?.fullName || user?.userName || 'User').trim();

  const [preset, setPreset] = useState<PresetId>('thisMonth');
  const [custom, setCustom] = useState(() => rangeFor('thisMonth'));
  const [applied, setApplied] = useState(() => rangeFor('thisMonth'));
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (range: { from: string; to: string }) => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchDashboardOverview(range.from, range.to));
    } catch (err) {
      setError(getApiMessage(err, 'Could not load the dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(applied);
  }, [applied, load]);

  const choose = (id: PresetId) => {
    setPreset(id);
    if (id !== 'custom') setApplied(rangeFor(id));
  };

  const applyCustom = () => {
    if (!custom.from || !custom.to) return;
    setApplied(custom.from <= custom.to ? custom : { from: custom.to, to: custom.from });
  };

  const presetLabel = PRESETS.find((item) => item.id === preset)?.label ?? '';
  const rangeText = applied.from === applied.to ? pretty(applied.from) : `${pretty(applied.from)} – ${pretty(applied.to)}`;

  const change = useMemo(() => {
    if (!data) return null;
    const { total, previousTotal } = data.collection;
    if (previousTotal <= 0) return total > 0 ? { up: true, text: 'New' } : null;
    const pct = ((total - previousTotal) / previousTotal) * 100;
    return { up: pct >= 0, text: `${Math.abs(pct).toFixed(1)}%` };
  }, [data]);

  return (
    <div className="ov-page">
      {/* Row 1 : greeting + date filter */}
      <section className="ov-hero">
        <div className="ov-hero-text">
          <h1>
            {greeting()}, <span>{displayName}</span> 👋
          </h1>
          <p>
            <CalendarDays size={14} />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
            <em>Showing {presetLabel}: {rangeText}</em>
          </p>
        </div>
        <div className="ov-filter">
          <div className="ov-chips" role="tablist" aria-label="Date range">
            {PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={preset === item.id}
                className={preset === item.id ? 'is-active' : ''}
                onClick={() => choose(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {preset === 'custom' ? (
            <div className="ov-custom">
              <label>
                From
                <input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
              </label>
              <label>
                To
                <input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
              </label>
              <button type="button" className="ov-apply" onClick={applyCustom}>Apply</button>
            </div>
          ) : null}
          <button type="button" className="ov-refresh" onClick={() => void load(applied)} disabled={loading} title="Refresh">
            <RefreshCw size={14} className={loading ? 'ov-spin' : ''} />
          </button>
        </div>
      </section>

      {error ? (
        <ErrorState
          title="Dashboard unavailable"
          description={error}
          action={<button type="button" className="btn btn-primary btn-sm" onClick={() => void load(applied)}>Retry</button>}
        />
      ) : null}

      {loading && !data ? <LoadingSkeleton variant="cards" cardCount={4} /> : null}

      {data ? (
        <div className={loading ? 'ov-body is-loading' : 'ov-body'}>
          {/* Row 2 : totals */}
          <section className="ov-stats">
            <StatCard
              tone="blue"
              icon={Users}
              label="Total Members"
              value={data.totals.members.total}
              active={data.totals.members.active}
              activeLabel="active"
              newInRange={data.totals.members.newInRange}
              newLabel="this period"
            />
            <StatCard
              tone="purple"
              icon={Layers}
              label="Total Chits"
              value={data.totals.chits.total}
              active={data.totals.chits.active}
              activeLabel="running"
              newInRange={data.totals.chits.newInRange}
              newLabel="this period"
            />
            <StatCard
              tone="green"
              icon={Building2}
              label="Total Branches"
              value={data.totals.branches.total}
              active={data.totals.branches.active}
              activeLabel="active"
            />
            <StatCard
              tone="orange"
              icon={UserCheck}
              label="Total Agents"
              value={data.totals.agents.total}
              active={data.totals.agents.active}
              activeLabel="active"
              newInRange={data.totals.agents.newInRange}
              newLabel="this period"
            />
          </section>

          {/* Row 3 : collection & business */}
          <h2 className="ov-section">Collection &amp; Business</h2>
          <section className="ov-grid ov-grid--3">
            <Panel
              className="ov-span-2"
              title="Collection trend"
              subtitle={`Receipts collected per ${data.range.bucket}`}
              actions={
                change ? (
                  <span className={`ov-delta ${change.up ? 'is-up' : 'is-down'}`}>
                    {change.up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    {change.text} vs previous period
                  </span>
                ) : null
              }
            >
              <div className="ov-minis">
                <Mini label="Total collection" value={rupees(data.collection.total)} tone="green" />
                <Mini label="Receipts" value={String(data.collection.receipts)} />
                <Mini
                  label="Average receipt"
                  value={rupees(data.collection.receipts ? data.collection.total / data.collection.receipts : 0)}
                />
                <Mini label="Previous period" value={rupees(data.collection.previousTotal)} />
              </div>
              <AreaChart
                data={data.collection.trend.map((item) => ({ label: item.label, value: item.amount }))}
                color="#16a34a"
                format={(v) => (v >= 1000 ? `₹${compact(v)}` : `₹${Math.round(v)}`)}
              />
            </Panel>
            <Panel title="Collection by payment mode" subtitle="Share of collected amount">
              <DonutChart data={data.collection.byMode} centerLabel="Collected" centerValue={`₹${compact(data.collection.total)}`} format={(v) => rupees(v)} />
            </Panel>
          </section>

          <section className="ov-grid ov-grid--3">
            <Panel
              className="ov-span-2"
              title="Business activity"
              subtitle="New members, enrolments and auctions"
            >
              <div className="ov-minis">
                <Mini label="New members" value={String(data.totals.members.newInRange)} tone="blue" />
                <Mini label="Enrolments" value={String(data.business.enrollments)} tone="purple" />
                <Mini label="Subscription value" value={rupees(data.business.enrollmentValue)} />
                <Mini label="Auctions" value={`${data.business.auctions} · ${rupees(data.business.auctionValue)}`} tone="orange" />
              </div>
              <BarChart
                data={data.business.series}
                series={[
                  { key: 'members', label: 'New members', color: '#2563eb' },
                  { key: 'enrollments', label: 'Enrolments', color: '#9333ea' },
                  { key: 'auctions', label: 'Auctions', color: '#f59e0b' },
                ]}
                format={(v) => String(Math.round(v))}
                minMax={4}
              />
            </Panel>
            <Panel title="Collection by receipt type" subtitle="Where the money came from">
              <HBars data={data.collection.byType} format={rupees} color="#06b6d4" />
            </Panel>
          </section>

          {/* Row 4 : members & agents */}
          <h2 className="ov-section">Members &amp; Agents</h2>
          <section className="ov-grid ov-grid--4">
            <Panel title="Members by status" subtitle="All registered members">
              <DonutChart data={data.members.byStatus} centerLabel="Members" />
            </Panel>
            <Panel title="Members by gender" subtitle="All registered members">
              <DonutChart data={data.members.byGender} centerLabel="Members" />
            </Panel>
            <Panel title="Top agents by collection" subtitle="Selected period">
              <HBars
                data={data.agents.topCollection.map((a) => ({ label: a.label, value: a.value, note: `${a.receipts} receipts` }))}
                format={rupees}
                color="#f59e0b"
              />
            </Panel>
            <Panel title="Members per agent" subtitle="Current portfolio">
              <HBars data={data.agents.memberLoad} color="#9333ea" />
            </Panel>
          </section>

          {/* Row 5 : branches & staff */}
          <h2 className="ov-section">Branches &amp; Staff</h2>
          <section className="ov-grid ov-grid--4b">
            <Panel className="ov-span-2" title="Branch overview" subtitle="Members, chits, agents and staff per branch">
              <BarChart
                data={data.branches.map((b) => ({ label: b.name, members: b.members, chits: b.chits, agents: b.agents, staff: b.staff }))}
                series={[
                  { key: 'members', label: 'Members', color: PALETTE[0] },
                  { key: 'chits', label: 'Chits', color: PALETTE[3] },
                  { key: 'agents', label: 'Agents', color: PALETTE[2] },
                  { key: 'staff', label: 'Staff', color: PALETTE[1] },
                ]}
                format={(v) => String(Math.round(v))}
                minMax={4}
              />
              <div className="ov-branch-table">
                <div className="ov-branch-row ov-branch-row--head">
                  <span>Branch</span>
                  <span>Collection</span>
                </div>
                {data.branches.map((b) => (
                  <div key={b.id} className="ov-branch-row">
                    <span>{b.name}</span>
                    <b>{rupees(b.collection)}</b>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title="Staff by department" subtitle={`${data.staff.total} employees`}>
              <DonutChart data={data.staff.byDepartment} centerLabel="Staff" />
            </Panel>
            <Panel title="Staff attendance" subtitle="Selected period">
              {data.staff.attendance.length > 0 ? (
                <HBars data={data.staff.attendance} color="#16a34a" />
              ) : (
                <HBars data={data.staff.byDesignation} color="#16a34a" />
              )}
              {data.staff.attendance.length === 0 ? <p className="ov-foot">No attendance marked in this period — showing staff by designation.</p> : null}
            </Panel>
          </section>
        </div>
      ) : null}
    </div>
  );
}
