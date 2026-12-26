/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group subscriber page for the group subscribers.
 */
import {
  Calendar,
  CheckCircle2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  IndianRupee,
  LayoutGrid,
  List,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Ticket,
  UserCog,
  UserMinus,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner, statusClass } from '../../components/ui';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  GUARANTOR_VERIFICATION_STATUSES,
  KYC_STATUSES,
  MEMBER_STATUSES,
  groupSubscriberApi,
  type GroupSubscriberRecord,
  type GroupSummary,
} from '../../services/groupSubscriberService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/subscriber-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/chit-group/group-subscribers';
const VIEW_MODE_KEY = 'group-subscriber-list-view';

/*
 * This function is used to define the ViewMode type.
*/
type ViewMode = 'table' | 'grid';

/*
 * This function is used to define the readViewMode type.
*/
const readViewMode = (): ViewMode =>
  localStorage.getItem(VIEW_MODE_KEY) === 'grid' ? 'grid' : 'table';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) => {
  if (!value) return '—';
  const iso = String(value).slice(0, 10);
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB');
};

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the initials type.
*/
const initials = (name: string | null | undefined) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

/*
 * This function is used to define the escapeCsv type.
*/
const escapeCsv = (value: string | number | null | undefined) => {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
};

/*
 * This function is used to define the RowAction type.
*/
type RowAction =
  | 'assignTicket'
  | 'changeAgent'
  | 'updateGuarantor'
  | 'verifyKyc'
  | 'approve'
  | 'withdraw';

