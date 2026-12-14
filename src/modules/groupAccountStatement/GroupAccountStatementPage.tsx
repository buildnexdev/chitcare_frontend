/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group account statement page.
 */
import {
  Award,
  BadgePercent,
  CalendarRange,
  Download,
  FileSpreadsheet,
  Gavel,
  HandCoins,
  Printer,
  Receipt,
  RefreshCw,
  Scale,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LoadingSpinner, notifyError } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  groupSubscriberApi,
  type GroupAccountStatement,
} from '../../services/groupSubscriberService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/group-account-statement.css';

/*
 * This function is used to define the TabKey type.
*/
type TabKey = 'installments' | 'subscribers' | 'receipts';

/*
 * This function is used to define the SubscriberFilter type.
*/
type SubscriberFilter = 'all' | 'arrears' | 'prized' | 'nonPrized';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      });

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

/*
 * This function is used to define the installmentStatusClass type.
*/
const installmentStatusClass = (status: string) => {
  if (status === 'Auctioned') return 'is-active';
  if (status === 'Due') return 'is-pending';
  return 'is-default';
};

/*
 * This function is used to define the memberStatusClass type.
*/
const memberStatusClass = (status: string | null) => {
  if (status === 'Active') return 'is-active';
  if (status === 'Withdrawn') return 'is-inactive';
  if (status === 'Pending') return 'is-pending';
  return 'is-default';
};

/*
 * This function is used to define the balanceClass type.
*/
const balanceClass = (value: number) =>
  value > 0.004 ? 'gas-amount-pos' : value < -0.004 ? 'gas-amount-neg' : '';

