/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the department page for the organization department.
 */
import {
  Network,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuditMeta, PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchManager, type BranchRecord } from '../../../services/branchService';
import {
  departmentApi,
  emptyDepartmentForm,
  type DepartmentFormValues,
  type DepartmentRecord,
} from '../../../services/departmentService';
import {
  ReportCard,
  ReportSegment,
  ReportStat,
  ReportTableState,
} from '../../reports/enrollments/reportShared';
import { SecurityPager, SecuritySearch } from '../../userAccess/securityShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/department-page.css';

const STATUS_FILTERS = ['All', 'Active', 'Inactive'] as const;

/*
 * This function is used to define the StatusFilter type.
*/
type StatusFilter = (typeof STATUS_FILTERS)[number];

/*
 * This function is used to define the FormErrors type.
*/
type FormErrors = Partial<Record<keyof DepartmentFormValues, string>>;

/*
 * This function is used to define the toForm type.
*/
const toForm = (record: DepartmentRecord): DepartmentFormValues => ({
  departmentCode: record.departmentCode ?? '',
  departmentName: record.departmentName ?? '',
  shortName: record.shortName ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  departmentHeadId: record.departmentHeadId ? String(record.departmentHeadId) : '',
  description: record.description ?? '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the validate type.
*/
const validate = (values: DepartmentFormValues): FormErrors => {
  const errors: FormErrors = {};
  if (!values.departmentCode.trim()) errors.departmentCode = 'Department code is required.';
  else if (values.departmentCode.trim().length > 30) errors.departmentCode = 'Maximum 30 characters.';
  if (!values.departmentName.trim()) errors.departmentName = 'Department name is required.';
  else if (values.departmentName.trim().length > 100) errors.departmentName = 'Maximum 100 characters.';
  if (values.shortName.trim().length > 30) errors.shortName = 'Maximum 30 characters.';
  if (!values.branchId) errors.branchId = 'Branch is required.';
  return errors;
};

/*
 * This function is used to define the loadAllDepartments type.
*/
async function loadAllDepartments() {
  const all: DepartmentRecord[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const result = await departmentApi.list({ page, pageSize: 100 });
    all.push(...(result.data ?? []));
    if (all.length >= result.total || !result.data?.length) break;
  }
  return all;
}

/*
 * This function is used to define the DepartmentPage type.
*/
export default function DepartmentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<DepartmentRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('All');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [values, setValues] = useState<DepartmentFormValues>(emptyDepartmentForm());
  const [errors, setErrors] = useState<FormErrors>({});
  const [editing, setEditing] = useState<DepartmentRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const nameInput = useRef<HTMLInputElement | null>(null);

  const suggestCode = useCallback(async () => {
    try {
      const { code } = await departmentApi.nextCode();
      setValues((prev) => (prev.departmentCode ? prev : { ...prev, departmentCode: code }));
    } catch {
      /* the code can still be typed manually */
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRecords(await loadAllDepartments());
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load departments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    void suggestCode();
    Promise.all([branchApi.list({ page: 1, pageSize: 100 }), branchApi.managers()])
      .then(([branchResult, managerResult]) => {
        setBranches(branchResult.data ?? []);
        setManagers(managerResult.data ?? []);
      })
      .catch(() => undefined);
  }, [load, suggestCode]);

  useEffect(() => {
    if (branches.length === 1) {
      setValues((prev) => (prev.branchId ? prev : { ...prev, branchId: String(branches[0].branchID) }));
    }
  }, [branches]);

  useEffect(() => {
    const state = location.state as { openCreate?: boolean } | null;
    if (state?.openCreate) {
      nameInput.current?.focus();
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((record) => {
      if (status !== 'All' && record.status !== status) return false;
      if (!term) return true;
      return [record.departmentCode, record.departmentName, record.shortName, record.branchName, record.departmentHeadName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [records, search, status]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const stats = useMemo(
    () => ({
      total: records.length,
      active: records.filter((record) => record.status === 'Active').length,
      inactive: records.filter((record) => record.status === 'Inactive').length,
      employees: records.reduce((sum, record) => sum + (record.employeeCount || 0), 0),
    }),
    [records]
  );

  const setField = <K extends keyof DepartmentFormValues>(key: K, value: DepartmentFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const resetForm = () => {
    setEditing(null);
    setErrors({});
    setValues({
      ...emptyDepartmentForm(),
      branchId: branches.length === 1 ? String(branches[0].branchID) : '',
    });
    void suggestCode();
  };

  const startEdit = (record: DepartmentRecord) => {
    setEditing(record);
    setErrors({});
    setValues(toForm(record));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => nameInput.current?.focus(), 250);
  };

  const submit = async () => {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    const name = values.departmentName.trim().toLowerCase();
    const duplicate = records.find(
      (record) =>
        record.departmentName.trim().toLowerCase() === name &&
        String(record.branchId) === values.branchId &&
        record.departmentId !== editing?.departmentId
    );
    if (duplicate) {
      setErrors({ departmentName: 'This department already exists in the selected branch.' });
      return;
    }

    const payload = {
      departmentCode: values.departmentCode.trim().toUpperCase(),
      departmentName: values.departmentName.trim(),
      shortName: values.shortName.trim() || null,
      branchId: Number(values.branchId),
      departmentHeadId: values.departmentHeadId ? Number(values.departmentHeadId) : null,
      description: values.description.trim() || null,
      status: values.status,
    };
    setSaving(true);
    try {
      if (editing) {
        await departmentApi.update(editing.departmentId, payload);
        showNotification('Department', `"${payload.departmentName}" updated.`, 'success');
      } else {
        await departmentApi.create(payload);
        showNotification('Department', `"${payload.departmentName}" created.`, 'success');
      }
      resetForm();
      await load();
    } catch (err: unknown) {
      showNotification('Department', getApiMessage(err, 'Unable to save the department.'), 'danger');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (record: DepartmentRecord) => {
    const activate = record.status === 'Inactive';
    if (!window.confirm(`${activate ? 'Activate' : 'Deactivate'} department "${record.departmentName}"?`)) return;
    try {
      if (activate) {
        await departmentApi.update(record.departmentId, {
          ...toForm(record),
          branchId: record.branchId,
          departmentHeadId: record.departmentHeadId,
          status: 'Active',
        });
      } else {
        await departmentApi.deactivate(record.departmentId);
      }
      await load();
    } catch (err: unknown) {
      showNotification('Department', getApiMessage(err, 'Unable to change the status.'), 'danger');
    }
  };

  const remove = async (record: DepartmentRecord) => {
    if (!window.confirm(`Delete department "${record.departmentName}"? This cannot be undone.`)) return;
    try {
      await departmentApi.remove(record.departmentId);
      if (editing?.departmentId === record.departmentId) resetForm();
      showNotification('Department', `"${record.departmentName}" deleted.`, 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Department', getApiMessage(err, 'Unable to delete the department.'), 'danger');
    }
  };

  const invalid = (key: keyof DepartmentFormValues) => (errors[key] ? ' is-invalid' : '');

  return (
    <div className="emp-list-page dept-page">
      <PageHeader
        title="Department"
        description="Add departments and manage the list on one page."
        icon={Network}
      />

      <div className="rpt-stats">
        <ReportStat label="Departments" value={stats.total} tone="primary" />
        <ReportStat label="Active" value={stats.active} tone="success" />
        <ReportStat label="Inactive" value={stats.inactive} tone="warning" />
        <ReportStat label="Employees Assigned" value={stats.employees} />
      </div>

      <div className="dept-layout">
        <ReportCard
          className={`dept-form-card${editing ? ' is-editing' : ''}`}
          title={editing ? 'Edit Department' : 'Department Entry'}
          subtitle={editing ? `Editing ${editing.departmentCode}` : 'Fields marked * are required.'}
          icon={editing ? Pencil : Plus}
          actions={
            editing ? (
              <button type="button" className="btn btn-light sec-icon-btn" title="Cancel edit" aria-label="Cancel edit" onClick={resetForm}>
                <X size={15} />
              </button>
            ) : null
          }
        >
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <div className="row g-3">
              <div className="col-sm-6 col-lg-12 col-xl-6">
                <label className="form-label" htmlFor="dept-code">
                  Department Code <span className="text-danger">*</span>
                </label>
                <input
                  id="dept-code"
                  className={`form-control text-uppercase${invalid('departmentCode')}`}
                  value={values.departmentCode}
                  maxLength={30}
                  placeholder="DEP-001"
                  onChange={(event) => setField('departmentCode', event.target.value)}
                />
                <div className="invalid-feedback">{errors.departmentCode}</div>
              </div>
              <div className="col-sm-6 col-lg-12 col-xl-6">
                <label className="form-label" htmlFor="dept-short">
                  Short Name
                </label>
                <input
                  id="dept-short"
                  className={`form-control${invalid('shortName')}`}
                  value={values.shortName}
                  maxLength={30}
                  placeholder="e.g. ACC"
                  onChange={(event) => setField('shortName', event.target.value)}
                />
                <div className="invalid-feedback">{errors.shortName}</div>
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="dept-name">
                  Department Name <span className="text-danger">*</span>
                </label>
                <input
                  id="dept-name"
                  ref={nameInput}
                  className={`form-control${invalid('departmentName')}`}
                  value={values.departmentName}
                  maxLength={100}
                  placeholder="e.g. Accounts"
                  onChange={(event) => setField('departmentName', event.target.value)}
                />
                <div className="invalid-feedback">{errors.departmentName}</div>
              </div>
              <div className="col-sm-6 col-lg-12">
                <label className="form-label" htmlFor="dept-branch">
                  Branch <span className="text-danger">*</span>
                </label>
                <select
                  id="dept-branch"
                  className={`form-select${invalid('branchId')}`}
                  value={values.branchId}
                  onChange={(event) => setField('branchId', event.target.value)}
                >
                  <option value="">Select branch</option>
                  {branches.map((branch) => (
                    <option key={branch.branchID} value={String(branch.branchID)}>
                      {branch.branchName} ({branch.branchCode})
                    </option>
                  ))}
                </select>
                <div className="invalid-feedback">{errors.branchId}</div>
              </div>
              <div className="col-sm-6 col-lg-12">
                <label className="form-label" htmlFor="dept-head">
                  Department Head
                </label>
                <select
                  id="dept-head"
                  className="form-select"
                  value={values.departmentHeadId}
                  onChange={(event) => setField('departmentHeadId', event.target.value)}
                >
                  <option value="">Not assigned</option>
                  {managers.map((manager) => (
                    <option key={manager.userID} value={String(manager.userID)}>
                      {manager.fullName}
                      {manager.employeeCode ? ` (${manager.employeeCode})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12">
                <label className="form-label">Status</label>
                <ReportSegment
                  options={['Active', 'Inactive'] as const}
                  value={values.status}
                  onChange={(value) => setField('status', value)}
                  ariaLabel="Department status"
                />
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="dept-description">
                  Description
                </label>
                <textarea
                  id="dept-description"
                  className="form-control"
                  rows={3}
                  value={values.description}
                  placeholder="Optional"
                  onChange={(event) => setField('description', event.target.value)}
                />
              </div>
            </div>
            <div className="dept-form-actions">
              <button type="button" className="btn btn-light rpt-btn" onClick={resetForm} disabled={saving}>
                <RotateCcw size={15} />
                {editing ? 'Cancel' : 'Clear'}
              </button>
              <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={saving}>
                {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Save size={15} />}
                {editing ? 'Update Department' : 'Save Department'}
              </button>
            </div>
            {editing ? (
              <AuditMeta
                id={editing.departmentId}
                isActive={values.status === 'Active'}
                isPublish={1}
                createdBy={editing.createdBy}
                createdOn={editing.createdAt}
                updatedOn={editing.updatedAt}
                branchId={editing.branchId}
              />
            ) : null}
          </form>
        </ReportCard>

        <ReportCard title="Department List" subtitle={`${filtered.length} of ${records.length} departments`} icon={Users}>
          {error ? <div className="alert alert-danger py-2">{error}</div> : null}
          <div className="sec-toolbar">
            <SecuritySearch
              value={search}
              placeholder="Search code, name, branch or head…"
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
            />
            <ReportSegment
              options={STATUS_FILTERS}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              ariaLabel="Filter by status"
            />
          </div>

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle text-nowrap">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Department</th>
                  <th>Branch</th>
                  <th>Head</th>
                  <th className="text-center">Employees</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={7}
                  loading={loading}
                  empty={filtered.length === 0}
                  emptyText={records.length ? 'No departments match the search.' : 'No departments yet. Add the first one using the form.'}
                />
                {!loading
                  ? pageRows.map((record, index) => (
                      <tr
                        key={record.departmentId}
                        className={editing?.departmentId === record.departmentId ? 'dept-row--editing' : undefined}
                      >
                        <td>{(page - 1) * pageSize + index + 1}</td>
                        <td>
                          <span className="fw-semibold">{record.departmentName}</span>
                          <span className="sec-sub">
                            <span className="sec-code">{record.departmentCode}</span>
                            {record.shortName ? ` · ${record.shortName}` : ''}
                          </span>
                        </td>
                        <td>
                          {record.branchName || '—'}
                          {record.branchCode ? <span className="sec-sub">{record.branchCode}</span> : null}
                        </td>
                        <td>{record.departmentHeadName || <span className="text-muted">Not assigned</span>}</td>
                        <td className="text-center">{record.employeeCount}</td>
                        <td className="text-center">
                          <span className={`sec-pill ${record.status === 'Active' ? 'sec-pill--success' : 'sec-pill--muted'}`}>
                            {record.status}
                          </span>
                        </td>
                        <td className="text-center">
                          <div className="sec-row-actions">
                            <button
                              type="button"
                              className="btn btn-outline-primary sec-icon-btn"
                              title="Edit"
                              aria-label={`Edit ${record.departmentName}`}
                              onClick={() => startEdit(record)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className={`btn sec-icon-btn ${record.status === 'Active' ? 'btn-outline-warning' : 'btn-outline-success'}`}
                              title={record.status === 'Active' ? 'Deactivate' : 'Activate'}
                              aria-label={`${record.status === 'Active' ? 'Deactivate' : 'Activate'} ${record.departmentName}`}
                              onClick={() => void toggleStatus(record)}
                            >
                              <Power size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger sec-icon-btn"
                              title={record.employeeCount ? 'Has employees — cannot delete' : 'Delete'}
                              aria-label={`Delete ${record.departmentName}`}
                              disabled={record.employeeCount > 0}
                              onClick={() => void remove(record)}
                            >
                              <Trash2 size={14} />
                            </button>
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
            total={filtered.length}
            loading={loading}
            onPage={setPage}
            onPageSize={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </ReportCard>
      </div>
    </div>
  );
}
