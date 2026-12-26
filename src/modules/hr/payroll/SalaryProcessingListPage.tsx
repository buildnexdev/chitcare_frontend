/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the salary processing list page for the hr payroll.
 */
import { Calculator, Eye, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { payrollApi, type ProcessingRun, type SalaryLine } from '../../../services/payrollService';
import { ReportCard, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecurityModal, SecurityPager } from '../../userAccess/securityShared';
import {
  dayCount,
  EmployeeCell,
  money,
  monthLabel,
  SALARY_PROCESSING,
  StatusPill,
  useAttendanceLookups,
} from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the SalaryProcessingListPage type.
*/
export default function SalaryProcessingListPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canAdd = can('/hr/payroll/salary-processing', 'add');
  const canDelete = can('/hr/payroll/salary-processing-list', 'delete');
  const { branches } = useAttendanceLookups();
  const [month, setMonth] = useState('');
  const [branchId, setBranchId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<ProcessingRun[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ProcessingRun | null>(null);
  const [lines, setLines] = useState<SalaryLine[]>([]);
  const [linesLoading, setLinesLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await payrollApi.runs({ month, branchId, page, pageSize });
      setRows(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load salary runs.'));
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [month, branchId, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const view = async (run: ProcessingRun) => {
    setViewing(run);
    setLines([]);
    setLinesLoading(true);
    try {
      setLines((await payrollApi.runLines(run.processingID)).data);
    } catch (err: unknown) {
      showNotification('Salary run', getApiMessage(err, 'Unable to load the salary run.'), 'danger');
    } finally {
      setLinesLoading(false);
    }
  };

  const remove = async (run: ProcessingRun) => {
    if (!window.confirm(`Delete the ${monthLabel(run.payMonth)} salary run (${run.branchName})? You can process it again afterwards.`)) return;
    try {
      await payrollApi.deleteRun(run.processingID);
      showNotification('Salary run', 'Salary run deleted.', 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Delete failed', getApiMessage(err, 'Unable to delete the salary run.'), 'danger');
    }
  };

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Salary Processing List"
        description="Salary runs already processed, with payment progress."
        icon={Calculator}
        actions={
          canAdd ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(SALARY_PROCESSING)}>
            <Plus size={15} />
            Process Salary
          </button>
          ) : null
        }
      />
      <ReportCard title="Salary Runs" subtitle={`${total} run(s)`} icon={Calculator}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-2 align-items-end hr-filters">
          <div className="col-xl-3 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="spl-month">Month</label>
            <input id="spl-month" type="month" className="form-control" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }} />
          </div>
          <div className="col-xl-3 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="spl-branch">Branch</label>
            <select id="spl-branch" className="form-select" value={branchId} onChange={(e) => { setBranchId(e.target.value); setPage(1); }}>
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>{branch.branchName}</option>
              ))}
            </select>
          </div>
          <div className="col-auto sec-filter-actions">
            <button type="button" className="btn btn-light rpt-btn" onClick={() => { setMonth(''); setBranchId(''); setPage(1); }}>Reset</button>
          </div>
        </div>
        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Month</th>
                <th>Branch</th>
                <th className="text-end">Employees</th>
                <th className="text-end">Gross</th>
                <th className="text-end">Deductions</th>
                <th className="text-end">Net</th>
                <th className="text-end">Paid</th>
                <th>Processed</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={10} loading={loading} empty={rows.length === 0} emptyText="No salary runs yet. Use Process Salary to create one." />
              {!loading
                ? rows.map((run, index) => (
                    <tr key={run.processingID}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td className="fw-semibold">{monthLabel(run.payMonth)}</td>
                      <td>{run.branchName}</td>
                      <td className="text-end">{run.employees}</td>
                      <td className="text-end">{money(run.totalGross)}</td>
                      <td className="text-end">{money(run.totalDeductions)}</td>
                      <td className="text-end fw-semibold">{money(run.totalNet)}</td>
                      <td className="text-end">{run.paidCount}/{run.employees}<span className="sec-sub">{money(run.paidAmount)}</span></td>
                      <td>{run.processedOn || '—'}<span className="sec-sub">{run.processedByName || ''}</span></td>
                      <td className="text-center">
                        <div className="sec-row-actions">
                          <button type="button" className="btn btn-outline-secondary sec-icon-btn" title="View" aria-label="View salary run" onClick={() => void view(run)}>
                            <Eye size={14} />
                          </button>
                          {canDelete ? (
                          <button type="button" className="btn btn-outline-danger sec-icon-btn" title="Delete run" aria-label="Delete salary run" disabled={run.paidCount > 0} onClick={() => void remove(run)}>
                            <Trash2 size={14} />
                          </button>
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

      {viewing ? (
        <SecurityModal title={`${monthLabel(viewing.payMonth)} — ${viewing.branchName}`} size="lg" onClose={() => setViewing(null)}>
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle text-nowrap">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Employee</th>
                  <th className="text-end">Payable days</th>
                  <th className="text-end">Gross</th>
                  <th className="text-end">Deductions</th>
                  <th className="text-end">Net</th>
                  <th className="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState colSpan={7} loading={linesLoading} empty={lines.length === 0} emptyText="No lines." />
                {!linesLoading
                  ? lines.map((line, index) => (
                      <tr key={line.lineID}>
                      <td className="is-center">{index + 1}</td>
                        <td><EmployeeCell fullName={line.fullName} employeeCode={line.employeeCode} userID={line.userID} /></td>
                        <td className="text-end">{dayCount(line.payableDays)} / {dayCount(line.workingDays)}</td>
                        <td className="text-end">{money(line.grossSalary)}</td>
                        <td className="text-end">{money(line.totalDeductions)}</td>
                        <td className="text-end fw-semibold">{money(line.netSalary)}</td>
                        <td className="text-center"><StatusPill status={line.paymentStatus} /></td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