/*
 * This function is used to define the escapeCsv type.
*/
const escapeCsv = (value: string | number | null | undefined) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/*
 * This function is used to define the downloadCsv type.
*/
const downloadCsv = (fileName: string, headers: string[], rows: (string | number | null)[][]) => {
  const lines = [headers.join(','), ...rows.map((row) => row.map(escapeCsv).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

/*
 * This function is used to define the Kpi type.
*/
function Kpi({
  icon,
  label,
  value,
  sub,
  tone = '',
  delay = 0,
  children,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: string;
  delay?: number;
  children?: ReactNode;
}) {
  return (
    <div className={`gas-kpi ${tone}`} style={{ animationDelay: `${delay}ms` }}>
      <span className="gas-kpi-icon" aria-hidden="true">
        {icon}
      </span>
      <div className="gas-kpi-text">
        <span className="gas-kpi-label">{label}</span>
        <span className="gas-kpi-value" title={value}>
          {value}
        </span>
        {sub ? <span className="gas-kpi-sub">{sub}</span> : null}
        {children}
      </div>
    </div>
  );
}

/*
 * This function is used to define the GroupAccountStatementPage type.
*/
export default function GroupAccountStatementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [groupId, setGroupId] = useState(searchParams.get('groupId') || '');
  const [statement, setStatement] = useState<GroupAccountStatement | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<TabKey>('installments');
  const [search, setSearch] = useState('');
  const [subscriberFilter, setSubscriberFilter] = useState<SubscriberFilter>('all');

  useEffect(() => {
    void chitGroupApi
      .list({ page: 1, pageSize: 500 })
      .then((result) => setGroups(result.data))
      .catch(() => setGroups([]));
  }, []);

  const loadStatement = useCallback(async (id: string) => {
    if (!id) {
      setStatement(null);
      return;
    }
    setLoading(true);
    try {
      setStatement(await groupSubscriberApi.accountStatement(Number(id)));
    } catch (err: unknown) {
      setStatement(null);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load group account statement.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatement(groupId);
  }, [groupId, loadStatement]);

  const selectGroup = (id: string) => {
    setGroupId(id);
    setSearch('');
    setSubscriberFilter('all');
    setSearchParams(id ? { groupId: id } : {}, { replace: true });
  };

  const summary = statement?.summary;
  const group = statement?.group;
  const collectionPct =
    summary && summary.totalDemand > 0
      ? Math.min(100, Math.round((summary.totalCollected / summary.totalDemand) * 100))
      : 0;

  const term = search.trim().toLowerCase();

  const subscribers = useMemo(() => {
    const rows = statement?.subscribers ?? [];
    return rows.filter((row) => {
      if (subscriberFilter === 'arrears' && row.balance <= 0.004) return false;
      if (subscriberFilter === 'prized' && !row.prized) return false;
      if (subscriberFilter === 'nonPrized' && row.prized) return false;
      if (!term) return true;
      return [row.ticketNumber, row.memberCode, row.memberName, row.mobileNumber]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [statement, subscriberFilter, term]);

  const receipts = useMemo(() => {
    const rows = statement?.receipts ?? [];
    if (!term) return rows;
    return rows.filter((row) =>
      [row.receiptNumber, row.ticketNumber, row.subscriberName, row.paymentMode]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [statement, term]);

  const installments = statement?.installments ?? [];

  const sum = <T,>(items: T[], pick: (item: T) => number) =>
    items.reduce((total, item) => total + pick(item), 0);

  const exportActiveTab = () => {
    if (!statement) return;
    const code = statement.group.groupCode || `group-${statement.group.groupId}`;
    if (tab === 'installments') {
      downloadCsv(
        `${code}-installment-statement.csv`,
        [
          'Inst No', 'Due Date', 'Auction Date', 'Prized Ticket', 'Prized Subscriber',
          'Bid Amount', 'Prize Amount', 'Commission', 'Dividend / Member', 'Net Payable',
          'Demand', 'Collected', 'Balance', 'Status',
        ],
        installments.map((row) => [
          row.installmentNo, row.dueDate, row.auctionDate, row.prizedTicket,
          row.prizedSubscriber, row.bidAmount, row.prizeAmount, row.companyCommission,
          row.dividend.toFixed(2), row.netPayable.toFixed(2), row.demand.toFixed(2),
          row.collected.toFixed(2), row.balance.toFixed(2), row.status,
        ])
      );
    } else if (tab === 'subscribers') {
      downloadCsv(
        `${code}-subscriber-statement.csv`,
        [
          'Ticket', 'Code', 'Subscriber', 'Mobile', 'Status', 'Subscription', 'Dividend Earned',
          'Demand', 'Paid', 'Balance', 'Receipts', 'Last Receipt', 'Prized', 'Prize Amount',
        ],
        subscribers.map((row) => [
          row.ticketNumber, row.memberCode, row.memberName, row.mobileNumber, row.memberStatus,
          row.subscriptionAmount, row.dividendEarned.toFixed(2), row.demand.toFixed(2),
          row.paid.toFixed(2), row.balance.toFixed(2), row.receiptCount, row.lastReceiptDate,
          row.prized ? `Yes (Auction ${row.prizedAuctionNo})` : 'No', row.prizeAmount,
        ])
      );
    } else {
      downloadCsv(
        `${code}-receipts.csv`,
        [
          'Date', 'Receipt No', 'Ticket', 'Subscriber', 'Mode', 'Installments',
          'Subscription', 'Charges', 'Discount', 'Receipt Amount',
        ],
        receipts.map((row) => [
          row.receiptDate, row.receiptNumber, row.ticketNumber, row.subscriberName,
          row.paymentMode,
          row.installmentFrom ? `${row.installmentFrom}-${row.installmentTo ?? row.installmentFrom}` : '',
          row.subscriptionAmount, row.charges, row.discount, row.receiptAmount,
        ])
      );
    }
  };

  const tabs: { key: TabKey; label: string; icon: ReactNode; count: number }[] = [
    { key: 'installments', label: 'Installment-wise', icon: <CalendarRange size={14} />, count: installments.length },
    { key: 'subscribers', label: 'Subscriber-wise', icon: <Users size={14} />, count: statement?.subscribers.length ?? 0 },
    { key: 'receipts', label: 'Receipts', icon: <Receipt size={14} />, count: statement?.receipts.length ?? 0 },
  ];

  return (
    <div className="cg-list-page">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <FileSpreadsheet size={18} />
            </span>
            <h2 className="cg-list-title">Group Account Statement</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">
              {group
                ? `Installments: ${summary?.installmentsDue ?? 0} / ${group.duration}`
                : 'Select a group'}
            </span>
          </div>
          <div className="cg-list-header-right gas-no-print">
            <button
              type="button"
              className="lv-head-btn"
              disabled={!groupId || loading}
              onClick={() => void loadStatement(groupId)}
              title="Refresh"
            >
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="lv-head-btn"
              disabled={!statement}
              onClick={() => window.print()}
              title="Print"
            >
              <Printer size={15} />
              <span>Print</span>
            </button>
            <button
              type="button"
              className="cg-list-add-btn"
              disabled={!statement}
              onClick={exportActiveTab}
              title="Export current tab as Excel (CSV)"
            >
              <Download size={15} />
              Export
            </button>
          </div>
        </header>

        <div className="lv-group-bar">
          <label className="cg-filter-field">
            <span>
              Chit Group <span className="text-danger">*</span>
            </span>
            <select value={groupId} onChange={(event) => selectGroup(event.target.value)}>
              <option value="">Select chit group</option>
              {groups.map((item) => (
                <option key={item.groupId} value={String(item.groupId)}>
                  {item.groupCode ? `${item.groupCode} — ` : ''}
                  {item.groupName}
                </option>
              ))}
            </select>
          </label>
          {group ? (
            <dl className="lv-summary">
              {[
                ['Branch', group.branchName || '—'],
                ['Chit Value', money(group.chitValue)],
                ['Subscription', money(group.monthlySubscription)],
                ['Duration', `${group.duration} months`],
                ['Tickets', `${group.enrolled} / ${group.totalTickets}`],
                ['Start Date', formatDate(group.startDate)],
                ['Status', group.groupStatus || '—'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd title={value}>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <span className="lv-summary-hint">
              Choose a chit group to view its installment, subscriber and receipt statement.
            </span>
          )}
        </div>

        {loading ? (
          <div className="gas-empty">
            <LoadingSpinner label="Preparing statement…" size="sm" />
          </div>
        ) : !statement || !summary || !group ? (
          <div className="gas-empty">
            <span className="gas-empty-icon">
              <FileSpreadsheet size={24} />
            </span>
            <strong>No group selected</strong>
            <span>Select a chit group above to generate its account statement.</span>
          </div>
        ) : (
          <>
            <div className="gas-kpis">
              <Kpi
                icon={<Scale size={16} />}
                label="Total Demand"
                value={money(summary.totalDemand)}
                sub={`${summary.installmentsDue} installments × ${group.enrolled} tickets`}
              />
              <Kpi
                icon={<HandCoins size={16} />}
                label="Collected"
                value={money(summary.totalCollected)}
                sub={`${summary.receiptCount} receipts · ${collectionPct}%`}
                tone="is-green"
                delay={40}
              >
                <div className="gas-progress">
                  <span style={{ width: `${collectionPct}%` }} />
                </div>
              </Kpi>
              <Kpi
                icon={<Wallet size={16} />}
                label={summary.outstanding >= 0 ? 'Outstanding' : 'Advance'}
                value={money(Math.abs(summary.outstanding))}
                sub="Demand less collection"
                tone={summary.outstanding > 0 ? 'is-red' : 'is-green'}
                delay={80}
              />
              <Kpi
                icon={<Gavel size={16} />}
                label="Auctions Held"
                value={`${summary.auctionsHeld} / ${group.duration}`}
                sub={`Bid total ${money(summary.totalBidAmount)}`}
                tone="is-violet"
                delay={120}
              />
              <Kpi
                icon={<BadgePercent size={16} />}
                label="Commission"
                value={money(summary.totalCommission)}
                sub={`${group.commissionPercentage}% of chit value`}
                tone="is-amber"
                delay={160}
              />
              <Kpi
                icon={<HandCoins size={16} />}
                label="Dividend Distributed"
                value={money(summary.totalDividend)}
                sub={`Prize paid ${money(summary.totalPrizeAmount)}`}
                tone="is-teal"
                delay={200}
              />
              <Kpi
                icon={<Award size={16} />}
                label="Prized / Non-prized"
                value={`${summary.prizedCount} / ${summary.nonPrizedCount}`}
                sub="Subscribers"
                delay={240}
              />
            </div>

            <div className="gas-tabbar gas-no-print">
              <div className="gas-tabs" role="tablist">
                {tabs.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.key}
                    className={`gas-tab${tab === item.key ? ' is-active' : ''}`}
                    onClick={() => {
                      setTab(item.key);
                      setSearch('');
                    }}
                  >
                    {item.icon}
                    {item.label}
                    <span className="gas-tab-count">{item.count}</span>
                  </button>
                ))}
              </div>
              {tab !== 'installments' ? (
                <div className="gas-tab-tools">
                  {tab === 'subscribers' ? (
                    <select
                      value={subscriberFilter}
                      onChange={(event) =>
                        setSubscriberFilter(event.target.value as SubscriberFilter)
                      }
                      aria-label="Filter subscribers"
                    >
                      <option value="all">All subscribers</option>
                      <option value="arrears">With arrears</option>
                      <option value="prized">Prized</option>
                      <option value="nonPrized">Non-prized</option>
                    </select>
                  ) : null}
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={
                      tab === 'subscribers'
                        ? 'Search ticket, name, code, mobile…'
                        : 'Search receipt, ticket, name…'
                    }
                    aria-label="Search"
                  />
                </div>
              ) : null}
            </div>

            {tab === 'installments' ? (
              <div className="cg-table-wrap lv-table-wrap">
                <table className="cg-table enr-table lv-table">
                  <thead>
                    <tr>
                      <th className="is-center">Inst</th>
                      <th>Due Date</th>
                      <th>Auction Date</th>
                      <th>Prized Subscriber</th>
                      <th className="is-end">Bid Amount</th>
                      <th className="is-end">Prize Amount</th>
                      <th className="is-end">Commission</th>
                      <th className="is-end">Dividend / Member</th>
                      <th className="is-end">Net Payable</th>
                      <th className="is-end">Demand</th>
                      <th className="is-end">Collected</th>
                      <th className="is-end">Balance</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {installments.length === 0 ? (
                      <tr>
                        <td colSpan={13} className="cg-table-state">
                          Group duration is not configured.
                        </td>
                      </tr>
                    ) : (
                      installments.map((row) => (
                        <tr
                          key={row.installmentNo}
                          className={row.status === 'Due' ? 'gas-row-due' : undefined}
                        >
                          <td className="is-center fw-semibold">{row.installmentNo}</td>
                          <td className="is-nowrap">{formatDate(row.dueDate)}</td>
                          <td className="is-nowrap">{formatDate(row.auctionDate)}</td>
                          <td>
                            {row.prizedSubscriber ? (
                              <div className="enr-stack">
                                <span className="enr-stack-title">{row.prizedSubscriber}</span>
                                <span className="enr-stack-sub">Ticket {row.prizedTicket || '—'}</span>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="is-end cg-amount">{row.bidAmount ? money(row.bidAmount) : '—'}</td>
                          <td className="is-end cg-amount">{row.prizeAmount ? money(row.prizeAmount) : '—'}</td>
                          <td className="is-end cg-amount">
                            {row.companyCommission ? money(row.companyCommission) : '—'}
                          </td>
                          <td className="is-end cg-amount">{row.dividend ? money(row.dividend) : '—'}</td>
                          <td className="is-end cg-amount">{money(row.netPayable)}</td>
                          <td className="is-end cg-amount">{row.demand ? money(row.demand) : '—'}</td>
                          <td className="is-end cg-amount">{row.collected ? money(row.collected) : '—'}</td>
                          <td className={`is-end cg-amount ${balanceClass(row.balance)}`}>
                            {row.demand || row.collected ? money(row.balance) : '—'}
                          </td>
                          <td>
                            <span className={`enr-status ${installmentStatusClass(row.status)}`}>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {installments.length > 0 ? (
                    <tfoot>
                      <tr>
                        <td colSpan={4}>Total</td>
                        <td className="is-end">{money(sum(installments, (r) => r.bidAmount))}</td>
                        <td className="is-end">{money(sum(installments, (r) => r.prizeAmount))}</td>
                        <td className="is-end">{money(sum(installments, (r) => r.companyCommission))}</td>
                        <td className="is-end">{money(sum(installments, (r) => r.dividend))}</td>
                        <td />
                        <td className="is-end">{money(sum(installments, (r) => r.demand))}</td>
                        <td className="is-end">{money(sum(installments, (r) => r.collected))}</td>
                        <td className={`is-end ${balanceClass(sum(installments, (r) => r.balance))}`}>
                          {money(sum(installments, (r) => r.balance))}
                        </td>
                        <td />
                      </tr>
                      {summary.unallocatedCollection > 0 ? (
                        <tr>
                          <td colSpan={10}>Collections without installment reference</td>
                          <td className="is-end">{money(summary.unallocatedCollection)}</td>
                          <td colSpan={2} />
                        </tr>
                      ) : null}
                    </tfoot>
                  ) : null}
                </table>
              </div>
            ) : tab === 'subscribers' ? (
              <div className="cg-table-wrap lv-table-wrap">
                <table className="cg-table enr-table lv-table">
                  <thead>
                    <tr>
                      <th className="is-center">Ticket</th>
                      <th>Subscriber</th>
                      <th>Mobile</th>
                      <th className="is-end">Subscription</th>
                      <th className="is-end">Dividend Earned</th>
                      <th className="is-end">Demand</th>
                      <th className="is-end">Paid</th>
                      <th className="is-end">Balance</th>
                      <th className="is-center">Receipts</th>
                      <th>Last Receipt</th>
                      <th>Prized</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscribers.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="cg-table-state">
                          No subscribers match the current filter.
                        </td>
                      </tr>
                    ) : (
                      subscribers.map((row) => (
                        <tr key={row.groupMemberId}>
                          <td className="is-center fw-semibold">{row.ticketNumber || '—'}</td>
                          <td>
                            <div className="enr-stack">
                              <span className="enr-stack-title">{row.memberName || '—'}</span>
                              <span className="enr-stack-sub">{row.memberCode || '—'}</span>
                            </div>
                          </td>
                          <td className="is-nowrap">{row.mobileNumber || '—'}</td>
                          <td className="is-end cg-amount">{money(row.subscriptionAmount)}</td>
                          <td className="is-end cg-amount">{money(row.dividendEarned)}</td>
                          <td className="is-end cg-amount">{money(row.demand)}</td>
                          <td className="is-end cg-amount">{money(row.paid)}</td>
                          <td className={`is-end cg-amount ${balanceClass(row.balance)}`}>
                            {money(row.balance)}
                          </td>
                          <td className="is-center">{row.receiptCount}</td>
                          <td className="is-nowrap">{formatDate(row.lastReceiptDate)}</td>
                          <td>
                            {row.prized ? (
                              <div className="enr-stack">
                                <span className="enr-stack-title">Auction {row.prizedAuctionNo}</span>
                                <span className="enr-stack-sub">{money(row.prizeAmount)}</span>
                              </div>
                            ) : (
                              <span className="text-muted">No</span>
                            )}
                          </td>
                          <td>
                            <span className={`enr-status ${memberStatusClass(row.memberStatus)}`}>
                              {row.memberStatus || '—'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {subscribers.length > 0 ? (
                    <tfoot>
                      <tr>
                        <td colSpan={5}>Total ({subscribers.length})</td>
                        <td className="is-end">{money(sum(subscribers, (r) => r.demand))}</td>
                        <td className="is-end">{money(sum(subscribers, (r) => r.paid))}</td>
                        <td className={`is-end ${balanceClass(sum(subscribers, (r) => r.balance))}`}>
                          {money(sum(subscribers, (r) => r.balance))}
                        </td>
                        <td className="is-center">{sum(subscribers, (r) => r.receiptCount)}</td>
                        <td colSpan={3} />
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>
            ) : (
              <div className="cg-table-wrap lv-table-wrap">
                <table className="cg-table enr-table lv-table">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                      <th>Date</th>
                      <th>Receipt No</th>
                      <th className="is-center">Ticket</th>
                      <th>Subscriber</th>
                      <th>Mode</th>
                      <th className="is-center">Installments</th>
                      <th className="is-end">Subscription</th>
                      <th className="is-end">Charges</th>
                      <th className="is-end">Discount</th>
                      <th className="is-end">Receipt Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipts.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="cg-table-state">
                          No receipts recorded for this group yet.
                        </td>
                      </tr>
                    ) : (
                      receipts.map((row, index) => (
                        <tr key={row.receiptId}>
                          <td className="is-center">{index + 1}</td>
                          <td className="is-nowrap">{formatDate(row.receiptDate)}</td>
                          <td className="fw-semibold">{row.receiptNumber || '—'}</td>
                          <td className="is-center">{row.ticketNumber || '—'}</td>
                          <td>{row.subscriberName || '—'}</td>
                          <td>{row.paymentMode || '—'}</td>
                          <td className="is-center">
                            {row.installmentFrom
                              ? row.installmentTo && row.installmentTo !== row.installmentFrom
                                ? `${row.installmentFrom} – ${row.installmentTo}`
                                : row.installmentFrom
                              : '—'}
                          </td>
                          <td className="is-end cg-amount">{money(row.subscriptionAmount)}</td>
                          <td className="is-end cg-amount">{row.charges ? money(row.charges) : '—'}</td>
                          <td className="is-end cg-amount">{row.discount ? money(row.discount) : '—'}</td>
                          <td className="is-end cg-amount">{money(row.receiptAmount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {receipts.length > 0 ? (
                    <tfoot>
                      <tr>
                        <td colSpan={7}>Total ({receipts.length})</td>
                        <td className="is-end">{money(sum(receipts, (r) => r.subscriptionAmount))}</td>
                        <td className="is-end">{money(sum(receipts, (r) => r.charges))}</td>
                        <td className="is-end">{money(sum(receipts, (r) => r.discount))}</td>
                        <td className="is-end">{money(sum(receipts, (r) => r.receiptAmount))}</td>
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
