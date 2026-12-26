/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the leave type entry page for the hr leave.
 */
import { CalendarCog, List, RotateCcw, Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import EntryUniqueCode, { useEntryUniqueCode } from '../../../components/layout/EntryUniqueCode';
import { LoadingSpinner, PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { leaveApi, type LeaveTypePayload } from '../../../services/leaveService';
import { ReportCard } from '../../reports/enrollments/reportShared';
import { LEAVE_TYPE_LIST } from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

const blank: LeaveTypePayload = {
  leaveCode: '',
  leaveName: '',
  annualQuota: '',
  isPaid: true,
  carryForward: false,
  description: '',
};

/*
 * This function is used to define the LeaveTypeEntryPage type.
*/
export default function LeaveTypeEntryPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [params] = useSearchParams();
  const editId = Number(params.get('id')) || null;
  const canSave = can('/hr/leave-management/leave-type-entry', editId ? 'edit' : 'add');
  const [form, setForm] = useState<LeaveTypePayload>(blank);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uniqueCode = useEntryUniqueCode(editId ? undefined : 'leaveType', editId ? form.leaveCode : null);

  useEffect(() => {
    if (!editId) {
      setForm(blank);
      setLoading(false);
      return;
    }
    setLoading(true);
    leaveApi
      .type(editId)
      .then((type) =>
        setForm({
          leaveCode: type.leaveCode,
          leaveName: type.leaveName,
          annualQuota: type.annualQuota,
          isPaid: type.isPaid,
          carryForward: type.carryForward,
          description: type.description ?? '',
        })
      )
      .catch((err: unknown) => setError(getApiMessage(err, 'Unable to load the leave type.')))
      .finally(() => setLoading(false));
  }, [editId]);

  useEffect(() => {
    if (editId || !uniqueCode.code) return;
    setForm((prev) => (prev.leaveCode ? prev : { ...prev, leaveCode: uniqueCode.code }));
  }, [editId, uniqueCode.code]);

  const set = <K extends keyof LeaveTypePayload>(key: K, value: LeaveTypePayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.leaveCode.trim()) return setError('Leave code is required.');
    if (!form.leaveName.trim()) return setError('Leave name is required.');
    const quota = Number(form.annualQuota === '' ? 0 : form.annualQuota);
    if (!Number.isFinite(quota) || quota < 0 || quota > 366) return setError('Annual quota must be between 0 and 366 days.');
    setSaving(true);
    try {
      const payload = { ...form, annualQuota: quota };
      if (editId) await leaveApi.updateType(editId, payload);
      else await leaveApi.createType(payload);
      showNotification('Leave type', editId ? 'Leave type updated.' : 'Leave type created.', 'success');
      navigate(LEAVE_TYPE_LIST);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save the leave type.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title={editId ? 'Edit Leave Type' : 'Leave Type Entry'}
        description="Define the kinds of leave employees can apply for and their yearly quota."
        icon={CalendarCog}
        actions={
          <>
            <EntryUniqueCode label="Leave Code" value={form.leaveCode || uniqueCode.code} />
            <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(LEAVE_TYPE_LIST)}>
              <List size={15} />
              Leave Type List
            </button>
          </>
        }
      />
      <ReportCard title="Leave Type Details" subtitle="Quota 0 means unlimited days." icon={CalendarCog}>
        {loading ? (
          <LoadingSpinner label="Loading leave type…" />
        ) : (
          <form onSubmit={submit} noValidate>
            {error ? <div className="alert alert-danger py-2">{error}</div> : null}
            <div className="row g-3">
              <div className="col-md-3 col-6">
                <label className="form-label" htmlFor="lt-code">Leave Code <span className="text-danger">*</span></label>
                <input id="lt-code" className="form-control text-uppercase" maxLength={20} value={form.leaveCode} onChange={(e) => set('leaveCode', e.target.value.toUpperCase())} placeholder="e.g. CL" />
              </div>
              <div className="col-md-5 col-12">
                <label className="form-label" htmlFor="lt-name">Leave Name <span className="text-danger">*</span></label>
                <input id="lt-name" className="form-control" maxLength={100} value={form.leaveName} onChange={(e) => set('leaveName', e.target.value)} placeholder="e.g. Casual Leave" />
              </div>
              <div className="col-md-4 col-6">
                <label className="form-label" htmlFor="lt-quota">Annual Quota (days)</label>
                <input id="lt-quota" type="number" min={0} max={366} step={0.5} className="form-control" value={form.annualQuota} onChange={(e) => set('annualQuota', e.target.value)} placeholder="0 = unlimited" />
              </div>
              <div className="col-md-4 col-6">
                <label className="form-label" htmlFor="lt-paid">Pay Type</label>
                <select id="lt-paid" className="form-select" value={form.isPaid ? '1' : '0'} onChange={(e) => set('isPaid', e.target.value === '1')}>
                  <option value="1">Paid leave</option>
                  <option value="0">Unpaid (loss of pay)</option>
                </select>
              </div>
              <div className="col-md-4 col-6">
                <label className="form-label" htmlFor="lt-carry">Carry Forward</label>
                <select id="lt-carry" className="form-select" value={form.carryForward ? '1' : '0'} onChange={(e) => set('carryForward', e.target.value === '1')}>
                  <option value="0">No</option>
                  <option value="1">Yes</option>
                </select>
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="lt-desc">Description</label>
                <input id="lt-desc" className="form-control" maxLength={255} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Optional note shown to HR" />
              </div>
            </div>
            <div className="sec-form-actions">
              {!editId ? (
                <button type="button" className="btn btn-light rpt-btn" onClick={() => { setForm(blank); setError(null); }}>
                  <RotateCcw size={15} />
                  Reset
                </button>
              ) : null}
              {canSave ? (
              <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={saving}>
                {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Save size={15} />}
                {editId ? 'Update' : 'Save'}
              </button>
              ) : null}
            </div>
          </form>
        )}
      </ReportCard>
    </div>
  );
}
