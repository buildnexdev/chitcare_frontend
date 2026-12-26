/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the leave applications view for the hr leave.
 */
import { Check, ClipboardCheck, Eye, FilePlus2, Pencil, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { leaveApi, LEAVE_STATUSES, type LeaveApplication, type LeaveStatus } from '../../../services/leaveService';
import { ReportCard, ReportDetails, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecurityModal, SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import {
  BranchDepartmentFilters,
  dayCount,
  EmployeeCell,
  formatDate,
  LEAVE_APPLICATION,
  StatusPill,
  useAttendanceLookups,
} from '../hrShared';
import { useListPermissions } from '../../../permissions/useListPermissions';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the Mode type.
*/
type Mode = 'list' | 'approval';

/*
 * This function is used to define the dateRange type.
*/
const dateRange = (app: LeaveApplication) =>
  app.fromDate === app.toDate ? formatDate(app.fromDate) : `${formatDate(app.fromDate)} → ${formatDate(app.toDate)}`;

/*
 * This function is used to define the LeaveApplicationsView type.
*/
export default function LeaveApplicationsView({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const { branches, departments } = useAttendanceLookups();
  const isApproval = mode === 'approval';
  const listPermissions = useListPermissions('/hr/leave-management/leave-application-list', LEAVE_APPLICATION);
  const approvalPermissions = useListPermissions('/hr/leave-management/leave-approval');
  const canAdd = listPermissions.canAdd;
  const canEdit = listPermissions.canEdit;
  const canCancel = listPermissions.canCancel;
  const canApprove = approvalPermissions.canEdit;

  const [status, setStatus] = useState<'' | LeaveStatus>(isApproval ? 'Pending' : '');
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<LeaveApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<LeaveStatus, number> | null>(null);
  const [allTotal, setAllTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<LeaveApplication | null>(null);
  const [deciding, setDeciding] = useState<{ app: LeaveApplication; decision: 'Approved' | 'Rejected' } | null>(null);
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await leaveApi.applications({
        status,
        branchId,
        department,
        from,
        to,
        search: applied,
        page,
        pageSize,
      });
      setRows(result.data);
      setTotal(result.total);
      setCounts(result.counts);
      setAllTotal(result.allTotal);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load leave applications.'));
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [status, branchId, department, from, to, applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async (app: LeaveApplication) => {
    if (!window.confirm(`Cancel ${app.fullName ?? 'this'} leave application?`)) return;
    try {
      await leaveApi.cancelApplication(app.leaveApplicationID);
      showNotification('Leave application', 'Application cancelled.', 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Cancel failed', getApiMessage(err, 'Unable to cancel the application.'), 'danger');
    }
  };

  const openDecision = (app: LeaveApplication, decision: 'Approved' | 'Rejected') => {
    setDeciding({ app, decision });
    setRemarks('');
    setRemarksError(null);
  };

  const confirmDecision = async () => {
    if (!deciding) return;
    if (deciding.decision === 'Rejected' && !remarks.trim()) {
      setRemarksError('A reason is required when rejecting.');
      return;
    }
    setBusy(true);
    try {
      await leaveApi.decide(deciding.app.leaveApplicationID, deciding.decision, remarks.trim());
      showNotification(
        'Leave application',
        `Application ${deciding.decision === 'Approved' ? 'approved' : 'rejected'}.`,
        deciding.decision === 'Approved' ? 'success' : 'warning'
      );
      setDeciding(null);
      await load();
    } catch (err: unknown) {
      setRemarksError(getApiMessage(err, 'Unable to save the decision.'));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setStatus(isApproval ? 'Pending' : '');
    setBranchId('');
    setDepartment('');
    setFrom('');
    setTo('');
    setSearch('');
    setApplied('');
    setPage(1);
  };

  const chip = (value: '' | LeaveStatus, label: string, count: number | undefined) => (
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
        title={isApproval ? 'Leave Approval' : 'Leave Application List'}
        description={
          isApproval
            ? 'Review pending leave requests. Approved leave is marked on the attendance sheet automatically.'
            : 'Every leave application with its current approval status.'
        }
        icon={isApproval ? ClipboardCheck : FilePlus2}
        actions={
          !isApproval && canAdd ? (
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(LEAVE_APPLICATION)}>
              <FilePlus2 size={15} />
              New Application
            </button>
          ) : undefined
        }
      />

      <ReportCard title={isApproval ? 'Applications' : 'Leave Applications'} subtitle={`${total} record(s)`} icon={FilePlus2}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="att-chips" role="radiogroup" aria-label="Filter by status">
          {chip('', 'All', counts ? allTotal : undefined)}
          {LEAVE_STATUSES.map((item) => chip(item, item, counts?.[item]))}
        </div>

        <div className="row g-2 align-items-end hr-filters">
          <BranchDepartmentFilters
            branches={branches}
            departments={departments}
            branchId={branchId}
            department={department}
            onBranch={(value) => { setBranchId(value); setPage(1); }}
            onDepartment={(value) => { setDepartment(value); setPage(1); }}
          />
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="lal-from">From</label>
            <input id="lal-from" type="date" className="form-control" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          </div>
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="lal-to">To</label>
            <input id="lal-to" type="date" className="form-control" min={from} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          </div>
          <div className="col-xl-3 col-md-6 col-12">
            <label className="form-label">Search</label>
            <SecuritySearch value={search} placeholder="Employee name or code…" onChange={setSearch} onSubmit={() => { setPage(1); setApplied(search.trim()); }} />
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
                <th>S.No</th>
                <th>Employee</th>
                <th>Leave Type</th>
                <th>Dates</th>
                <th className="text-end">Days</th>
                <th>Reason</th>
                <th>Applied On</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={9} loading={loading} empty={rows.length === 0} emptyText={isApproval ? 'No applications match. Nothing waiting for approval.' : 'No leave applications found.'} />
              {!loading
                ? rows.map((app, index) => (
                    <tr key={app.leaveApplicationID}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td><EmployeeCell fullName={app.fullName} employeeCode={app.employeeCode} userID={app.userID} sub={app.department} /></td>
                      <td>
                        {app.leaveName}
                        <span className="sec-sub">{app.isPaid ? 'Paid' : 'Unpaid'}</span>
                      </td>
                      <td>{dateRange(app)}{app.halfDay ? <span className="sec-sub">Half day</span> : null}</td>
                      <td className="text-end">{dayCount(app.days)}</td>
                      <td className="hr-reason" title={app.reason ?? ''}>{app.reason || '—'}</td>
                      <td>{formatDate(app.appliedOn)}</td>
                      <td className="text-center"><StatusPill status={app.status} /></td>
                      <td className="text-center">
                        <div className="sec-row-actions">
                          <button type="button" className="btn btn-outline-secondary sec-icon-btn" title="View" aria-label="View application" onClick={() => setDetail(app)}>
                            <Eye size={14} />
                          </button>
                          {app.status === 'Pending' && isApproval && canApprove ? (
                            <>
                              <button type="button" className="btn btn-outline-success sec-icon-btn" title="Approve" aria-label="Approve" onClick={() => openDecision(app, 'Approved')}>
                                <Check size={14} />
                              </button>
                              <button type="button" className="btn btn-outline-danger sec-icon-btn" title="Reject" aria-label="Reject" onClick={() => openDecision(app, 'Rejected')}>
                                <X size={14} />
                              </button>
                            </>
                          ) : null}
                          {app.status === 'Pending' && !isApproval ? (
                            <>
                              {canEdit ? (
                              <button type="button" className="btn btn-outline-primary sec-icon-btn" title="Edit" aria-label="Edit" onClick={() => navigate(`${LEAVE_APPLICATION}?id=${app.leaveApplicationID}`)}>
                                <Pencil size={14} />
                              </button>
                              ) : null}
                              {canCancel ? (
                              <button type="button" className="btn btn-outline-danger sec-icon-btn" title="Cancel" aria-label="Cancel" onClick={() => void cancel(app)}>
                                <X size={14} />
                              </button>
                              ) : null}
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
        <SecurityPager page={page} pageSize={pageSize} total={total} loading={loading} onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(1); }} />
      </ReportCard>

      {detail ? (
        <SecurityModal title="Leave Application" onClose={() => setDetail(null)}>
          <ReportDetails
            items={[
              ['Employee', `${detail.fullName ?? '—'} (${detail.employeeCode ?? `ID-${detail.userID}`})`],
              ['Branch / Department', `${detail.branchName ?? '—'} / ${detail.department ?? '—'}`],
              ['Leave type', `${detail.leaveName} (${detail.isPaid ? 'Paid' : 'Unpaid'})`],
              ['Dates', `${dateRange(detail)}${detail.halfDay ? ' (half day)' : ''}`],
              ['Days', dayCount(detail.days)],
              ['Reason', detail.reason || '—'],
              ['Status', <StatusPill key="s" status={detail.status} />],
              ['Decided by', detail.decidedByName ? `${detail.decidedByName} on ${formatDate(detail.decidedAt)}` : '—'],
              ['Remarks', detail.decisionRemarks || '—'],
            ]}
          />
        </SecurityModal>
      ) : null}

      {deciding ? (
        <SecurityModal title={deciding.decision === 'Approved' ? 'Approve Leave' : 'Reject Leave'} onClose={() => (busy ? undefined : setDeciding(null))}>
          <p className="mb-2">
            <strong>{deciding.app.fullName}</strong> · {deciding.app.leaveName} · {dateRange(deciding.app)} ({dayCount(deciding.app.days)} day(s))
          </p>
          {remarksError ? <div className="alert alert-danger py-2">{remarksError}</div> : null}
          <label className="form-label" htmlFor="ld-remarks">
            Remarks{deciding.decision === 'Rejected' ? <span className="text-danger"> *</span> : ' (optional)'}
          </label>
          <textarea id="ld-remarks" className="form-control" rows={3} maxLength={255} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          <div className="sec-form-actions">
            <button type="button" className="btn btn-light rpt-btn" disabled={busy} onClick={() => setDeciding(null)}>Close</button>
            <button type="button" className={`btn rpt-btn ${deciding.decision === 'Approved' ? 'btn-success' : 'btn-danger'}`} disabled={busy} onClick={() => void confirmDecision()}>
              {busy ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : deciding.decision === 'Approved' ? <Check size={15} /> : <X size={15} />}
              {deciding.decision === 'Approved' ? 'Approve' : 'Reject'}
            </button>
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
