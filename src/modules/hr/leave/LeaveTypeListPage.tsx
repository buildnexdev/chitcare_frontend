/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the leave type list page for the HR modules.
 */
import { CalendarCog, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { leaveApi, type LeaveType } from '../../../services/leaveService';
import { ReportCard, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import { dayCount, LEAVE_TYPE_ENTRY, StatusPill } from '../hrShared';
import { useListPermissions } from '../../../permissions/useListPermissions';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/* Create the leave type list page */
export default function LeaveTypeListPage() {
  /* Create the navigate */
  const navigate = useNavigate();
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions('/hr/leave-management/leave-type-list', LEAVE_TYPE_ENTRY);
  /* Create the search */
  const [search, setSearch] = useState('');
  /* Create the applied */
  const [applied, setApplied] = useState('');
  const [status, setStatus] = useState('');
  /* Create the page */
  const [page, setPage] = useState(1);
  /* Create the page size */
  const [pageSize, setPageSize] = useState(20);
  /* Create the rows */
  const [rows, setRows] = useState<LeaveType[]>([]);
  /* Create the total */
  const [total, setTotal] = useState(0);
  /* Create the loading */
  const [loading, setLoading] = useState(true);
  /* Create the error */
  const [error, setError] = useState<string | null>(null);

  /* Create the load */
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await leaveApi.types({ search: applied, status, page, pageSize });
      setRows(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load leave types.'));
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied, status, page, pageSize]);

  /* Create the use effect */
  useEffect(() => {
    void load();
  }, [load]);

  /* Create the toggle */
  const toggle = async (type: LeaveType) => {
    try {
      await leaveApi.toggleType(type.leaveTypeID);
      showNotification('Leave type', `${type.leaveName} ${type.isActive ? 'deactivated' : 'activated'}.`, 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Update failed', getApiMessage(err, 'Unable to change the status.'), 'danger');
    }
  };

  /* Create the remove */
  const remove = async (type: LeaveType) => {
    if (!window.confirm(`Delete leave type "${type.leaveName}"?`)) return;
    try {
      await leaveApi.deleteType(type.leaveTypeID);
      showNotification('Leave type', 'Leave type deleted.', 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Delete failed', getApiMessage(err, 'Unable to delete the leave type.'), 'danger');
    }
  };

  /* Create the return */
  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Leave Type List"
        description="All leave types with their yearly quota and pay treatment."
        icon={CalendarCog}
        actions={
          canAdd ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(LEAVE_TYPE_ENTRY)}>
            <Plus size={15} />
            Add Leave Type
          </button>
          ) : null
        }
      />
      <ReportCard title="Leave Types" subtitle={`${total} leave type(s)`} icon={CalendarCog}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="att-chips" role="radiogroup" aria-label="Filter by status">
          {['', 'Active', 'Inactive'].map((item) => (
            <button
              key={item || 'all'}
              type="button"
              role="radio"
              aria-checked={status === item}
              className={`att-chip${status === item ? ' is-on' : ''}`}
              onClick={() => {
                setStatus(item);
                setPage(1);
              }}
            >
              {item || 'All'}
            </button>
          ))}
        </div>
        <div className="sec-toolbar">
          <SecuritySearch
            value={search}
            placeholder="Search code or name… then press Enter"
            onChange={setSearch}
            onSubmit={() => {
              setPage(1);
              setApplied(search.trim());
            }}
          />
        </div>
        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Code</th>
                <th>Leave Type</th>
                <th className="text-end">Annual Quota</th>
                <th className="text-center">Pay</th>
                <th className="text-center">Carry Forward</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={8} loading={loading} empty={rows.length === 0} emptyText="No leave types yet. Use Add Leave Type to create one." />
              {!loading
                ? rows.map((type, index) => (
                    <tr key={type.leaveTypeID}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td><span className="sec-code">{type.leaveCode}</span></td>
                      <td>
                        <span className="fw-semibold">{type.leaveName}</span>
                        {type.description ? <span className="sec-sub">{type.description}</span> : null}
                      </td>
                      <td className="text-end">{type.annualQuota > 0 ? `${dayCount(type.annualQuota)} days` : 'Unlimited'}</td>
                      <td className="text-center">{type.isPaid ? 'Paid' : 'Unpaid'}</td>
                      <td className="text-center">{type.carryForward ? 'Yes' : 'No'}</td>
                      <td className="text-center"><StatusPill status={type.isActive ? 'Active' : 'Inactive'} /></td>
                      <td className="text-center">
                        <div className="sec-row-actions">
                          {canEdit ? (
                          <button type="button" className="btn btn-outline-primary sec-icon-btn" title="Edit" aria-label={`Edit ${type.leaveName}`} onClick={() => navigate(`${LEAVE_TYPE_ENTRY}?id=${type.leaveTypeID}`)}>
                            <Pencil size={14} />
                          </button>
                          ) : null}
                          {canCancel ? (
                          <button type="button" className="btn btn-outline-warning sec-icon-btn" title={type.isActive ? 'Deactivate' : 'Activate'} aria-label={`${type.isActive ? 'Deactivate' : 'Activate'} ${type.leaveName}`} onClick={() => void toggle(type)}>
                            <Power size={14} />
                          </button>
                          ) : null}
                          {canDelete ? (
                          <button type="button" className="btn btn-outline-danger sec-icon-btn" title="Delete" aria-label={`Delete ${type.leaveName}`} onClick={() => void remove(type)}>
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
        <SecurityPager
          page={page}
          pageSize={pageSize}
          total={total}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </ReportCard>
    </div>
  );
}
