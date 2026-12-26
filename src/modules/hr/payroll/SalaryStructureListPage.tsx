/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the salary structure list page for the hr payroll.
 */
import { IndianRupee, Pencil, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { payrollApi, type SalaryStructure } from '../../../services/payrollService';
import { ReportCard, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import {
  BranchDepartmentFilters,
  EmployeeCell,
  money,
  SALARY_STRUCTURE,
  StatusPill,
  useAttendanceLookups,
} from '../hrShared';
import { useListPermissions } from '../../../permissions/useListPermissions';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the Filter type.
*/
type Filter = '' | 'Configured' | 'Not configured';

/*
 * This function is used to define the SalaryStructureListPage type.
*/
export default function SalaryStructureListPage() {
  const navigate = useNavigate();
  const { canAdd, canEdit } = useListPermissions('/hr/payroll/salary-structure-list', SALARY_STRUCTURE);
  const canConfigure = canEdit || canAdd;
  const { branches, departments } = useAttendanceLookups();
  const [status, setStatus] = useState<Filter>('');
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<SalaryStructure[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ configured: 0, notConfigured: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await payrollApi.structures({ status, branchId, department, search: applied, page, pageSize });
      setRows(result.data);
      setTotal(result.total);
      setCounts(result.counts);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load salary structures.'));
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [status, branchId, department, applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const chip = (value: Filter, label: string, count: number) => (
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
      <strong>{count}</strong>
    </button>
  );

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader title="Salary Structure List" description="Pay components for every active employee." icon={IndianRupee} />
      <ReportCard title="Salary Structures" subtitle={`${total} employee(s)`} icon={IndianRupee}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="att-chips" role="radiogroup" aria-label="Filter by structure">
          {chip('', 'All', counts.configured + counts.notConfigured)}
          {chip('Configured', 'Configured', counts.configured)}
          {chip('Not configured', 'Not configured', counts.notConfigured)}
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
          <div className="col-xl-4 col-md-6 col-12">
            <label className="form-label">Search</label>
            <SecuritySearch value={search} placeholder="Employee name or code…" onChange={setSearch} onSubmit={() => { setPage(1); setApplied(search.trim()); }} />
          </div>
          <div className="col-auto sec-filter-actions">
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => { setPage(1); setApplied(search.trim()); }}>
              <Search size={15} />
              Search
            </button>
          </div>
        </div>
        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Employee</th>
                <th>Designation</th>
                <th className="text-end">Basic</th>
                <th className="text-end">HRA</th>
                <th className="text-end">Allowances</th>
                <th className="text-end">Gross</th>
                <th className="text-end">Deductions</th>
                <th className="text-end">Net</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={11} loading={loading} empty={rows.length === 0} emptyText="No employees found." />
              {!loading
                ? rows.map((row, index) => (
                    <tr key={row.userID}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td><EmployeeCell fullName={row.fullName} employeeCode={row.employeeCode} userID={row.userID} sub={row.department} /></td>
                      <td>{row.designation || '—'}</td>
                      <td className="text-end">{money(row.basicSalary)}</td>
                      <td className="text-end">{money(row.hra)}</td>
                      <td className="text-end">{money(row.allowances)}</td>
                      <td className="text-end fw-semibold">{money(row.grossSalary)}</td>
                      <td className="text-end">{money(row.pfDeduction + row.esiDeduction + row.otherDeductions)}</td>
                      <td className="text-end fw-semibold">{money(row.netSalary)}</td>
                      <td className="text-center"><StatusPill status={row.configured ? 'Configured' : 'Not configured'} /></td>
                      <td className="text-center">
                        <div className="sec-row-actions">
                          {canConfigure ? (
                          <button type="button" className="btn btn-outline-primary sec-icon-btn" title="Edit structure" aria-label={`Edit salary structure of ${row.fullName ?? 'employee'}`} onClick={() => navigate(`${SALARY_STRUCTURE}?userId=${row.userID}`)}>
                            <Pencil size={14} />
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
    </div>
  );
}
