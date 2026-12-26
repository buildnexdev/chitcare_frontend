/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the support tickets page for the support modules.
 */
import { LifeBuoy, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { supportApi, TICKET_STATUSES, type SupportLookups, type Ticket, type TicketStatus } from '../../services/supportService';
import { ReportCard, ReportStat, ReportTableState } from '../reports/enrollments/reportShared';
import { SecurityPager, SecuritySearch } from '../userAccess/securityShared';
import { NEW_TICKET_PATH, TICKETS_PATH, TicketPriorityPill, TicketStatusPill } from './supportShared';
import '../../styles/employee-list.css';
import '../../styles/security.css';
import '../../styles/attendance.css';
import '../../styles/hr-modules.css';

/*
 * This function is used to define the SupportTicketsPage type.
*/
export default function SupportTicketsPage() {
  const navigate = useNavigate();

  /* Create the lookups */
  const [lookups, setLookups] = useState<SupportLookups | null>(null);
  const [status, setStatus] = useState<'' | TicketStatus>('');
  const [scope, setScope] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [allTotal, setAllTotal] = useState(0);
  const [counts, setCounts] = useState<Record<TicketStatus, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* Create the use effect */
  useEffect(() => {
    supportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const isStaff = lookups?.isStaff ?? false;

  /* Create the load */
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await supportApi.tickets({ status, scope, priority, category, search: applied, page, pageSize });
      setRows(result.data);
      setTotal(result.total);
      setAllTotal(result.allTotal);
      setCounts(result.counts);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load tickets.'));
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [status, scope, priority, category, applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const reset = () => {
    setStatus('');
    setScope('');
    setPriority('');
    setCategory('');
    setSearch('');
    setApplied('');
    setPage(1);
  };

  /* Create the chip */
  const chip = (value: '' | TicketStatus, label: string, count: number | undefined) => (
    <button
      key={label}
      type="button"
      role="radio"
      aria-checked={status === value}
      className={`att-chip${status === value ? ' is-on' : ''}`}
      onClick={() => {
        setStatus(value);
        setPage(1);
      }}
    >
      {label}
      {count !== undefined ? <strong>{count}</strong> : null}
    </button>
  );

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Help & Support"
        description={isStaff ? 'Support tickets raised by all users.' : 'Raise a ticket and track its progress.'}
        icon={LifeBuoy}
        actions={
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(NEW_TICKET_PATH)}>
            <Plus size={15} />
            Raise Ticket
          </button>
        }
      />
      <ReportCard title={isStaff ? 'All Tickets' : 'My Tickets'} subtitle={`${total} ticket(s)`} icon={LifeBuoy}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {counts ? (
          <div className="rpt-stats">
            <ReportStat label="Open" value={String(counts.Open)} tone="primary" />
            <ReportStat label="In progress" value={String(counts['In Progress'])} tone="warning" />
            <ReportStat label="Resolved" value={String(counts.Resolved)} tone="success" />
            <ReportStat label="Closed" value={String(counts.Closed)} />
          </div>
        ) : null}
        <div className="att-chips" role="radiogroup" aria-label="Filter by status">
          {chip('', 'All', counts ? allTotal : undefined)}
          {TICKET_STATUSES.map((item) => chip(item, item, counts?.[item]))}
        </div>
        <div className="row g-2 align-items-end hr-filters">
          {isStaff ? (
            <div className="col-xl-2 col-md-4 col-6">
              <label className="form-label" htmlFor="tk-scope">Show</label>
              <select id="tk-scope" className="form-select" value={scope} onChange={(e) => { setScope(e.target.value); setPage(1); }}>
                <option value="">All tickets</option>
                <option value="unassigned">Unassigned</option>
                <option value="assigned">Assigned to me</option>
                <option value="mine">Raised by me</option>
              </select>
            </div>
          ) : null}
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="tk-priority">Priority</label>
            <select id="tk-priority" className="form-select" value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
              <option value="">All priorities</option>
              {(lookups?.priorities ?? []).map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="col-xl-3 col-md-4 col-6">
            <label className="form-label" htmlFor="tk-category">Category</label>
            <select id="tk-category" className="form-select" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {(lookups?.categories ?? []).map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="col-xl-3 col-md-6 col-12">
            <label className="form-label">Search</label>
            <SecuritySearch value={search} placeholder="Subject, ticket no or requester…" onChange={setSearch} onSubmit={() => { setPage(1); setApplied(search.trim()); }} />
          </div>
          <div className="col-auto sec-filter-actions">
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => { setPage(1); setApplied(search.trim()); }}>
              <Search size={15} />
              Search
            </button>
            <button type="button" className="btn btn-light rpt-btn" onClick={reset}>Reset</button>
          </div>
        </div>

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th>Ticket</th>
                <th>Subject</th>
                <th>Category</th>
                <th className="text-center">Priority</th>
                <th className="text-center">Status</th>
                {isStaff ? <th>Raised By</th> : null}
                <th>Assigned To</th>
                <th>Updated</th>
                <th className="text-end">Replies</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={(isStaff ? 9 : 8) + 1} loading={loading} empty={rows.length === 0} emptyText="No tickets found. Use Raise Ticket to contact support." />
              {!loading
                ? rows.map((ticket, index) => (
                    <tr key={ticket.ticketID} className="hr-row-link" onClick={() => navigate(`${TICKETS_PATH}/${ticket.ticketID}`)}>
                      <td className="is-center">{index + 1}</td>
                      <td><span className="sec-code">{ticket.ticketNo}</span></td>
                      <td className="hr-reason fw-semibold" title={ticket.subject}>{ticket.subject}</td>
                      <td>{ticket.category}</td>
                      <td className="text-center"><TicketPriorityPill priority={ticket.priority} /></td>
                      <td className="text-center"><TicketStatusPill status={ticket.status} /></td>
                      {isStaff ? <td>{ticket.raisedByName || '—'}</td> : null}
                      <td>{ticket.assignedToName || '—'}</td>
                      <td>{ticket.updatedOn || '—'}</td>
                      <td className="text-end">{ticket.replyCount}</td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
        <SecurityPager page={page} pageSize={pageSize} total={total} loading={loading} onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(1); }} />
      </ReportCard>
    </div>
  );
}