/*
 * This function is used to define the GroupSubscriberPage type.
*/
export default function GroupSubscriberPage() {
  const { canAdd, canEdit, canCancel } = useListPermissions('/chit-group/group-subscribers');
  const navigate = useNavigate();
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [groupSummary, setGroupSummary] = useState<GroupSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  const [records, setRecords] = useState<GroupSubscriberRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterAgentId, setFilterAgentId] = useState('');
  const [filterMemberStatus, setFilterMemberStatus] = useState('');
  const [filterKycStatus, setFilterKycStatus] = useState('');
  const [filterGuarantorStatus, setFilterGuarantorStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    agentId: '',
    memberStatus: '',
    kycStatus: '',
    guarantorStatus: '',
    enrollmentDateFrom: '',
    enrollmentDateTo: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<number | null>(null);

  const loadLookups = useCallback(async () => {
    try {
      const [groupResult, branchResult, agentResult] = await Promise.all([
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        branchApi.list({ page: 1, pageSize: 200 }),
        agentApi.list({ page: 1, pageSize: 500 }),
      ]);
      setGroups(groupResult.data);
      setBranches(branchResult.data);
      setAgents(agentResult.data);
    } catch {
      setGroups([]);
      setBranches([]);
      setAgents([]);
    }
  }, []);

  const loadSummary = useCallback(async (groupId: string) => {
    if (!groupId) {
      setGroupSummary(null);
      return;
    }
    setSummaryLoading(true);
    try {
      const summary = await groupSubscriberApi.groupSummary(Number(groupId));
      setGroupSummary(summary);
    } catch (err: unknown) {
      setGroupSummary(null);
      setError(apiErrorMessage(err, 'Unable to load group summary.'));
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!selectedGroupId) {
      setRecords([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await groupSubscriberApi.list({
        page,
        pageSize,
        groupId: Number(selectedGroupId),
        search: query || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        agentId: applied.agentId ? Number(applied.agentId) : undefined,
        memberStatus: applied.memberStatus || undefined,
        kycStatus: applied.kycStatus || undefined,
        guarantorStatus: applied.guarantorStatus || undefined,
        enrollmentDateFrom: applied.enrollmentDateFrom || undefined,
        enrollmentDateTo: applied.enrollmentDateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to load group subscribers.'));
    } finally {
      setLoading(false);
    }
  }, [selectedGroupId, page, pageSize, query, applied]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleGroupSelect = (groupId: string) => {
    setSelectedGroupId(groupId);
    setPage(1);
    setError(null);
    void loadSummary(groupId);
  };

  const applyFilters = () => {
    setError(null);
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      agentId: filterAgentId,
      memberStatus: filterMemberStatus,
      kycStatus: filterKycStatus,
      guarantorStatus: filterGuarantorStatus,
      enrollmentDateFrom: filterDateFrom,
      enrollmentDateTo: filterDateTo,
    });
  };

  const refreshAfterAction = async () => {
    await Promise.all([loadRecords(), loadSummary(selectedGroupId)]);
  };

  const runRowAction = async (record: GroupSubscriberRecord, action: RowAction) => {
    setActionBusy(record.groupMemberId);
    setError(null);
    try {
      if (action === 'assignTicket') {
        const options =
          groupSummary?.availableTicketNumbers?.join(', ') ||
          'check group availability';
        const next = window.prompt(
          `Assign ticket number for ${record.memberName || record.memberCode || 'subscriber'}.\nAvailable: ${options}`,
          record.ticketNumber || ''
        );
        if (next === null) return;
        const ticketNumber = next.trim();
        if (!ticketNumber) {
          setError('Ticket number is required.');
          return;
        }
        await groupSubscriberApi.assignTicket(record.groupMemberId, ticketNumber);
      } else if (action === 'changeAgent') {
        const labels = agents
          .map((agent) => `${agent.agentId}=${agent.agentName}`)
          .slice(0, 30)
          .join(', ');
        const next = window.prompt(
          `Enter agent ID for ${record.memberName || 'subscriber'}.\nExamples: ${labels}`,
          record.agentId ? String(record.agentId) : ''
        );
        if (next === null) return;
        const agentId = Number(next.trim());
        if (!agentId) {
          setError('Valid agent ID is required.');
          return;
        }
        await groupSubscriberApi.changeAgent(record.groupMemberId, agentId);
      } else if (action === 'updateGuarantor') {
        const guarantorIdRaw = window.prompt(
          'Enter guarantor ID (leave blank to clear)',
          record.guarantorId ? String(record.guarantorId) : ''
        );
        if (guarantorIdRaw === null) return;
        const relationship =
          window.prompt(
            'Guarantor relationship',
            record.guarantorRelationship || ''
          ) ?? record.guarantorRelationship ?? '';
        const contact =
          window.prompt('Guarantor contact', record.guarantorContact || '') ??
          record.guarantorContact ??
          '';
        const verification =
          window.prompt(
            `Guarantor verification (${GUARANTOR_VERIFICATION_STATUSES.join('/')})`,
            record.guarantorVerificationStatus || 'Pending'
          ) ?? record.guarantorVerificationStatus ?? 'Pending';
        const trimmedId = guarantorIdRaw.trim();
        await groupSubscriberApi.updateGuarantor(record.groupMemberId, {
          guarantorId: trimmedId ? Number(trimmedId) : null,
          guarantorRelationship: relationship,
          guarantorContact: contact,
          guarantorVerificationStatus: verification,
        });
      } else if (action === 'verifyKyc') {
        const next =
          window.prompt(
            `Set KYC status (${KYC_STATUSES.join('/')})`,
            record.kycStatus === 'Verified' ? 'Verified' : 'Verified'
          ) ?? 'Verified';
        if (!KYC_STATUSES.includes(next as (typeof KYC_STATUSES)[number])) {
          setError('KYC status must be Pending or Verified.');
          return;
        }
        await groupSubscriberApi.verifyKyc(record.groupMemberId, { kycStatus: next });
      } else if (action === 'approve') {
        if (
          !window.confirm(
            `Approve enrollment for ${record.memberName || record.memberCode || 'subscriber'}?`
          )
        ) {
          return;
        }
        await groupSubscriberApi.approve(record.groupMemberId);
      } else if (action === 'withdraw') {
        if (
          !window.confirm(
            `Withdraw ${record.memberName || record.memberCode || 'subscriber'} from this group?`
          )
        ) {
          return;
        }
        const remarks = window.prompt('Withdrawal remarks (optional)', '') ?? '';
        await groupSubscriberApi.withdraw(record.groupMemberId, remarks || undefined);
      }
      await refreshAfterAction();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to complete action.'));
    } finally {
      setActionBusy(null);
    }
  };

  const exportCsv = () => {
    if (!records.length) {
      setError('No rows to export. Select a group and load subscribers first.');
      return;
    }
    const headers = [
      'Ticket Number',
      'Subscriber Code',
      'Subscriber Name',
      'Mobile',
      'Subscription Amount',
      'Enrollment Date',
      'Agent',
      'Guarantor',
      'KYC Status',
      'Paid Installments',
      'Due Amount',
      'Status',
    ];
    const lines = [
      headers.join(','),
      ...records.map((record) =>
        [
          escapeCsv(record.ticketNumber),
          escapeCsv(record.memberCode),
          escapeCsv(record.memberName),
          escapeCsv(record.mobileNumber),
          escapeCsv(record.subscriptionAmount),
          escapeCsv(formatDate(record.enrollmentDate)),
          escapeCsv(record.agentName),
          escapeCsv(record.guarantorName),
          escapeCsv(record.kycStatus),
          escapeCsv(record.paidInstallments),
          escapeCsv(record.dueAmount),
          escapeCsv(record.memberStatus),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const groupLabel = groupSummary?.groupCode || selectedGroupId || 'group';
    link.href = url;
    link.download = `group-subscribers-${groupLabel}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const canLoad = Boolean(selectedGroupId);

  const summaryCards = useMemo(() => {
    if (!groupSummary) return [];
    return [
      { label: 'Group Code', value: groupSummary.groupCode || '—' },
      { label: 'Branch', value: groupSummary.branchName || '—' },
      { label: 'Chit Value', value: money(groupSummary.chitValue) },
      { label: 'Total Tickets', value: String(groupSummary.totalTickets ?? 0) },
      { label: 'Enrolled', value: String(groupSummary.enrolledTickets ?? 0) },
      { label: 'Available', value: String(groupSummary.availableTickets ?? 0) },
      { label: 'Group Status', value: groupSummary.groupStatus || '—', status: true },
    ];
  }, [groupSummary]);

  const emptyMessage = !canLoad
    ? 'Select a chit group to load subscribers.'
    : 'No subscribers found for this group.';

  const actionButtons = (record: GroupSubscriberRecord, variant: 'table' | 'grid') => {
    const busy = actionBusy === record.groupMemberId;
    const withdrawn = record.memberStatus === 'Withdrawn';
    const approveDisabled =
      busy ||
      withdrawn ||
      record.approvalStatus === 'Approved' ||
      record.memberStatus === 'Active';
    const btn = (tone: string) =>
      variant === 'grid' ? `lv-card-btn${tone ? ` ${tone}` : ''}` : `cg-action-btn ${tone || 'is-view'}`;
    const items: {
      key: string;
      title: string;
      icon: ReactNode;
      tone: string;
      disabled?: boolean;
      onClick: () => void;
    }[] = [
      {
        key: 'view',
        title: 'View',
        icon: <Eye size={14} />,
        tone: variant === 'grid' ? '' : 'is-view',
        onClick: () => navigate(`${LIST_PATH}/${record.groupMemberId}/view`),
      },
      {
        key: 'edit',
        title: 'Edit',
        icon: <Pencil size={14} />,
        tone: 'is-edit',
        disabled: withdrawn,
        onClick: () => navigate(`${LIST_PATH}/${record.groupMemberId}/edit`),
      },
      {
        key: 'ticket',
        title: 'Assign Ticket',
        icon: <Ticket size={14} />,
        tone: '',
        disabled: busy || withdrawn,
        onClick: () => void runRowAction(record, 'assignTicket'),
      },
      {
        key: 'agent',
        title: 'Change Agent',
        icon: <UserCog size={14} />,
        tone: '',
        disabled: busy || withdrawn,
        onClick: () => void runRowAction(record, 'changeAgent'),
      },
      {
        key: 'guarantor',
        title: 'Update Guarantor',
        icon: <Users size={14} />,
        tone: '',
        disabled: busy || withdrawn,
        onClick: () => void runRowAction(record, 'updateGuarantor'),
      },
      {
        key: 'kyc',
        title: 'Verify KYC',
        icon: <ShieldCheck size={14} />,
        tone: '',
        disabled: busy || withdrawn,
        onClick: () => void runRowAction(record, 'verifyKyc'),
      },
      {
        key: 'approve',
        title: 'Approve Enrollment',
        icon: <CheckCircle2 size={14} />,
        tone: variant === 'grid' ? 'is-approve' : 'is-edit',
        disabled: approveDisabled,
        onClick: () => void runRowAction(record, 'approve'),
      },
      {
        key: 'withdraw',
        title: 'Withdraw',
        icon: <UserMinus size={14} />,
        tone: variant === 'grid' ? 'is-delete' : 'is-close',
        disabled: busy || withdrawn,
        onClick: () => void runRowAction(record, 'withdraw'),
      },
    ];
    return items.filter((item) => {
      if (item.key === 'view') return true;
      if (item.key === 'withdraw') return canCancel;
      return canEdit;
    }).map((item) => (
            <button
        key={item.key}
        type="button"
        className={btn(item.tone)}
        title={item.title}
        aria-label={item.title}
        disabled={item.disabled}
        onClick={item.onClick}
      >
        {item.icon}
      </button>
    ));
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--subscribers">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Users size={18} />
            </span>
            <h2 className="cg-list-title">Group Subscribers</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <span>
                Chit Group <span className="text-danger">*</span>
              </span>
              <select
                value={selectedGroupId}
                onChange={(event) => handleGroupSelect(event.target.value)}
              >
                <option value="">Select chit group</option>
                {groups.map((group) => (
                  <option key={group.groupId} value={String(group.groupId)}>
                    {group.groupCode ? `${group.groupCode} — ` : ''}
                    {group.groupName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Member Status</span>
              <select
                value={filterMemberStatus}
                disabled={!canLoad}
                onChange={(event) => setFilterMemberStatus(event.target.value)}
              >
                <option value="">All Status</option>
                {MEMBER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <div className="cg-filter-actions">
              <button
                type="button"
                className="cg-view-btn"
                onClick={applyFilters}
                disabled={!canLoad}
              >
                View
              </button>
            </div>
          </div>
          <div className="cg-list-header-right">
            <div className={`cg-list-search${searchOpen ? ' is-open' : ''}`}>
              <button
                type="button"
                className="cg-list-icon-btn"
                title="Search"
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((open) => !open)}
              >
                <Search size={16} />
              </button>
              {searchOpen ? (
                <input
                  className="cg-list-search-input"
                  value={search}
                  disabled={!canLoad}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name, code, ticket, mobile"
                  aria-label="Search subscribers"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            <div className="lv-toggle" role="group" aria-label="Change view">
              <button
                type="button"
                className={`lv-toggle-btn${viewMode === 'table' ? ' is-active' : ''}`}
                aria-pressed={viewMode === 'table'}
                title="Table view"
                onClick={() => changeViewMode('table')}
              >
                <List size={15} />
                <span>Table</span>
              </button>
              <button
                type="button"
                className={`lv-toggle-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                onClick={() => changeViewMode('grid')}
              >
                <LayoutGrid size={15} />
                <span>Grid</span>
              </button>
            </div>
            <button
              type="button"
              className="lv-head-btn"
              onClick={exportCsv}
              disabled={!records.length}
              title="Export Excel (CSV)"
            >
              <Download size={15} />
              <span>Export</span>
            </button>
            {canAdd ? (
            <button
              type="button"
              className="cg-list-add-btn"
              disabled={!selectedGroupId}
              title={selectedGroupId ? 'Add Subscriber' : 'Select a chit group first'}
              onClick={() =>
                navigate(`${LIST_PATH}/add?groupId=${encodeURIComponent(selectedGroupId)}`)
              }
            >
              <Plus size={16} />
              Add Subscriber
            </button>
            ) : null}
          </div>
        </header>

        <div className="subscriber-list-summary">
          {summaryLoading ? (
            <span className="lv-summary-hint">Loading group summary…</span>
          ) : groupSummary ? (
            <dl className="lv-summary">
              {summaryCards.map((card) => (
                <div key={card.label}>
                  <dt>{card.label}</dt>
                  <dd title={card.value}>
                    {card.status && card.value !== '—' ? (
                      <span className={`enr-status ${statusClass(card.value)}`}>{card.value}</span>
                    ) : (
                      card.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <span className="lv-summary-hint">
              Choose a chit group to view enrollment capacity and subscribers.
            </span>
          )}
        </div>

        <div className="subscriber-list-filters">
          <label className="cg-filter-field">
            <span>Branch</span>
            <select
              value={filterBranchId}
              disabled={!canLoad}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">All</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Agent</span>
            <select
              value={filterAgentId}
              disabled={!canLoad}
              onChange={(event) => setFilterAgentId(event.target.value)}
            >
              <option value="">All</option>
              {agents.map((agent) => (
                <option key={agent.agentId} value={String(agent.agentId)}>
                  {agent.agentName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>KYC Status</span>
            <select
              value={filterKycStatus}
              disabled={!canLoad}
              onChange={(event) => setFilterKycStatus(event.target.value)}
            >
              <option value="">All</option>
              {KYC_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Guarantor</span>
            <select
              value={filterGuarantorStatus}
              disabled={!canLoad}
              onChange={(event) => setFilterGuarantorStatus(event.target.value)}
            >
              <option value="">All</option>
              {GUARANTOR_VERIFICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Enrolled From</span>
            <input
              type="date"
              value={filterDateFrom}
              disabled={!canLoad}
              onChange={(event) => setFilterDateFrom(event.target.value)}
            />
          </label>
          <label className="cg-filter-field">
            <span>Enrolled To</span>
            <input
              type="date"
              value={filterDateTo}
              disabled={!canLoad}
              onChange={(event) => setFilterDateTo(event.target.value)}
            />
          </label>
        </div>

        {error && <div className="alert alert-danger py-2 mx-2 my-2">{error}</div>}

        {viewMode === 'grid' ? (
          <div className="lv-grid-wrap">
            {loading ? (
              <div className="lv-grid-state">
                <LoadingSpinner label="Loading subscribers…" size="sm" />
              </div>
            ) : !canLoad || records.length === 0 ? (
              <div className="lv-grid-state">{emptyMessage}</div>
            ) : (
              <div className="lv-grid">
                {records.map((record) => (
                  <article key={record.groupMemberId} className="lv-card">
                    <header className="lv-card-head">
                      <div className="lv-card-avatar" aria-hidden="true">
                        {initials(record.memberName)}
                      </div>
                      <div className="lv-card-title-wrap">
                        <h3 className="lv-card-title">{record.memberName || '—'}</h3>
                        <span className="lv-card-sub">
                          {record.memberCode || '—'}
                          {record.ticketNumber ? ` · Ticket ${record.ticketNumber}` : ''}
                        </span>
                      </div>
                      <span className={`enr-status ${statusClass(String(record.memberStatus))}`}>
                        {record.memberStatus || '—'}
                      </span>
                    </header>

                    <div className="lv-card-amount">
                      <span>Subscription</span>
                      <strong>{money(record.subscriptionAmount)}</strong>
                    </div>

                    <dl className="lv-card-meta">
                      <div>
                        <dt>
                          <Phone size={13} /> Mobile
                        </dt>
                        <dd>{record.mobileNumber || '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <Calendar size={13} /> Enrolled
                        </dt>
                        <dd>{formatDate(record.enrollmentDate)}</dd>
                      </div>
                      <div>
                        <dt>
                          <ShieldCheck size={13} /> KYC
                        </dt>
                        <dd>
                          <span className={`enr-status ${statusClass(String(record.kycStatus))}`}>
                            {record.kycStatus || '—'}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <Wallet size={13} /> Paid Inst.
                        </dt>
                        <dd>{record.paidInstallments ?? 0}</dd>
                      </div>
                      <div>
                        <dt>
                          <IndianRupee size={13} /> Due
                        </dt>
                        <dd>{money(record.dueAmount)}</dd>
                      </div>
                      <div>
                        <dt>
                          <UserCog size={13} /> Agent
                        </dt>
                        <dd>{record.agentName || '—'}</dd>
                      </div>
                      <div className="lv-card-meta-wide">
                        <dt>
                          <Users size={13} /> Guarantor
                        </dt>
                        <dd>{record.guarantorName || '—'}</dd>
                      </div>
                    </dl>

                    <footer className="lv-card-actions">{actionButtons(record, 'grid')}</footer>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="cg-table-wrap lv-table-wrap">
            <table className="cg-table cg-table--legacy lv-table enr-table">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th className="is-center">View</th>
                  {canEdit ? <th className="is-center">Edit</th> : null}
                  {canEdit ? <th className="is-center">Ticket</th> : null}
                  {canEdit ? <th className="is-center">Agent</th> : null}
                  {canEdit ? <th className="is-center">Guarantor</th> : null}
                  {canEdit ? <th className="is-center">KYC</th> : null}
                  {canEdit ? <th className="is-center">Approve</th> : null}
                  {canCancel ? <th className="is-center">Withdraw</th> : null}
                  <th>Ticket</th>
                  <th>Subscriber</th>
                  <th>Mobile</th>
                  <th className="is-end">Subscription</th>
                  <th>Enrolled</th>
                  <th>Agent</th>
                  <th>Guarantor</th>
                  <th>KYC</th>
                  <th className="is-center">Paid Inst.</th>
                  <th className="is-end">Due</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr className="cg-table-msg-row">
                    <td colSpan={20} className="cg-table-state">
                      <LoadingSpinner label="Loading subscribers…" size="sm" />
                    </td>
                  </tr>
                ) : !canLoad || records.length === 0 ? (
                  <tr className="cg-table-msg-row">
                    <td colSpan={20} className="cg-table-state">
                      {emptyMessage}
                    </td>
                  </tr>
                ) : (
                  records.map((record, index) => {
                    const busy = actionBusy === record.groupMemberId;
                    const withdrawn = record.memberStatus === 'Withdrawn';
                    const approveDisabled =
                      busy ||
                      withdrawn ||
                      record.approvalStatus === 'Approved' ||
                      record.memberStatus === 'Active';
                    return (
                      <tr key={record.groupMemberId} className="cg-table-row">
                        <td className="is-center">{(page - 1) * pageSize + index + 1}</td>
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-view"
                            title="View"
                            aria-label={`View ${record.memberName || record.memberCode || 'subscriber'}`}
                            onClick={() => navigate(`${LIST_PATH}/${record.groupMemberId}/view`)}
                          >
                            <Eye size={14} />
                          </button>
                        </td>
                        {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Edit"
                            aria-label={`Edit ${record.memberName || record.memberCode || 'subscriber'}`}
                            disabled={withdrawn}
                            onClick={() => navigate(`${LIST_PATH}/${record.groupMemberId}/edit`)}
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                        ) : null}
                        {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Assign Ticket"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'assignTicket')}
                          >
                            <Ticket size={14} />
                          </button>
                        </td>
                        ) : null}
                        {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Change Agent"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'changeAgent')}
                          >
                            <UserCog size={14} />
                          </button>
                        </td>
                        ) : null}
                        {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Update Guarantor"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'updateGuarantor')}
                          >
                            <Users size={14} />
                          </button>
                        </td>
                        ) : null}
                        {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Verify KYC"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'verifyKyc')}
                          >
                            <ShieldCheck size={14} />
                          </button>
                        </td>
                        ) : null}
                        {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Approve Enrollment"
                            disabled={approveDisabled}
                            onClick={() => void runRowAction(record, 'approve')}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        </td>
                        ) : null}
                        {canCancel ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-close"
                            title="Withdraw"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'withdraw')}
                          >
                            <UserMinus size={14} />
                          </button>
                        </td>
                        ) : null}
                        <td className="fw-semibold">{record.ticketNumber || '—'}</td>
                        <td>
                          <div className="enr-stack">
                            <span className="enr-stack-title">{record.memberName || '—'}</span>
                            <span className="enr-stack-sub">{record.memberCode || '—'}</span>
                          </div>
                        </td>
                        <td className="is-nowrap">{record.mobileNumber || '—'}</td>
                        <td className="is-end cg-amount">{money(record.subscriptionAmount)}</td>
                        <td className="is-nowrap">{formatDate(record.enrollmentDate)}</td>
                        <td>{record.agentName || '—'}</td>
                        <td>{record.guarantorName || '—'}</td>
                        <td>
                          <span className={`enr-status ${statusClass(String(record.kycStatus))}`}>
                            {record.kycStatus || '—'}
                          </span>
                        </td>
                        <td className="is-center">{record.paidInstallments ?? 0}</td>
                        <td className="is-end cg-amount">{money(record.dueAmount)}</td>
                        <td>
                          <span
                            className={`enr-status ${statusClass(String(record.memberStatus))}`}
                          >
                            {record.memberStatus || '—'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing Page {safePage} of {totalPages} Pages
          </div>

          <div className="cg-footer-controls">
            <label className="cg-per-page">
              <span>Per page</span>
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <div className="cg-pager">
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage(1)}
                title="First page"
              >
                <ChevronFirst size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                title="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                title="Next page"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage(totalPages)}
                title="Last page"
              >
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
