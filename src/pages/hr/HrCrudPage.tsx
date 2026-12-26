/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr crud page for the pages hr.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as Yup from 'yup';
import type { ResourceDefinition } from '../../config/hrDefinitions';
import { hrApi, type HrRecord } from '../../lib/hrApi';

/*
 * This function is used to define the HrCrudPageProps type.
*/
type HrCrudPageProps = {
  definition: ResourceDefinition;
};

/*
 * This function is used to define the buildInitialValues type.
*/
const buildInitialValues = (
  definition: ResourceDefinition,
  record?: HrRecord | null
): Record<string, string> => {
  const values: Record<string, string> = {};
  for (const field of definition.fields) {
    const raw = record?.data?.[field.key];
    values[field.key] = raw === undefined || raw === null ? '' : String(raw);
  }
  if (!values.status) values.status = definition.fields.find((f) => f.key === 'status')?.options?.[0] ?? 'Active';
  return values;
};

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (definition: ResourceDefinition) => {
  const shape: Record<string, Yup.AnySchema> = {};
  for (const field of definition.fields) {
    let schema: Yup.AnySchema = Yup.string();
    if (field.type === 'number') {
      schema = Yup.number().typeError(`${field.label} must be a number`);
    } else if (field.type === 'email') {
      schema = Yup.string().email('Enter a valid email');
    } else {
      schema = Yup.string();
    }
    if (field.required) {
      schema = schema.required(`${field.label} is required`);
    }
    shape[field.key] = schema;
  }
  return Yup.object(shape);
};

/*
 * This function is used to define the HrCrudPage type.
*/
export default function HrCrudPage({ definition }: HrCrudPageProps) {
  const [records, setRecords] = useState<HrRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HrRecord | null>(null);
  const pageSize = 10;

  const schema = useMemo(() => buildSchema(definition), [definition]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await hrApi.list(definition.resource, {
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load records.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [definition.resource, page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (record: HrRecord) => {
    setEditing(record);
    setModalOpen(true);
  };

  const handleDelete = async (record: HrRecord) => {
    const label = String(record.data.name ?? record.data.employeeName ?? record.id);
    if (!window.confirm(`Delete ${definition.singular.toLowerCase()} "${label}"?`)) return;
    try {
      await hrApi.remove(definition.resource, record.id);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to delete record.';
      setError(message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="hr-crud">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
        <div>
          <h2 className="h4 mb-1">{definition.title}</h2>
          <p className="text-muted mb-0">{definition.description}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} className="me-1" />
          Add {definition.singular}
        </button>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <div className="input-group" style={{ maxWidth: 360 }}>
          <span className="input-group-text bg-white">
            <Search size={16} />
          </span>
          <input
            type="search"
            className="form-control"
            placeholder="Search records..."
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
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="table-responsive border rounded-3 bg-white">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th className="is-center">S.No</th>
              {definition.columns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
              <th style={{ width: 110 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={definition.columns.length + 2} className="text-center py-4 text-muted">
                  <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={definition.columns.length + 2} className="text-center py-4 text-muted">
                  No records found. Click Add to create one.
                </td>
              </tr>
            ) : (
              records.map((record, index) => (
                <tr key={record.id}>
                      <td className="is-center">{index + 1}</td>
                  {definition.columns.map((column) => (
                    <td key={column.key}>{String(record.data[column.key] ?? '-')}</td>
                  ))}
                  <td>
                    <div className="d-flex gap-1">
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
                        title="Delete"
                        onClick={() => {
                          void handleDelete(record);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} records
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

      {modalOpen && (
        <div className="hr-modal-backdrop">
          <div className="hr-modal card border-0 shadow-lg">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <strong>
                {editing ? `Edit ${definition.singular}` : `Add ${definition.singular}`}
              </strong>
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <Formik
              initialValues={buildInitialValues(definition, editing)}
              validationSchema={schema}
              enableReinitialize
              onSubmit={async (values, helpers) => {
                try {
                  const payload: Record<string, unknown> = {};
                  for (const field of definition.fields) {
                    const value = values[field.key];
                    if (field.type === 'number') {
                      payload[field.key] = value === '' ? null : Number(value);
                    } else {
                      payload[field.key] = typeof value === 'string' ? value.trim() : value;
                    }
                  }

                  if (editing) {
                    await hrApi.update(definition.resource, editing.id, payload);
                  } else {
                    await hrApi.create(definition.resource, payload);
                  }

                  setModalOpen(false);
                  setEditing(null);
                  await loadRecords();
                } catch (err: unknown) {
                  const message =
                    (err as { response?: { data?: { error?: string } } })?.response?.data
                      ?.error ?? 'Unable to save record.';
                  helpers.setStatus(message);
                } finally {
                  helpers.setSubmitting(false);
                }
              }}
            >
              {({ isSubmitting, status }) => (
                <Form>
                  <div className="card-body">
                    {status && <div className="alert alert-danger py-2">{status}</div>}
                    <div className="row g-3">
                      {definition.fields.map((field) => (
                        <div
                          key={field.key}
                          className={field.type === 'textarea' ? 'col-12' : 'col-md-6'}
                        >
                          <label className="form-label" htmlFor={field.key}>
                            {field.label}
                            {field.required ? ' *' : ''}
                          </label>
                          {field.type === 'select' ? (
                            <Field as="select" id={field.key} name={field.key} className="form-select">
                              <option value="">Select</option>
                              {(field.options ?? []).map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </Field>
                          ) : field.type === 'textarea' ? (
                            <Field
                              as="textarea"
                              id={field.key}
                              name={field.key}
                              className="form-control"
                              rows={3}
                            />
                          ) : (
                            <Field
                              id={field.key}
                              name={field.key}
                              type={field.type ?? 'text'}
                              className="form-control"
                            />
                          )}
                          <div className="text-danger small">
                            <ErrorMessage name={field.key} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="card-footer bg-white d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setModalOpen(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      {isSubmitting ? 'Saving...' : editing ? 'Update' : 'Create'}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      )}
    </div>
  );
}
