/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the leave register page for the HR modules.
 */
import { ChevronLeft, ChevronRight, ClipboardList, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { leaveApi, type RegisterResult } from '../../../services/leaveService';
import { ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecuritySearch } from '../../userAccess/securityShared';
import {
  BranchDepartmentFilters,
  dayCount,
  EmployeeCell,
  ExportButtons,
  runExport,
  useAttendanceLookups,
} from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the LeaveRegisterPage type.
*/
export default function LeaveRegisterPage() {
  const { branches, departments } = useAttendanceLookups();
  const [year, setYear] = useState(new Date().getFullYear());

  /* Create the branch id */
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [result, setResult] = useState<RegisterResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* Create the load */
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await leaveApi.register({ year, branchId, department, search: applied }));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load the leave register.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [year, branchId, department, applied]);

  /* Create the use effect */
  useEffect(() => {
    void load();
  }, [load]);

  /* Create the types */
  const types = result?.leaveTypes ?? [];
  /* Create the data */
  const data = result?.data ?? [];
  const cell = (taken: number, quota: number, balance: number | null) =>
    quota > 0 ? `${dayCount(taken)} / ${dayCount(quota)}${balance !== null && balance < 0 ? ' !' : ''}` : dayCount(taken);

  /* Create the export register */
  const exportRegister = (kind: 'pdf' | 'excel') => {
    if (!result) return;
    runExport(kind, {
      title: 'Leave Register',
      fileName: `leave-register-${year}`,
      orientation: 'landscape',
      meta: [
        ['Year', String(year)],
        ['Employees', String(result.summary.employees)],
      ],
      columns: [
        { header: 'S.No' },
        { header: 'Employee' },
        { header: 'Department' },
        ...types.map((type) => ({ header: `${type.leaveCode} (taken/quota)`, align: 'right' as const })),
        { header: 'Total Taken', align: 'right' as const },
      ],
      rows: data.map((row, index) => [
        index + 1,
        `${row.employeeCode ? `${row.employeeCode} ` : ''}${row.fullName ?? ''}`.trim(),
        row.department ?? '',
        ...types.map((type) => {
          const balance = row.balances[String(type.leaveTypeID)];
          return balance ? cell(balance.taken, balance.quota, balance.balance) : '';
        }),
        dayCount(row.totalTaken),
      ]),
    });
  };

  /* Create the return */
  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Leave Register"
        description="Year-wise leave taken against quota for every active employee."
        icon={ClipboardList}
        actions={<ExportButtons disabled={!result || data.length === 0} onExport={exportRegister} />}
      />
      <ReportCard title={`Leave Register ${year}`} subtitle="Cell shows taken / quota. Pending requests count against the balance." icon={ClipboardList}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-2 align-items-end hr-filters">
          <div className="col-xl-3 col-md-4 col-12">
            <label className="form-label">Year</label>
            <div className="att-month-nav">
              <button type="button" className="btn btn-light rpt-btn" aria-label="Previous year" onClick={() => setYear((value) => value - 1)}>
                <ChevronLeft size={15} />
              </button>
              <strong className="px-2">{year}</strong>
              <button type="button" className="btn btn-light rpt-btn" aria-label="Next year" onClick={() => setYear((value) => value + 1)}>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
          <BranchDepartmentFilters branches={branches} departments={departments} branchId={branchId} department={department} onBranch={setBranchId} onDepartment={setDepartment} />
          <div className="col-xl-3 col-md-6 col-12">
            <label className="form-label">Search</label>
            <SecuritySearch value={search} placeholder="Employee name or code…" onChange={setSearch} onSubmit={() => setApplied(search.trim())} />
          </div>
          <div className="col-auto sec-filter-actions">
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => setApplied(search.trim())}>
              <Search size={15} />
              Search
            </button>
          </div>
        </div>

        {result ? (
          <div className="rpt-stats">
            <ReportStat label="Employees" value={String(result.summary.employees)} tone="primary" />
            <ReportStat label="Leave days taken" value={dayCount(result.summary.totalTaken)} tone="success" />
            <ReportStat label="Leave types" value={String(types.length)} />
          </div>
        ) : null}

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Employee</th>
                {types.map((type) => (
                  <th key={type.leaveTypeID} className="text-end" title={type.leaveName}>
                    {type.leaveCode}
                  </th>
                ))}
                <th className="text-end">Total Taken</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={types.length + 3} loading={loading} empty={data.length === 0} emptyText="No employees found." />
              {!loading
                ? data.map((row, index) => (
                    <tr key={row.userID}>
                      <td>{index + 1}</td>
                      <td><EmployeeCell fullName={row.fullName} employeeCode={row.employeeCode} userID={row.userID} sub={row.department} /></td>
                      {types.map((type) => {
                        const balance = row.balances[String(type.leaveTypeID)];
                        return (
                          <td key={type.leaveTypeID} className={`text-end${balance && balance.balance !== null && balance.balance < 0 ? ' text-danger fw-semibold' : ''}`}>
                            {balance ? cell(balance.taken, balance.quota, balance.balance) : '—'}
                            {balance && balance.pending > 0 ? <span className="sec-sub">+{dayCount(balance.pending)} pending</span> : null}
                          </td>
                        );
                      })}
                      <td className="text-end fw-semibold">{dayCount(row.totalTaken)}</td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
}
