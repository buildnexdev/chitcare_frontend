/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the area page for the organization area.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Eye,
  Hash,
  MapPinned,
  Pencil,
  Plus,
  Power,
  Route,
  Save,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  areaApi,
  emptyAreaForm,
  type AreaFormValues,
  type AreaRecord,
  type AreaRouteOption,
} from '../../../services/areaService';
import { branchApi, type BranchManager, type BranchRecord } from '../../../services/branchService';
import EntryUniqueCode, { useEntryUniqueCode } from '../../../components/layout/EntryUniqueCode';
import { StatusBadge } from '../../../components/ui';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const areaSchema = Yup.object({
  areaCode: Yup.string().trim().required('Area code is required').max(30),
  areaName: Yup.string().trim().required('Area name is required').max(100),
  branchId: Yup.string().required('Branch is required'),
  state: Yup.string().trim().required('State is required').max(100),
  district: Yup.string().trim().required('District is required').max(100),
  taluk: Yup.string().trim().max(100).nullable(),
  city: Yup.string().trim().max(100).nullable(),
  pincode: Yup.string().trim().max(10).nullable(),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

/*
 * This function is used to define the PanelMode type.
*/
type PanelMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the AreaPage type.
*/
export default function AreaPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<AreaRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<BranchManager[]>([]);
  const [routes, setRoutes] = useState<AreaRouteOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<AreaRecord | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await areaApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load areas.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadLookups = useCallback(async (branchId?: number) => {
    try {
      const [branchResult, agentResult, routeResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        branchApi.managers(),
        areaApi.routeOptions(branchId),
      ]);
      setBranches(branchResult.data);
      setAgents(agentResult.data);
      setRoutes(routeResult.data);
    } catch {
      setBranches([]);
      setAgents([]);
      setRoutes([]);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    const state = location.state as { openCreate?: boolean } | null;
    if (state?.openCreate) {
      setEditing(null);
      setPanelMode('create');
      setPanelOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = (record: AreaRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
    void loadLookups(record.branchId);
  };

  const openView = (record: AreaRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: AreaRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate area "${record.areaName}"?`)) return;
    try {
      await areaApi.deactivate(record.areaId);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to deactivate area.';
      setError(message);
    }
  };

  const uniqueCode = useEntryUniqueCode(
    panelOpen && panelMode === 'create' ? 'orgArea' : undefined,
    editing?.areaCode
  );

  const initialValues: AreaFormValues = editing
    ? {
        areaCode: editing.areaCode ?? '',
        areaName: editing.areaName ?? '',
        branchId: editing.branchId ? String(editing.branchId) : '',
        state: editing.state ?? '',
        district: editing.district ?? '',
        taluk: editing.taluk ?? '',
        city: editing.city ?? '',
        pincode: editing.pincode ?? '',
        description: editing.description ?? '',
        assignedAgentId: editing.assignedAgentId ? String(editing.assignedAgentId) : '',
        routeId: editing.routeId ? String(editing.routeId) : '',
        status: editing.status ?? 'Active',
      }
    : { ...emptyAreaForm(), areaCode: uniqueCode.code };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Area' : panelMode === 'edit' ? 'Edit Area' : 'Add Area';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Area Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage service areas, agents, and collection routes by branch
          </p>
        </div>

        <div className="page-header-actions">
          <div className="input-group page-header-search">
            <span className="input-group-text bg-white">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search areas..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  setPage(1);
                  setQuery(search.trim());
                }
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setPage(1);
              setQuery(search.trim());
            }}
          >
            Search
          </button>
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Area"
            aria-label="Add Area"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th>Area Code</th>
                <th>Area Name</th>
                <th>Branch</th>
                <th>District</th>
                <th>City / Town</th>
                <th>Pincode</th>
                <th>Assigned Agent</th>
                <th>Collection Route</th>
                <th>Member Count</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center text-muted py-4">
                    No areas found. Click Add Area to create one.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.areaId}>
                      <td className="is-center">{index + 1}</td>
                    <td className="fw-semibold">{record.areaCode}</td>
                    <td>{record.areaName}</td>
                    <td>
                      <div>{record.branchName || '-'}</div>
                      {record.branchCode && (
                        <div className="small text-muted">{record.branchCode}</div>
                      )}
                    </td>
                    <td>{record.district || '-'}</td>
                    <td>{record.city || '-'}</td>
                    <td>{record.pincode || '-'}</td>
                    <td>{record.assignedAgentName || '-'}</td>
                    <td>{record.routeName || '-'}</td>
                    <td>{record.memberCount}</td>
                    <td>
                      <StatusBadge>{record.status}</StatusBadge>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => openView(record)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Deactivate"
                          disabled={record.status === 'Inactive'}
                          onClick={() => {
                            void handleDeactivate(record);
                          }}
                        >
                          <Power size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} areas
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>

      {panelOpen && <div className="offcanvas-backdrop fade show" onClick={closePanel} />}

      <div
        className={`offcanvas offcanvas-end branch-offcanvas${panelOpen ? ' show' : ''}`}
        tabIndex={-1}
        aria-labelledby="areaOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <MapPinned size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="areaOffcanvasLabel">
                {panelTitle}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {panelMode === 'view'
                  ? 'Review area details'
                  : 'Enter area location, branch, agent, and route'}
              </p>
            </div>
          </div>
          <EntryUniqueCode label="Area Code" value={editing?.areaCode || uniqueCode.code} />
          <button
            type="button"
            className="btn btn-sm btn-light branch-offcanvas-close"
            onClick={closePanel}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={areaSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = {
                areaCode: values.areaCode.trim(),
                areaName: values.areaName.trim(),
                branchId: Number(values.branchId),
                state: values.state.trim(),
                district: values.district.trim(),
                taluk: values.taluk.trim() || null,
                city: values.city.trim() || null,
                pincode: values.pincode.trim() || null,
                description: values.description.trim() || null,
                assignedAgentId: values.assignedAgentId
                  ? Number(values.assignedAgentId)
                  : null,
                routeId: values.routeId ? Number(values.routeId) : null,
                status: values.status,
              };

              if (editing) {
                await areaApi.update(editing.areaId, payload);
              } else {
                await areaApi.create(payload);
              }

              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save area.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => (
            <Form className="branch-offcanvas-form">
              <div className="offcanvas-body">
                {status && <div className="alert alert-danger py-2">{status}</div>}

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Basic Details</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Area Code <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Hash size={16} />
                        </span>
                        <Field
                          name="areaCode"
                          className="form-control"
                          placeholder="e.g. AR-001"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="areaCode" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Area Name <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <MapPinned size={16} />
                        </span>
                        <Field
                          name="areaName"
                          className="form-control"
                          placeholder="Enter area name"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="areaName" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Branch <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Building2 size={16} />
                        </span>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const nextBranchId = event.target.value;
                            void setFieldValue('branchId', nextBranchId);
                            void setFieldValue('routeId', '');
                            void loadLookups(nextBranchId ? Number(nextBranchId) : undefined);
                          }}
                        >
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={branch.branchID}>
                              {branch.branchName} ({branch.branchCode})
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="branchId" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Status <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="status"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Location</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        State <span className="req">*</span>
                      </label>
                      <Field
                        name="state"
                        className="form-control"
                        placeholder="State"
                        disabled={readOnly}
                      />
                      <div className="text-danger small">
                        <ErrorMessage name="state" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        District <span className="req">*</span>
                      </label>
                      <Field
                        name="district"
                        className="form-control"
                        placeholder="District"
                        disabled={readOnly}
                      />
                      <div className="text-danger small">
                        <ErrorMessage name="district" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Taluk</label>
                      <Field
                        name="taluk"
                        className="form-control"
                        placeholder="Taluk"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">City / Town</label>
                      <Field
                        name="city"
                        className="form-control"
                        placeholder="City or town"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Pincode</label>
                      <Field
                        name="pincode"
                        className="form-control"
                        placeholder="Postal code"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label branch-form-label">Description</label>
                      <Field
                        as="textarea"
                        name="description"
                        className="form-control"
                        rows={3}
                        placeholder="Optional description"
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                </section>

                <section className="branch-form-section mb-0">
                  <h6 className="branch-form-section-title">Assignment</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Assigned Agent</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <UserRound size={16} />
                        </span>
                        <Field
                          as="select"
                          name="assignedAgentId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select agent</option>
                          {agents.map((agent) => (
                            <option key={agent.userID} value={agent.userID}>
                              {agent.fullName}
                              {agent.employeeCode ? ` (${agent.employeeCode})` : ''}
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Collection Route</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Route size={16} />
                        </span>
                        <Field
                          as="select"
                          name="routeId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select route</option>
                          {routes.map((route) => (
                            <option key={route.routeId} value={route.routeId}>
                              {route.routeName} ({route.routeCode})
                            </option>
                          ))}
                        </Field>
                      </div>
                      {routes.length === 0 && (
                        <div className="form-text">
                          No collection routes yet. Add routes under Route Management.
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {panelMode === 'view' && editing && (
                  <section className="branch-form-section mt-3 mb-0">
                    <h6 className="branch-form-section-title">Summary</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <div className="text-muted small">Member Count</div>
                        <div className="fw-semibold">{editing.memberCount}</div>
                      </div>
                      <div className="col-md-6">
                        <div className="text-muted small">Selected Branch</div>
                        <div className="fw-semibold">
                          {branches.find((item) => String(item.branchID) === values.branchId)
                            ?.branchName ||
                            editing.branchName ||
                            '-'}
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>

              <div className="branch-offcanvas-footer border-top">
                <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : editing ? 'Update Area' : 'Create Area'}
                  </button>
                )}
                {readOnly && editing && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setPanelMode('edit')}
                  >
                    <Pencil size={16} className="me-1" />
                    Edit
                  </button>
                )}
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
