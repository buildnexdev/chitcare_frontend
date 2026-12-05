import {
  CheckCircle2,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Ticket,
  UserCog,
  UserMinus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import '../../styles/employee-list.css';

const LIST_PATH = '/chit-group/group-subscribers';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const statusBadgeClass = (status: string) => {
  switch (status) {
    case 'Active':
    case 'Approved':
    case 'Verified':
      return 'text-bg-success';
    case 'Withdrawn':
    case 'Rejected':
      return 'text-bg-danger';
    case 'Pending':
      return 'text-bg-warning';
    default:
      return 'text-bg-secondary';
  }
};

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

const escapeCsv = (value: string | number | null | undefined) => {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
};

export default function GroupSubscriberPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [groupSummary, setGroupSummary] = useState<GroupSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [records, setRecords] = useState<GroupSubscriberRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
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
  const pageSize = 20;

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
  }, [selectedGroupId, page, query, applied]);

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

  const runRowAction = async (
    record: GroupSubscriberRecord,
    action:
      | 'assignTicket'
      | 'changeAgent'
      | 'updateGuarantor'
      | 'verifyKyc'
      | 'approve'
      | 'withdraw'
  ) => {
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

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canLoad = Boolean(selectedGroupId);

  const summaryCards = useMemo(() => {
    if (!groupSummary) return [];
    return [
      { label: 'Group Code', value: groupSummary.groupCode || '-' },
      { label: 'Branch', value: groupSummary.branchName || '-' },
      { label: 'Chit Value', value: money(groupSummary.chitValue) },
      { label: 'Total Tickets', value: String(groupSummary.totalTickets ?? 0) },
      { label: 'Enrolled Tickets', value: String(groupSummary.enrolledTickets ?? 0) },
      { label: 'Available Tickets', value: String(groupSummary.availableTickets ?? 0) },
      { label: 'Group Status', value: groupSummary.groupStatus || '-' },
    ];
  }, [groupSummary]);

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Group Subscribers</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Enroll and manage subscribers against a chit group
          </p>
        </div>
        <div className="page-header-actions d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={exportCsv}
            disabled={!records.length}
            title="Export Excel (CSV)"
          >
            <Download size={16} className="me-1" />
            Export Excel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedGroupId}
            onClick={() =>
              navigate(`${LIST_PATH}/add?groupId=${encodeURIComponent(selectedGroupId)}`)
            }
            title="Add Subscriber"
          >
            <Plus size={16} className="me-1" />
            Add Subscriber
          </button>
        </div>
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Users size={18} className="text-primary" />
          <div>
            <h6 className="mb-0">Group Selection</h6>
            <p className="text-muted small mb-0">
              Choose a chit group to view enrollment capacity and subscribers
            </p>
          </div>
        </div>
        <div className="row g-2 align-items-end">
          <div className="col-md-6">
            <label className="form-label small mb-1">
              Chit Group <span className="text-danger">*</span>
            </label>
            <select
              className="form-select"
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
          </div>
        </div>
        {summaryLoading ? (
          <p className="text-muted small mt-3 mb-0">Loading group summary...</p>
        ) : groupSummary ? (
          <div className="row g-2 mt-3">
            {summaryCards.map((card) => (
              <div key={card.label} className="col-6 col-md-3 col-xl">
                <div className="border rounded p-2 h-100 bg-white">
                  <div className="text-muted small">{card.label}</div>
                  <div className="fw-semibold">{card.value}</div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Name, code, ticket, mobile..."
                value={search}
                disabled={!canLoad}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Agent</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Member Status</label>
            <select
              className="form-select"
              value={filterMemberStatus}
              disabled={!canLoad}
              onChange={(event) => setFilterMemberStatus(event.target.value)}
            >
              <option value="">All</option>
              {MEMBER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">KYC Status</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Guarantor Status</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Enrollment From</label>
            <input
              type="date"
              className="form-control"
              value={filterDateFrom}
              disabled={!canLoad}
              onChange={(event) => setFilterDateFrom(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Enrollment To</label>
            <input
              type="date"
              className="form-control"
              value={filterDateTo}
              disabled={!canLoad}
              onChange={(event) => setFilterDateTo(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <button
              type="button"
              className="btn btn-primary w-100"
              onClick={applyFilters}
              disabled={!canLoad}
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Ticket Number</th>
                <th>Subscriber Code</th>
                <th>Subscriber Name</th>
                <th>Mobile</th>
                <th>Subscription Amount</th>
                <th>Enrollment Date</th>
                <th>Agent</th>
                <th>Guarantor</th>
                <th>KYC Status</th>
                <th>Paid Installments</th>
                <th>Due Amount</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!canLoad ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    Select a chit group to load subscribers.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    Loading subscribers...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    No subscribers found for this group.
                  </td>
                </tr>
              ) : (
                records.map((record) => {
                  const busy = actionBusy === record.groupMemberId;
                  const withdrawn = record.memberStatus === 'Withdrawn';
                  return (
                    <tr key={record.groupMemberId}>
                      <td className="fw-semibold">{record.ticketNumber || '-'}</td>
                      <td>{record.memberCode || '-'}</td>
                      <td>{record.memberName || '-'}</td>
                      <td>{record.mobileNumber || '-'}</td>
                      <td>{money(record.subscriptionAmount)}</td>
                      <td>{formatDate(record.enrollmentDate)}</td>
                      <td>{record.agentName || '-'}</td>
                      <td>{record.guarantorName || '-'}</td>
                      <td>
                        <span className={`badge ${statusBadgeClass(String(record.kycStatus))}`}>
                          {record.kycStatus || '-'}
                        </span>
                      </td>
                      <td>{record.paidInstallments ?? 0}</td>
                      <td>{money(record.dueAmount)}</td>
                      <td>
                        <span
                          className={`badge ${statusBadgeClass(String(record.memberStatus))}`}
                        >
                          {record.memberStatus || '-'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex justify-content-end flex-wrap gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="View"
                            onClick={() =>
                              navigate(`${LIST_PATH}/${record.groupMemberId}/view`)
                            }
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            title="Edit"
                            disabled={withdrawn}
                            onClick={() =>
                              navigate(`${LIST_PATH}/${record.groupMemberId}/edit`)
                            }
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Assign Ticket"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'assignTicket')}
                          >
                            <Ticket size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Change Agent"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'changeAgent')}
                          >
                            <UserCog size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Update Guarantor"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'updateGuarantor')}
                          >
                            <Users size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Verify KYC"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'verifyKyc')}
                          >
                            <ShieldCheck size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success"
                            title="Approve Enrollment"
                            disabled={
                              busy ||
                              withdrawn ||
                              record.approvalStatus === 'Approved' ||
                              record.memberStatus === 'Active'
                            }
                            onClick={() => void runRowAction(record, 'approve')}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            title="Withdraw"
                            disabled={busy || withdrawn}
                            onClick={() => void runRowAction(record, 'withdraw')}
                          >
                            <UserMinus size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          {canLoad
            ? `Showing ${records.length} of ${total} subscribers`
            : 'Select a group to begin'}
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={!canLoad || page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={!canLoad || page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
