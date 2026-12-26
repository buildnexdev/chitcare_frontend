/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the transactions dashboard page.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarRange,
  FileCheck2,
  Gavel,
  HandCoins,
  Landmark,
  PiggyBank,
  ReceiptIndianRupee,
  RefreshCw,
  Undo2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  fetchTransactionsDashboard,
  type TransactionAmountCount,
  type TransactionCard,
  type TransactionCardKey,
  type TransactionsDashboard,
} from '../../services/dashboardService';
import '../../styles/dashboard.css';
import '../../styles/masters-dashboard.css';
import '../../styles/transactions-dashboard.css';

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
 * This function is used to define the money type.
*/
const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);

/*
 * This function is used to define the compactMoney type.
*/
const compactMoney = (value: number) => {
  const abs = Math.abs(value || 0);
  const trim = (n: number) => (n >= 100 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, ''));
  if (abs >= 1e7) return `₹${trim(value / 1e7)}Cr`;
  if (abs >= 1e5) return `₹${trim(value / 1e5)}L`;
  if (abs >= 1e3) return `₹${trim(value / 1e3)}K`;
  return `₹${Math.round(value || 0)}`;
};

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
  items: Array<{ label: string; value: number; count: number; color: string }>;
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
            <div className="dash-donut-total">{compactMoney(total)}</div>
            <div className="dash-donut-caption">{caption}</div>
          </div>
        </div>
      </div>
      <div className="dash-legend">
        {items.map((item) => (
          <div key={item.label} className="dash-legend-item">
            <span className="dash-legend-swatch" style={{ background: item.color }} />
            <span className="dash-legend-label" title={`${item.label} · ${fmt(item.count)} entries`}>
              {item.label}
              <small className="td-legend-count"> ×{fmt(item.count)}</small>
            </span>
            <span className="dash-legend-value">
              {compactMoney(item.value)}
              <small className="md-legend-pct"> {Math.round((item.value / total) * 100)}%</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/*
 * This function is used to define the donutItems type.
*/
const donutItems = (rows: TransactionAmountCount[], colors: Record<string, string> = {}) =>
  rows
    .filter((row) => row.amount > 0)
    .map((row, index) => ({
      label: row.status,
      value: row.amount,
      count: row.count,
      color: colors[row.status] ?? PALETTE[index % PALETTE.length],
    }));

const TREND_SERIES = [
  { key: 'collection', label: 'Collection', color: '#16a34a' },
  { key: 'payments', label: 'Payments', color: '#e11d48' },
] as const;

/*
 * This function is used to define the TrendChart type.
*/
function TrendChart({ data }: { data: TransactionsDashboard['trend'] }) {
  const max = Math.max(1, ...data.flatMap((point) => TREND_SERIES.map((s) => point[s.key])));
  const total = data.reduce(
    (sum, point) => sum + TREND_SERIES.reduce((inner, s) => inner + point[s.key], 0),
    0
  );
  if (!data.length || total === 0) {
    return <div className="dash-empty">No collections or payments in this period.</div>;
  }
  const width = 100;
  const height = 100;
  const x = (index: number) => (data.length === 1 ? width / 2 : (index / (data.length - 1)) * width);
  const y = (value: number) => height - (value / max) * (height - 6);
  const labelStep = Math.max(1, Math.ceil(data.length / 8));
  const net = data.reduce((sum, point) => sum + point.collection - point.payments, 0);
  return (
    <div className="md-trend">
      <div className="md-trend-legend">
        {TREND_SERIES.map((series) => (
          <span key={series.key}>
            <i style={{ background: series.color }} />
            {series.label}
            <strong>{money(data.reduce((sum, point) => sum + point[series.key], 0))}</strong>
          </span>
        ))}
        <span>
          <i style={{ background: net >= 0 ? '#0ea5e9' : '#f59e0b' }} />
          Net
          <strong>{money(net)}</strong>
        </span>
      </div>
      <div className="md-trend-plot">
        <div className="md-trend-axis">
          <span>{compactMoney(max)}</span>
          <span>{compactMoney(max / 2)}</span>
          <span>₹0</span>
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
            <span
              key={point.key}
              title={`${point.label}: in ${money(point.collection)} · out ${money(point.payments)}`}
            >
              {index % labelStep === 0 || index === data.length - 1 ? point.label : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/*
 * This function is used to define the changeBadge type.
*/
const changeBadge = (card: TransactionCard) => {
  if (card.prevAmount <= 0) {
    return card.amount > 0 ? { text: 'New', tone: 'is-up' } : null;
  }
  const pct = ((card.amount - card.prevAmount) / card.prevAmount) * 100;
  if (Math.abs(pct) < 0.5) return { text: '0%', tone: 'is-flat' };
  const rounded = Math.abs(pct) >= 100 ? Math.round(pct) : Math.round(pct * 10) / 10;
  return { text: `${pct > 0 ? '+' : ''}${rounded}%`, tone: pct > 0 ? 'is-up' : 'is-down' };
};

/*
 * This function is used to define the CardDef type.
*/
type CardDef = TransactionCard & {
  key: TransactionCardKey;
  label: string;
  countLabel: string;
  tone: string;
  icon: ReactNode;
  path: string;
};

const CARD_DEFS: Array<[TransactionCardKey, string, string, string, ReactNode, string]> = [
  ['memberCollection', 'Member Collection', 'receipts', 'is-teal', <ReceiptIndianRupee size={17} />, '/transactions/members/member-receipt-entry-list'],
  ['advanceReceipts', 'Advance Receipts', 'receipts', 'is-sky', <PiggyBank size={17} />, '/transactions/members/advance-receipt-entry-list'],
  ['auctions', 'Auctions (Bid)', 'auctions', 'is-purple', <Gavel size={17} />, '/transactions/members/auction-entry-list'],
  ['bidPayments', 'Prize / Bid Payments', 'payments', 'is-indigo', <HandCoins size={17} />, '/transactions/members/bid-payment-entry-list'],
  ['refunds', 'Refunds & Returns', 'payments', 'is-amber', <Undo2 size={17} />, '/transactions/members/payments-to-sub-ref-entry-list'],
  ['agentPayouts', 'Agent Payouts', 'payments', 'is-slate', <UserCheck size={17} />, '/transactions/agents/agent-commission-payment-entry-list'],
  ['accountReceipts', 'Account Receipts', 'vouchers', 'is-blue', <ArrowDownLeft size={17} />, '/transactions/accounts/cash-receipts-list'],
  ['accountPayments', 'Account Payments', 'vouchers', 'is-rose', <ArrowUpRight size={17} />, '/transactions/accounts/cash-payments-list'],
  ['chequesReceived', 'Cheques Received', 'cheque receipts', 'is-teal', <FileCheck2 size={17} />, '/transactions/members/received-cheques-list'],
  ['penalties', 'Penalties', 'entries', 'is-amber', <AlertOctagon size={17} />, '/transactions/members/penalties-entry-list'],
];

const CHEQUE_COLORS: Record<string, string> = {
  Pending: '#f59e0b',
  'To be deposited': '#f59e0b',
  'Post dated': '#0ea5e9',
  Deposited: '#2563eb',
  'To be Cleared': '#8b5cf6',
  Honored: '#16a34a',
  Cleared: '#16a34a',
  Returned: '#e11d48',
  Stopped: '#64748b',
  Cancelled: '#94a3b8',
};

/*
 * This function is used to define the TransactionsDashboardPage type.
*/
export default function TransactionsDashboardPage() {
  const navigate = useNavigate();
  const [preset, setPreset] = useState<RangePreset>('thisMonth');
  const [custom, setCustom] = useState(() => {
    const today = new Date();
    return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  });
  const [branchId, setBranchId] = useState('');
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [data, setData] = useState<TransactionsDashboard | null>(null);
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
        await fetchTransactionsDashboard({
          from: range.from,
          to: range.to,
          branchId: branchId ? Number(branchId) : undefined,
        })
      );
    } catch (err) {
      setData(null);
      setError(getApiMessage(err, 'Failed to load transactions dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, branchId]);

  useEffect(() => {
    void load();
  }, [load]);

  const cards: CardDef[] = useMemo(() => {
    if (!data) return [];
    return CARD_DEFS.filter(([key]) => data.cards[key].available).map(
      ([key, label, countLabel, tone, icon, path]) => ({
        key,
        label,
        countLabel,
        tone,
        icon,
        path,
        ...data.cards[key],
      })
    );
  }, [data]);

  const groupMax = Math.max(1, ...(data?.topGroups ?? []).map((row) => row.collection));
  const branchMax = Math.max(1, ...(data?.branchSummary ?? []).map((row) => row.collection + row.payments));
  const branchName = branches.find((item) => String(item.branchID) === branchId)?.branchName;
  const issuedTotal = (data?.issuedChequesByStatus ?? []).reduce(
    (acc, row) => ({ amount: acc.amount + row.amount, count: acc.count + row.count }),
    { amount: 0, count: 0 }
  );

  return (
    <div className="dash-page md-page td-page">
      <section className="dash-hero md-hero">
        <div className="dash-hero-copy">
          <h1>Transactions Dashboard</h1>
          <p>
            {displayDate(range.from)} – {displayDate(range.to)} · {branchName ?? 'All branches'}
            {data?.prevFrom ? (
              <span className="td-hero-compare">
                {' '}
                · compared with {displayDate(data.prevFrom)} – {displayDate(data.prevTo)}
              </span>
            ) : null}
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

      {loading && !data ? <LoadingSkeleton variant="cards" cardCount={10} /> : null}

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
          <section className="md-cards td-cards" aria-label="Transaction totals">
            {cards.map((card) => {
              const badge = changeBadge(card);
              const lead = card.split[0];
              const barPct = card.amount > 0 && lead ? Math.min(100, (lead.amount / card.amount) * 100) : 0;
              return (
                <button
                  key={card.key}
                  type="button"
                  className={`md-card ${card.tone}`}
                  onClick={() => navigate(card.path)}
                  title={`Open ${card.label}${card.prevAmount ? ` · previous period ${money(card.prevAmount)}` : ''}`}
                >
                  <span className="md-card-top">
                    <span className="md-card-icon">{card.icon}</span>
                    {badge ? <span className={`md-card-badge td-badge ${badge.tone}`}>{badge.text}</span> : null}
                  </span>
                  <span className="md-card-label">{card.label}</span>
                  <span className="md-card-value td-card-value">{money(card.amount)}</span>
                  <span className="td-card-count">
                    {fmt(card.count)} {card.countLabel}
                  </span>
                  <span className="md-card-bar td-card-bar" aria-hidden="true">
                    <span style={{ width: `${barPct}%` }} />
                  </span>
                  <span className="md-card-split">
                    {card.split.length ? (
                      card.split.slice(0, 2).map((item, index) => (
                        <span key={item.label} className={index === 0 ? 'is-active' : 'is-inactive'}>
                          <i />
                          {item.label} {compactMoney(item.amount)}
                        </span>
                      ))
                    ) : (
                      <span className="is-active">
                        <i />
                        Prev. {compactMoney(card.prevAmount)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </section>

          <section className="dash-section-grid" aria-label="Cash flow">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Collection vs payments</h2>
                  <p className="dash-card-sub">
                    All receipts and vouchers in vs member, agent and account payments out per {data.bucket}
                  </p>
                </div>
              </div>
              <TrendChart data={data.trend} />
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Receipts by mode</h2>
                  <p className="dash-card-sub">Member and advance receipts by payment mode</p>
                </div>
              </div>
              <Donut caption="Receipts" emptyText="No receipts in this period." items={donutItems(data.receiptsByMode)} />
            </article>
          </section>

          <section className="dash-section-grid is-three" aria-label="Breakdowns">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Payments mix</h2>
                  <p className="dash-card-sub">Where money went out</p>
                </div>
              </div>
              <Donut caption="Paid out" emptyText="No payments in this period." items={donutItems(data.paymentMix)} />
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Vouchers by type</h2>
                  <p className="dash-card-sub">Cash, petty cash, bank and journal vouchers</p>
                </div>
              </div>
              <Donut caption="Vouchers" emptyText="No vouchers in this period." items={donutItems(data.vouchersByType)} />
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Received cheques</h2>
                  <p className="dash-card-sub">Cheque / DD receipts by clearing status</p>
                </div>
              </div>
              <Donut
                caption="Cheques"
                emptyText="No cheque receipts in this period."
                items={donutItems(data.receivedChequesByStatus, CHEQUE_COLORS)}
              />
              {issuedTotal.count ? (
                <div className="td-issued">
                  <Link to="/transactions/members/issued-cheques-list">Issued cheques</Link>
                  <span>
                    {fmt(issuedTotal.count)} · {compactMoney(issuedTotal.amount)}
                  </span>
                  <span className="td-issued-chips">
                    {data.issuedChequesByStatus.map((row) => (
                      <span key={row.status} style={{ background: CHEQUE_COLORS[row.status] ?? '#64748b' }}>
                        {row.status} {fmt(row.count)}
                      </span>
                    ))}
                  </span>
                </div>
              ) : null}
            </article>
          </section>

          <section className="dash-section-grid is-equal" aria-label="Groups and branches">
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Top groups by collection</h2>
                  <p className="dash-card-sub">Chit groups with the highest receipts in this period</p>
                </div>
              </div>
              {data.topGroups.length ? (
                <div className="md-hbars td-hbars">
                  {data.topGroups.map((row) => (
                    <div key={row.groupId} className="md-hbar">
                      <span className="md-hbar-label" title={row.groupName}>
                        {row.groupCode ?? row.groupName}
                      </span>
                      <span className="md-hbar-track">
                        <span
                          className="md-hbar-fill is-active"
                          style={{ width: `${(row.collection / groupMax) * 100}%` }}
                          title={`${fmt(row.receipts)} receipts`}
                        />
                      </span>
                      <span className="md-hbar-value">{compactMoney(row.collection)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No group collections" description="Receipts linked to chit groups will appear here." />
              )}
            </article>
            <article className="dash-card">
              <div className="dash-card-head">
                <div>
                  <h2 className="dash-card-title">Branch summary</h2>
                  <p className="dash-card-sub">Collection and payments by branch</p>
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
                            In {compactMoney(row.collection)} · Out {compactMoney(row.payments)} ·{' '}
                            {fmt(row.receipts)} rcpt
                          </span>
                        </div>
                        <div className="dash-branch-track">
                          <div
                            style={{ width: `${(row.collection / branchMax) * 100}%`, background: '#16a34a' }}
                          />
                          <div style={{ width: `${(row.payments / branchMax) * 100}%`, background: '#fb7185' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="dash-branch-legend">
                    <span><i style={{ background: '#16a34a' }} /> Collection</span>
                    <span><i style={{ background: '#fb7185' }} /> Payments</span>
                  </div>
                </>
              ) : (
                <EmptyState title="No branch data" description="Branch totals will appear here." />
              )}
            </article>
          </section>

          <section className="dash-card" aria-label="Recent transactions">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Recent transactions</h2>
                <p className="dash-card-sub">Latest receipts, payments, vouchers and auctions in this period</p>
              </div>
            </div>
            {data.recent.length ? (
              <div className="table-responsive">
                <table className="table table-sm td-recent">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                  <th>Date</th>
                      <th>Type</th>
                      <th>Ref No</th>
                      <th>Party / Account</th>
                      <th className="text-end">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((row, index) => (
                      <tr key={`${row.type}-${row.refNo}-${index}`}>
                      <td className="is-center">{index + 1}</td>
                        <td>{row.date ? displayDate(row.date) : '—'}</td>
                        <td>
                          <span className={`td-type is-${row.flow}`}>
                            {row.flow === 'in' ? <ArrowDownLeft size={11} /> : row.flow === 'out' ? <ArrowUpRight size={11} /> : <Wallet size={11} />}
                            {row.type}
                          </span>
                        </td>
                        <td>{row.path ? <Link to={row.path}>{row.refNo || '—'}</Link> : row.refNo || '—'}</td>
                        <td className="td-party" title={row.party ?? ''}>
                          {row.party ?? '—'}
                        </td>
                        <td className={`text-end td-amount is-${row.flow}`}>{money(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No transactions" description="No transactions were posted in this period." />
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
