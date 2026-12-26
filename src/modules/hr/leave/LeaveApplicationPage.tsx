/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the leave application page for the hr leave.
 */
import { CalendarPlus, List, RotateCcw, Send } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { LoadingSpinner, PageHeader, showNotification } from '../../../components/ui';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  leaveApi,
  type ApplicationPayload,
  type LeaveBalance,
  type LeaveEmployee,
  type LeaveType,
} from '../../../services/leaveService';
import { ReportCard, ReportStat } from '../../reports/enrollments/reportShared';
import { dayCount, employeeLabel, LEAVE_APPLICATION_LIST, localToday } from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the daysBetween type.
*/
const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000) + 1;

/*
 * This function is used to define the blank type.
*/
const blank = (): ApplicationPayload => ({
  userID: '',
  leaveTypeID: '',
  fromDate: localToday(),
  toDate: localToday(),
  halfDay: false,
  reason: '',
});

/*
 * This function is used to define the LeaveApplicationPage type.
*/
export default function LeaveApplicationPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [params] = useSearchParams();
  const editId = Number(params.get('id')) || null;
  const canSave = can('/hr/leave-management/leave-application', editId ? 'edit' : 'add');
  const [employees, setEmployees] = useState<LeaveEmployee[]>([]);
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [form, setForm] = useState<ApplicationPayload>(blank());
  const [balance, setBalance] = useState<LeaveBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const lookups = await leaveApi.lookups();
        if (!alive) return;
        setEmployees(lookups.employees);
        setTypes(lookups.leaveTypes);
        if (editId) {
          const app = await leaveApi.application(editId);
          if (!alive) return;
          if (app.status !== 'Pending') {
            setError('Only pending applications can be edited.');
          }
          setForm({
            userID: app.userID,
            leaveTypeID: app.leaveTypeID,
            fromDate: app.fromDate,
            toDate: app.toDate,
            halfDay: app.halfDay,
            reason: app.reason ?? '',
          });
        }
      } catch (err: unknown) {
        if (alive) setError(getApiMessage(err, 'Unable to load the form.'));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [editId]);

  useEffect(() => {
    if (!form.userID || !form.leaveTypeID || !form.fromDate) {
      setBalance(null);
      return;
    }
    leaveApi
      .balance({
        userId: Number(form.userID),
        leaveTypeId: Number(form.leaveTypeID),
        year: Number(form.fromDate.slice(0, 4)),
        excludeId: editId ?? undefined,
      })
      .then(setBalance)
      .catch(() => setBalance(null));
  }, [form.userID, form.leaveTypeID, form.fromDate, editId]);

  const set = <K extends keyof ApplicationPayload>(key: K, value: ApplicationPayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const days = useMemo(() => {
    if (!form.fromDate || !form.toDate || form.toDate < form.fromDate) return 0;
    return form.halfDay ? 0.5 : daysBetween(form.fromDate, form.toDate);
  }, [form.fromDate, form.toDate, form.halfDay]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.userID) return setError('Choose an employee.');
    if (!form.leaveTypeID) return setError('Choose a leave type.');
    if (!form.fromDate || !form.toDate) return setError('Select the leave dates.');
    if (form.toDate < form.fromDate) return setError('"To" date cannot be before "From" date.');
    if (!form.reason.trim()) return setError('Reason is required.');
    setSaving(true);
    try {
      if (editId) await leaveApi.updateApplication(editId, form);
      else await leaveApi.createApplication(form);
      showNotification('Leave application', editId ? 'Application updated.' : 'Application submitted for approval.', 'success');
      navigate(LEAVE_APPLICATION_LIST);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save the leave application.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title={editId ? 'Edit Leave Application' : 'Leave Application'}
        description="Apply leave on behalf of an employee. HR approves it from Leave Approval."
        icon={CalendarPlus}
        actions={
          <>
            <EntryUniqueCode
              entity="leaveApplication"
              label="Application Code"
              recordId={editId}
            />
            <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(LEAVE_APPLICATION_LIST)}>
              <List size={15} />
              Application List
            </button>
          </>
        }
      />
      <ReportCard title="Leave Details" icon={CalendarPlus}>
        {loading ? (
          <LoadingSpinner label="Loading…" />
        ) : (
          <form onSubmit={submit} noValidate>
            {error ? <div className="alert alert-danger py-2">{error}</div> : null}
            <div className="row g-3">
              <div className="col-md-6 col-12">
                <label className="form-label" htmlFor="la-emp">Employee <span className="text-danger">*</span></label>
                <select id="la-emp" className="form-select" value={form.userID} disabled={Boolean(editId)} onChange={(e) => set('userID', e.target.value ? Number(e.target.value) : '')}>
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee.userID} value={employee.userID}>
                      {employeeLabel(employee)}{employee.department ? ` — ${employee.department}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6 col-12">
                <label className="form-label" htmlFor="la-type">Leave Type <span className="text-danger">*</span></label>
                <select id="la-type" className="form-select" value={form.leaveTypeID} onChange={(e) => set('leaveTypeID', e.target.value ? Number(e.target.value) : '')}>
                  <option value="">Select leave type</option>
                  {types.map((type) => (
                    <option key={type.leaveTypeID} value={type.leaveTypeID}>
                      {type.leaveName} ({type.leaveCode}){type.isPaid ? '' : ' — unpaid'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-3 col-6">
                <label className="form-label" htmlFor="la-from">From <span className="text-danger">*</span></label>
                <input id="la-from" type="date" className="form-control" value={form.fromDate} onChange={(e) => setForm((prev) => ({ ...prev, fromDate: e.target.value, toDate: prev.toDate < e.target.value ? e.target.value : prev.toDate }))} />
              </div>
              <div className="col-md-3 col-6">
                <label className="form-label" htmlFor="la-to">To <span className="text-danger">*</span></label>
                <input id="la-to" type="date" className="form-control" min={form.fromDate} value={form.toDate} disabled={form.halfDay} onChange={(e) => set('toDate', e.target.value)} />
              </div>
              <div className="col-md-3 col-6">
                <label className="form-label" htmlFor="la-half">Duration</label>
                <select id="la-half" className="form-select" value={form.halfDay ? '1' : '0'} onChange={(e) => setForm((prev) => ({ ...prev, halfDay: e.target.value === '1', toDate: e.target.value === '1' ? prev.fromDate : prev.toDate }))}>
                  <option value="0">Full day(s)</option>
                  <option value="1">Half day</option>
                </select>
              </div>
              <div className="col-md-3 col-6">
                <label className="form-label">Total Days</label>
                <div className="hr-readonly">{dayCount(days)} day(s)</div>
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="la-reason">Reason <span className="text-danger">*</span></label>
                <textarea id="la-reason" className="form-control" rows={2} maxLength={500} value={form.reason} onChange={(e) => set('reason', e.target.value)} placeholder="Reason for the leave" />
              </div>
            </div>

            {balance ? (
              <div className="rpt-stats hr-balance">
                <ReportStat label={`Quota ${balance.year}`} value={balance.quota > 0 ? `${dayCount(balance.quota)} days` : 'Unlimited'} tone="primary" />
                <ReportStat label="Taken (approved)" value={`${dayCount(balance.taken)} days`} tone="success" />
                <ReportStat label="Pending approval" value={`${dayCount(balance.pending)} days`} tone="warning" />
                <ReportStat label="Balance" value={balance.balance === null ? '—' : `${dayCount(balance.balance)} days`} />
              </div>
            ) : null}

            <div className="sec-form-actions">
              {!editId ? (
                <button type="button" className="btn btn-light rpt-btn" onClick={() => { setForm(blank()); setError(null); }}>
                  <RotateCcw size={15} />
                  Reset
                </button>
              ) : null}
              {canSave ? (
              <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={saving}>
                {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Send size={15} />}
                {editId ? 'Update Application' : 'Submit Application'}
              </button>
              ) : null}
            </div>
          </form>
        )}
      </ReportCard>
    </div>
  );
}
