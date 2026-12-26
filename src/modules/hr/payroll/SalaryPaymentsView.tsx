/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the salary payments view for the hr payroll.
 */
import { Banknote, Receipt, RotateCcw, Search, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { PAYMENT_MODES, payrollApi, type PaymentsResult, type SalaryLine } from '../../../services/payrollService';
import { ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecurityModal, SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import {
  BranchDepartmentFilters,
  EmployeeCell,
  ExportButtons,
  formatDate,
  localToday,
  money,
  monthLabel,
  PAYSLIP,
  runExport,
  StatusPill,
  useAttendanceLookups,
} from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the Mode type.
*/
type Mode = 'pay' | 'list';

/*
 * This function is used to define the StatusFilter type.
*/
type StatusFilter = '' | 'Paid' | 'Unpaid';

/*
 * This function is used to define the SalaryPaymentsView type.
*/
export default function SalaryPaymentsView({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canSave = can('/hr/payroll/salary-payment', 'add') || can('/hr/payroll/salary-payment', 'edit');
  const { branches, departments } = useAttendanceLookups();
  const isPay = mode === 'pay';

  const [status, setStatus] = useState<StatusFilter>(isPay ? 'Unpaid' : 'Paid');
  const [month, setMonth] = useState('');
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [result, setResult] = useState<PaymentsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const [paying, setPaying] = useState(false);
  const [paidOn, setPaidOn] = useState(localToday());
  const [paymentMode, setPaymentMode] = useState<string>('Bank Transfer');
  const [reference, setReference] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filters = useMemo(
    () => ({ paymentStatus: status, month, branchId, department, search: applied }),
    [status, month, branchId, department, applied]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await payrollApi.payments({ ...filters, page, pageSize }));
      setSelected(new Set());
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load salary payments.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [filters, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = result?.data ?? [];
  const summary = result?.summary;
  const selectable = rows.filter((row) => (isPay ? row.paymentStatus === 'Unpaid' : row.paymentStatus === 'Paid'));
  const allSelected = selectable.length > 0 && selectable.every((row) => selected.has(row.lineID));
  const selectedRows = rows.filter((row) => selected.has(row.lineID));
  const selectedAmount = selectedRows.reduce((sum, row) => sum + row.netSalary, 0);

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(selectable.map((row) => row.lineID)));

  const openPay = () => {
    setPaidOn(localToday());
    setPaymentMode('Bank Transfer');
    setReference('');
    setModalError(null);
    setPaying(true);
  };

  const confirmPay = async () => {
    setModalError(null);
    if (!paidOn) return setModalError('Select the payment date.');
    if (paidOn > localToday()) return setModalError('Payment date cannot be in the future.');
    if (paymentMode !== 'Cash' && !reference.trim()) return setModalError('Enter the transaction / cheque reference.');
    setBusy(true);
    try {
      await payrollApi.pay({ lineIDs: [...selected], paidOn, paymentMode, paymentReference: reference.trim() });
      showNotification('Salary payment', `${selected.size} salary payment(s) recorded.`, 'success');
      setPaying(false);
      await load();
    } catch (err: unknown) {
      setModalError(getApiMessage(err, 'Unable to record the payment.'));
    } finally {
      setBusy(false);
    }
  };

  const revert = async () => {
    if (!window.confirm(`Reverse ${selected.size} payment(s)? They will return to Unpaid.`)) return;
    try {
      await payrollApi.revert([...selected]);
      showNotification('Salary payment', 'Payment(s) reversed.', 'warning');
      await load();
    } catch (err: unknown) {
      showNotification('Reverse failed', getApiMessage(err, 'Unable to reverse the payment.'), 'danger');
    }
  };

  const exportList = async (kind: 'pdf' | 'excel') => {
    try {
      const all = await payrollApi.payments({ ...filters, page: 1, pageSize: 200 });
      runExport(kind, {
        title: 'Salary Payment List',
        fileName: 'salary-payments',
        orientation: 'landscape',
        meta: [
          ['Month', month ? monthLabel(month) : 'All months'],
          ['Status', status || 'All'],
          ['Records', String(all.total)],
          ['Net amount', money(all.data.reduce((sum, row) => sum + row.netSalary, 0))],
        ],
        columns: [
          { header: 'S.No' },
          { header: 'Month' },
          { header: 'Employee' },
          { header: 'Gross', align: 'right' },
          { header: 'Deductions', align: 'right' },
          { header: 'Net', align: 'right' },
          { header: 'Status' },
          { header: 'Paid On' },
          { header: 'Mode' },
          { header: 'Reference' },
        ],
        rows: all.data.map((row, index) => [
          index + 1,
          monthLabel(row.payMonth),
          `${row.employeeCode ? `${row.employeeCode} ` : ''}${row.fullName ?? ''}`.trim(),
          money(row.grossSalary),
          money(row.totalDeductions),
          money(row.netSalary),
          row.paymentStatus,
          row.paidOn ? formatDate(row.paidOn) : '',
          row.paymentMode ?? '',
          row.paymentReference ?? '',
        ]),
      });
    } catch (err: unknown) {
      showNotification('Export failed', getApiMessage(err, 'Unable to export the payments.'), 'danger');
    }
  };

  const reset = () => {
    setStatus(isPay ? 'Unpaid' : 'Paid');
    setMonth('');
    setBranchId('');
    setDepartment('');
    setSearch('');
    setApplied('');
    setPage(1);
  };

  const chip = (value: StatusFilter, label: string, count: number | undefined) => (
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

  const showCheckbox = (row: SalaryLine) => (isPay ? row.paymentStatus === 'Unpaid' : row.paymentStatus === 'Paid');

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title={isPay ? 'Salary Payment' : 'Salary Payment List'}
        description={isPay ? 'Record payment of processed salaries.' : 'History of salary payments with mode and reference.'}
        icon={isPay ? Wallet : Banknote}
        actions={!isPay ? <ExportButtons disabled={!result || result.total === 0} onExport={(kind) => void exportList(kind)} /> : undefined}
      />
      <ReportCard title={isPay ? 'Pending Salaries' : 'Payments'} subtitle={`${result?.total ?? 0} record(s)`} icon={isPay ? Wallet : Banknote}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {summary ? (
          <div className="rpt-stats">
            <ReportStat label={`Unpaid (${summary.unpaidCount})`} value={money(summary.unpaidAmount)} tone="warning" />
            <ReportStat label={`Paid (${summary.paidCount})`} value={money(summary.paidAmount)} tone="success" />
          </div>
        ) : null}
        <div className="att-chips" role="radiogroup" aria-label="Filter by payment status">
          {chip('', 'All', summary ? summary.paidCount + summary.unpaidCount : undefined)}
          {chip('Unpaid', 'Unpaid', summary?.unpaidCount)}
          {chip('Paid', 'Paid', summary?.paidCount)}
        </div>
        <div className="row g-2 align-items-end hr-filters">
          <div className="col-xl-2 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="pay-month">Month</label>
            <input id="pay-month" type="month" className="form-control" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }} />
          </div>
          <BranchDepartmentFilters
            branches={branches}
            departments={departments}
            branchId={branchId}
            department={department}
            onBranch={(value) => { setBranchId(value); setPage(1); }}
            onDepartment={(value) => { setDepartment(value); setPage(1); }}
            col="col-xl-2 col-md-4 col-sm-6"
          />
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

        {selected.size > 0 ? (
          <div className="hr-selection-bar">
            <span>
              <strong>{selected.size}</strong> selected · {money(selectedAmount)}
            </span>
            {isPay ? (
              canSave ? (
              <button type="button" className="btn btn-success rpt-btn" onClick={openPay}>
                <Wallet size={15} />
                Pay Selected
              </button>
              ) : null
            ) : (
              <button type="button" className="btn btn-outline-danger rpt-btn" onClick={() => void revert()}>
                <RotateCcw size={15} />
                Reverse Payment
              </button>
            )}
          </div>
        ) : null}

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th style={{ width: 34 }}>
                  <input type="checkbox" className="form-check-input" aria-label="Select all" checked={allSelected} disabled={selectable.length === 0} onChange={toggleAll} />
                </th>
                <th>Month</th>
                <th>Employee</th>
                <th className="text-end">Gross</th>
                <th className="text-end">Deductions</th>
                <th className="text-end">Net Salary</th>
                <th className="text-center">Status</th>
                <th>Paid On</th>
                <th>Mode / Reference</th>
                <th className="text-center">Payslip</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={11} loading={loading} empty={rows.length === 0} emptyText={isPay ? 'No pending salaries. Process salary first.' : 'No payments found.'} />
              {!loading
                ? rows.map((row, index) => (
                    <tr key={row.lineID} className={selected.has(row.lineID) ? 'is-selected' : undefined}>
                      <td className="is-center">{index + 1}</td>
                      <td>
                        {showCheckbox(row) ? (
                          <input type="checkbox" className="form-check-input" aria-label={`Select ${row.fullName ?? 'employee'}`} checked={selected.has(row.lineID)} onChange={() => toggle(row.lineID)} />
                        ) : null}
                      </td>
                      <td>{monthLabel(row.payMonth)}</td>
                      <td><EmployeeCell fullName={row.fullName} employeeCode={row.employeeCode} userID={row.userID} sub={row.department} /></td>
                      <td className="text-end">{money(row.grossSalary)}</td>
                      <td className="text-end">{money(row.totalDeductions)}</td>
                      <td className="text-end fw-semibold">{money(row.netSalary)}</td>
                      <td className="text-center"><StatusPill status={row.paymentStatus} /></td>
                      <td>{row.paidOn ? formatDate(row.paidOn) : '—'}</td>
                      <td>
                        {row.paymentMode || '—'}
                        {row.paymentReference ? <span className="sec-sub">{row.paymentReference}</span> : null}
                      </td>
                      <td className="text-center">
                        <button type="button" className="btn btn-outline-secondary sec-icon-btn" title="Open payslip" aria-label="Open payslip" onClick={() => navigate(`${PAYSLIP}?month=${row.payMonth}&userId=${row.userID}`)}>
                          <Receipt size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
        <SecurityPager page={page} pageSize={pageSize} total={result?.total ?? 0} loading={loading} onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(1); }} />
      </ReportCard>

      {paying ? (
        <SecurityModal title="Record Salary Payment" onClose={() => (busy ? undefined : setPaying(false))}>
          <p className="mb-2">
            Paying <strong>{selected.size}</strong> salary(ies), total <strong>{money(selectedAmount)}</strong>.
          </p>
          {modalError ? <div className="alert alert-danger py-2">{modalError}</div> : null}
          <div className="row g-3">
            <div className="col-6">
              <label className="form-label" htmlFor="pm-date">Payment Date</label>
              <input id="pm-date" type="date" className="form-control" max={localToday()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </div>
            <div className="col-6">
              <label className="form-label" htmlFor="pm-mode">Payment Mode</label>
              <select id="pm-mode" className="form-select" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                {PAYMENT_MODES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="pm-ref">
                Reference{paymentMode !== 'Cash' ? <span className="text-danger"> *</span> : ' (optional)'}
              </label>
              <input id="pm-ref" className="form-control" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction / cheque number" />
            </div>
          </div>
          <div className="sec-form-actions">
            <button type="button" className="btn btn-light rpt-btn" disabled={busy} onClick={() => setPaying(false)}>Close</button>
            <button type="button" className="btn btn-success rpt-btn" disabled={busy} onClick={() => void confirmPay()}>
              {busy ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Wallet size={15} />}
              Confirm Payment
            </button>
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
