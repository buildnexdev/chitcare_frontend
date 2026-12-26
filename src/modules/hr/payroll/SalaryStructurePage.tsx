/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the salary structure page for the hr payroll.
 */
import { IndianRupee, List, Save } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { LoadingSpinner, PageHeader, showNotification } from '../../../components/ui';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { getApiMessage } from '../../../services/apiEnvelope';
import { leaveApi, type LeaveEmployee } from '../../../services/leaveService';
import { PAYMENT_MODES, payrollApi, type StructurePayload } from '../../../services/payrollService';
import { ReportCard, ReportStat } from '../../reports/enrollments/reportShared';
import { employeeLabel, money, SALARY_STRUCTURE_LIST } from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

const blank: StructurePayload = {
  basicSalary: '',
  hra: '',
  allowances: '',
  pfDeduction: '',
  esiDeduction: '',
  otherDeductions: '',
  salaryPaymentMode: 'Bank Transfer',
  salaryEffectiveDate: '',
};

/*
 * This function is used to define the num type.
*/
const num = (value: number | string) => {
  const parsed = Number(value === '' ? 0 : value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const AMOUNTS: Array<{ key: keyof StructurePayload; label: string; group: 'earn' | 'deduct' }> = [
  { key: 'basicSalary', label: 'Basic Salary', group: 'earn' },
  { key: 'hra', label: 'HRA', group: 'earn' },
  { key: 'allowances', label: 'Other Allowances', group: 'earn' },
  { key: 'pfDeduction', label: 'PF Deduction', group: 'deduct' },
  { key: 'esiDeduction', label: 'ESI Deduction', group: 'deduct' },
  { key: 'otherDeductions', label: 'Other Deductions', group: 'deduct' },
];

/*
 * This function is used to define the SalaryStructurePage type.
*/
export default function SalaryStructurePage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [params, setParams] = useSearchParams();
  const userId = Number(params.get('userId')) || 0;
  const canSave = userId
    ? can('/hr/payroll/salary-structure', 'edit') || can('/hr/payroll/salary-structure', 'add')
    : can('/hr/payroll/salary-structure', 'add');
  const [employees, setEmployees] = useState<LeaveEmployee[]>([]);
  const [form, setForm] = useState<StructurePayload>(blank);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedEmployee = employees.find((employee) => employee.userID === userId);

  useEffect(() => {
    leaveApi
      .lookups()
      .then((lookups) => setEmployees(lookups.employees))
      .catch((err: unknown) => setError(getApiMessage(err, 'Unable to load employees.')));
  }, []);

  useEffect(() => {
    setError(null);
    if (!userId) {
      setForm(blank);
      return;
    }
    setLoading(true);
    payrollApi
      .structure(userId)
      .then((s) =>
        setForm({
          basicSalary: s.basicSalary || '',
          hra: s.hra || '',
          allowances: s.allowances || '',
          pfDeduction: s.pfDeduction || '',
          esiDeduction: s.esiDeduction || '',
          otherDeductions: s.otherDeductions || '',
          salaryPaymentMode: s.salaryPaymentMode || 'Bank Transfer',
          salaryEffectiveDate: s.salaryEffectiveDate ?? '',
        })
      )
      .catch((err: unknown) => setError(getApiMessage(err, 'Unable to load the salary structure.')))
      .finally(() => setLoading(false));
  }, [userId]);

  const set = (key: keyof StructurePayload, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const totals = useMemo(() => {
    const gross = num(form.basicSalary) + num(form.hra) + num(form.allowances);
    const deductions = num(form.pfDeduction) + num(form.esiDeduction) + num(form.otherDeductions);
    return { gross, deductions, net: gross - deductions };
  }, [form]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!userId) return setError('Choose an employee.');
    for (const item of AMOUNTS) {
      if (num(form[item.key]) < 0) return setError(`${item.label} cannot be negative.`);
    }
    if (totals.gross <= 0) return setError('Enter at least the basic salary.');
    if (totals.net < 0) return setError('Deductions cannot exceed the gross salary.');
    setSaving(true);
    try {
      await payrollApi.saveStructure(userId, form);
      showNotification('Salary structure', 'Salary structure saved.', 'success');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save the salary structure.'));
    } finally {
      setSaving(false);
    }
  };

  const renderGroup = (group: 'earn' | 'deduct') =>
    AMOUNTS.filter((item) => item.group === group).map((item) => (
      <div className="col-md-4 col-6" key={item.key}>
        <label className="form-label" htmlFor={`ss-${item.key}`}>{item.label}</label>
        <input id={`ss-${item.key}`} type="number" min={0} step="0.01" className="form-control text-end" disabled={!userId} value={form[item.key]} onChange={(e) => set(item.key, e.target.value)} placeholder="0.00" />
      </div>
    ));

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Salary Structure"
        description="Set the monthly pay components for an employee. Salary processing uses this structure."
        icon={IndianRupee}
        actions={
          <>
            <EntryUniqueCode label="Staff Code" value={selectedEmployee?.employeeCode} />
            <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(SALARY_STRUCTURE_LIST)}>
              <List size={15} />
              Structure List
            </button>
          </>
        }
      />
      <ReportCard title="Pay Components" subtitle="Amounts are per month." icon={IndianRupee}>
        <form onSubmit={submit} noValidate>
          {error ? <div className="alert alert-danger py-2">{error}</div> : null}
          <div className="row g-3 mb-2">
            <div className="col-md-6 col-12">
              <label className="form-label" htmlFor="ss-emp">Employee <span className="text-danger">*</span></label>
              <select id="ss-emp" className="form-select" value={userId || ''} onChange={(e) => setParams(e.target.value ? { userId: e.target.value } : {})}>
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee.userID} value={employee.userID}>
                    {employeeLabel(employee)}{employee.department ? ` — ${employee.department}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {loading ? (
            <LoadingSpinner label="Loading salary structure…" />
          ) : (
            <>
              <h6 className="hr-group-title">Earnings</h6>
              <div className="row g-3 mb-3">{renderGroup('earn')}</div>
              <h6 className="hr-group-title">Deductions</h6>
              <div className="row g-3 mb-3">{renderGroup('deduct')}</div>
              <div className="row g-3">
                <div className="col-md-4 col-6">
                  <label className="form-label" htmlFor="ss-mode">Payment Mode</label>
                  <select id="ss-mode" className="form-select" disabled={!userId} value={form.salaryPaymentMode} onChange={(e) => set('salaryPaymentMode', e.target.value)}>
                    {PAYMENT_MODES.map((mode) => (
                      <option key={mode} value={mode}>{mode}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4 col-6">
                  <label className="form-label" htmlFor="ss-eff">Effective From</label>
                  <input id="ss-eff" type="date" className="form-control" disabled={!userId} value={form.salaryEffectiveDate} onChange={(e) => set('salaryEffectiveDate', e.target.value)} />
                </div>
              </div>
              <div className="rpt-stats hr-balance">
                <ReportStat label="Gross salary" value={money(totals.gross)} tone="primary" />
                <ReportStat label="Total deductions" value={money(totals.deductions)} tone="warning" />
                <ReportStat label="Net salary" value={money(totals.net)} tone="success" />
              </div>
              <div className="sec-form-actions">
                {canSave ? (
                <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={saving || !userId}>
                  {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Save size={15} />}
                  Save Structure
                </button>
                ) : null}
              </div>
            </>
          )}
        </form>
      </ReportCard>
    </div>
  );
}
