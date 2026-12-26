/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the route page for the organization route.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Eye,
  Hash,
  MapPinned,
  Pencil,
  Plus,
  Power,
  Route as RouteIcon,
  Save,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { areaApi, type AreaRecord } from '../../../services/areaService';
import { branchApi, type BranchManager, type BranchRecord } from '../../../services/branchService';
import {
  emptyRouteForm,
  routeApi,
  type RouteFormValues,
  type RouteRecord,
} from '../../../services/routeService';
import EntryUniqueCode, { useEntryUniqueCode } from '../../../components/layout/EntryUniqueCode';
import { StatusBadge } from '../../../components/ui';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const routeSchema = Yup.object({
  routeCode: Yup.string().trim().required('Route code is required').max(30),
  routeName: Yup.string().trim().required('Route name is required').max(100),
  branchId: Yup.string().required('Branch is required'),
  routeType: Yup.string().trim().max(30).nullable(),
  estimatedDistance: Yup.number()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .typeError('Enter a valid distance')
    .nullable(),
  estimatedDuration: Yup.number()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .integer('Enter whole minutes')
    .typeError('Enter whole minutes')
    .nullable(),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

/*
 * This function is used to define the PanelMode type.
*/
type PanelMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the formatDuration type.
*/
const formatDuration = (minutes: number | null | undefined) => {
  if (minutes === null || minutes === undefined) return '-';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

/*
 * This function is used to define the RoutePage type.
*/
export default function RoutePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<RouteRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<BranchManager[]>([]);
  const [areas, setAreas] = useState<AreaRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<RouteRecord | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await routeApi.list({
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
        'Unable to load routes.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadLookups = useCallback(async (branchId?: number) => {
    try {
      const [branchResult, agentResult, areaResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        branchApi.managers(),
        areaApi.list({
          page: 1,
          pageSize: 100,
          status: 'Active',
        }),
      ]);
      setBranches(branchResult.data);
      setAgents(agentResult.data);
      setAreas(
        branchId
          ? areaResult.data.filter((area) => area.branchId === branchId)
          : areaResult.data
      );
    } catch {
      setBranches([]);
      setAgents([]);
      setAreas([]);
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
    setSelectedAreaId('');
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: RouteRecord) => {
    try {
      const full = await routeApi.get(record.routeId);
      setEditing(full);
      setSelectedAreaId('');
      setPanelMode('edit');
      setPanelOpen(true);
      void loadLookups(full.branchId);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load route details.';
      setError(message);
    }
  };

  const openView = async (record: RouteRecord) => {
    try {
      const full = await routeApi.get(record.routeId);
      setEditing(full);
      setSelectedAreaId('');
      setPanelMode('view');
      setPanelOpen(true);
      void loadLookups(full.branchId);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load route details.';
      setError(message);
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setSelectedAreaId('');
    setPanelMode('create');
  };

  const handleDeactivate = async (record: RouteRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate route "${record.routeName}"?`)) return;
    try {
      await routeApi.deactivate(record.routeId);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to deactivate route.';
      setError(message);
    }
  };

  const uniqueCode = useEntryUniqueCode(
    panelOpen && panelMode === 'create' ? 'orgRoute' : undefined,
    editing?.routeCode
  );

  const initialValues: RouteFormValues = editing
    ? {
        routeCode: editing.routeCode ?? '',
        routeName: editing.routeName ?? '',
        branchId: editing.branchId ? String(editing.branchId) : '',
        routeType: editing.routeType ?? '',
        assignedAgentId: editing.assignedAgentId ? String(editing.assignedAgentId) : '',
        startLocation: editing.startLocation ?? '',
        endLocation: editing.endLocation ?? '',
        estimatedDistance:
          editing.estimatedDistance === null || editing.estimatedDistance === undefined
            ? ''
            : String(editing.estimatedDistance),
        estimatedDuration:
          editing.estimatedDuration === null || editing.estimatedDuration === undefined
            ? ''
            : String(editing.estimatedDuration),
        description: editing.description ?? '',
        status: editing.status ?? 'Active',
        areaIds: (editing.areas ?? [])
          .slice()
          .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
          .map((item) => String(item.areaId)),
      }
    : { ...emptyRouteForm(), routeCode: uniqueCode.code };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Route' : panelMode === 'edit' ? 'Edit Route' : 'Add Route';

  const areaMap = useMemo(
    () => new Map(areas.map((area) => [String(area.areaId), area])),
    [areas]
  );

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Route Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage collection routes, agents, and sequenced areas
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
              placeholder="Search routes..."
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
            title="Add Route"
            aria-label="Add Route"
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
                  <th>Route Code</th>
                <th>Route Name</th>
                <th>Branch</th>
                <th>Route Type</th>
                <th>Assigned Agent</th>
                <th>Total Areas</th>
                <th>Distance</th>
                <th>Duration</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No routes found. Click Add Route to create one.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.routeId}>
                      <td className="is-center">{index + 1}</td>
                    <td className="fw-semibold">{record.routeCode}</td>
                    <td>{record.routeName}</td>
                    <td>
                      <div>{record.branchName || '-'}</div>
                      {record.branchCode && (
                        <div className="small text-muted">{record.branchCode}</div>
                      )}
                    </td>
                    <td>{record.routeType || '-'}</td>
                    <td>{record.assignedAgentName || '-'}</td>
                    <td>{record.totalAreas}</td>
                    <td>
                      {record.estimatedDistance === null || record.estimatedDistance === undefined
                        ? '-'
                        : `${record.estimatedDistance} km`}
                    </td>
                    <td>{formatDuration(record.estimatedDuration)}</td>
                    <td>
                      <StatusBadge>{record.status}</StatusBadge>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => {
                            void openView(record);
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => {
                            void openEdit(record);
                          }}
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
          Showing {records.length} of {total} routes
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
        aria-labelledby="routeOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <RouteIcon size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="routeOffcanvasLabel">
                {panelTitle}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {panelMode === 'view'
                  ? 'Review route details and area sequence'
                  : 'Enter route details and arrange area sequence'}
              </p>
            </div>
          </div>
          <EntryUniqueCode label="Route Code" value={editing?.routeCode || uniqueCode.code} />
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
          validationSchema={routeSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = {
                routeCode: values.routeCode.trim(),
                routeName: values.routeName.trim(),
                branchId: Number(values.branchId),
                routeType: values.routeType.trim() || null,
                assignedAgentId: values.assignedAgentId
                  ? Number(values.assignedAgentId)
                  : null,
                startLocation: values.startLocation.trim() || null,
                endLocation: values.endLocation.trim() || null,
                estimatedDistance: values.estimatedDistance
                  ? Number(values.estimatedDistance)
                  : null,
                estimatedDuration: values.estimatedDuration
                  ? Number(values.estimatedDuration)
                  : null,
                description: values.description.trim() || null,
                status: values.status,
                areaIds: values.areaIds.map((id) => Number(id)),
              };

              if (editing) {
                await routeApi.update(editing.routeId, payload);
              } else {
                await routeApi.create(payload);
              }

              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save route.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => {
            const availableAreas = areas.filter(
              (area) => !values.areaIds.includes(String(area.areaId))
            );

            const moveArea = (index: number, direction: -1 | 1) => {
              const nextIndex = index + direction;
              if (nextIndex < 0 || nextIndex >= values.areaIds.length) return;
              const next = [...values.areaIds];
              const [item] = next.splice(index, 1);
              next.splice(nextIndex, 0, item);
              void setFieldValue('areaIds', next);
            };

            return (
              <Form className="branch-offcanvas-form">
                <div className="offcanvas-body">
                  {status && <div className="alert alert-danger py-2">{status}</div>}

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Route Code <span className="req">*</span>
                        </label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Hash size={16} />
                          </span>
                          <Field
                            name="routeCode"
                            className="form-control"
                            placeholder="e.g. RT-001"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="routeCode" />
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Route Name <span className="req">*</span>
                        </label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <RouteIcon size={16} />
                          </span>
                          <Field
                            name="routeName"
                            className="form-control"
                            placeholder="Enter route name"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="routeName" />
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
                              void setFieldValue('areaIds', []);
                              setSelectedAreaId('');
                              void loadLookups(
                                nextBranchId ? Number(nextBranchId) : undefined
                              );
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
                        <label className="form-label branch-form-label">Route Type</label>
                        <Field
                          name="routeType"
                          className="form-control"
                          placeholder="e.g. Daily Collection"
                          disabled={readOnly}
                        />
                      </div>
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
                    <h6 className="branch-form-section-title">Path & Estimate</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Start Location</label>
                        <Field
                          name="startLocation"
                          className="form-control"
                          placeholder="Start location"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">End Location</label>
                        <Field
                          name="endLocation"
                          className="form-control"
                          placeholder="End location"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Estimated Distance (km)</label>
                        <Field
                          name="estimatedDistance"
                          type="number"
                          step="0.01"
                          className="form-control"
                          placeholder="0.00"
                          disabled={readOnly}
                        />
                        <div className="text-danger small">
                          <ErrorMessage name="estimatedDistance" />
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Estimated Duration (minutes)
                        </label>
                        <Field
                          name="estimatedDuration"
                          type="number"
                          className="form-control"
                          placeholder="0"
                          disabled={readOnly}
                        />
                        <div className="text-danger small">
                          <ErrorMessage name="estimatedDuration" />
                        </div>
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
                    <h6 className="branch-form-section-title">Route Areas (Sequence)</h6>
                    {!readOnly && (
                      <div className="d-flex gap-2 mb-3">
                        <select
                          className="form-select"
                          value={selectedAreaId}
                          onChange={(event) => setSelectedAreaId(event.target.value)}
                          disabled={!values.branchId}
                        >
                          <option value="">
                            {values.branchId ? 'Select area to add' : 'Select branch first'}
                          </option>
                          {availableAreas.map((area) => (
                            <option key={area.areaId} value={area.areaId}>
                              {area.areaName} ({area.areaCode})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          disabled={!selectedAreaId}
                          onClick={() => {
                            if (!selectedAreaId) return;
                            void setFieldValue('areaIds', [...values.areaIds, selectedAreaId]);
                            setSelectedAreaId('');
                          }}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    )}

                    {values.areaIds.length === 0 ? (
                      <div className="text-muted small">No areas sequenced for this route.</div>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {values.areaIds.map((areaId, index) => {
                          const area =
                            areaMap.get(areaId) ||
                            editing?.areas?.find((item) => String(item.areaId) === areaId);
                          return (
                            <div
                              key={`${areaId}-${index}`}
                              className="d-flex align-items-center justify-content-between gap-2 border rounded-3 px-3 py-2"
                            >
                              <div className="d-flex align-items-center gap-2 min-w-0">
                                <span className="badge text-bg-light border">{index + 1}</span>
                                <MapPinned size={14} className="text-primary flex-shrink-0" />
                                <div className="min-w-0">
                                  <div className="fw-semibold text-truncate">
                                    {area?.areaName || `Area #${areaId}`}
                                  </div>
                                  <div className="small text-muted text-truncate">
                                    {area?.areaCode || ''}
                                    {area?.district ? ` · ${area.district}` : ''}
                                  </div>
                                </div>
                              </div>
                              {!readOnly && (
                                <div className="d-flex gap-1">
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    disabled={index === 0}
                                    onClick={() => moveArea(index, -1)}
                                    title="Move up"
                                  >
                                    <ArrowUp size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    disabled={index === values.areaIds.length - 1}
                                    onClick={() => moveArea(index, 1)}
                                    title="Move down"
                                  >
                                    <ArrowDown size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => {
                                      void setFieldValue(
                                        'areaIds',
                                        values.areaIds.filter((_, i) => i !== index)
                                      );
                                    }}
                                    title="Remove"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>

                <div className="branch-offcanvas-footer border-top">
                  <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  {!readOnly && (
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      <Save size={16} className="me-1" />
                      {isSubmitting ? 'Saving...' : editing ? 'Update Route' : 'Create Route'}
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
            );
          }}
        </Formik>
      </div>
    </div>
  );
}
