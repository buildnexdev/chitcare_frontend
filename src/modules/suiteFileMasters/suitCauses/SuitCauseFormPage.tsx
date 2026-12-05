import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  emptySuitCauseForm,
  suitCauseApi,
  type SuitCauseFormValues,
  type SuitCauseRecord,
} from '../../../services/suitCauseService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/suit-causes';

const schema = Yup.object({
  suitCauseName: Yup.string().trim().required('Suit cause name is required').max(150),
  description: Yup.string().trim().max(2000).nullable(),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

const recordToForm = (record: SuitCauseRecord): SuitCauseFormValues => ({
  suitCauseCode: record.suitCauseCode ?? '',
  suitCauseName: record.suitCauseName ?? '',
  description: record.description ?? '',
  status: record.status ?? 'Active',
});

export default function SuitCauseFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const suitCauseId = id ? Number(id) : null;
  const isEdit = suitCauseId !== null && !Number.isNaN(suitCauseId);

  const [record, setRecord] = useState<SuitCauseRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !suitCauseId) return;
    let cancelled = false;
    setLoadingRecord(true);
    void suitCauseApi
      .get(suitCauseId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load suit cause.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, suitCauseId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptySuitCauseForm()),
    [record]
  );

  const title = readOnly ? 'View Suit Cause' : isEdit ? 'Edit Suit Cause' : 'Add Suit Cause';

  if (loadingRecord) {
    return <div className="text-muted p-3">Loading…</div>;
  }
  if (loadError) {
    return (
      <div className="p-3">
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH}>Back to list</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">{title}</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Legal case reason / category</p>
        </div>
        <div className="page-header-actions">
          <Link to={LIST_PATH} className="btn btn-outline-secondary">
            Back
          </Link>
        </div>
      </div>

      <div className="role-table-wrap p-3">
        <Formik
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = {
                suitCauseCode: values.suitCauseCode.trim() || null,
                suitCauseName: values.suitCauseName.trim(),
                description: values.description.trim() || null,
                status: values.status,
              };
              if (isEdit && suitCauseId) {
                await suitCauseApi.update(suitCauseId, payload);
              } else {
                await suitCauseApi.create(payload);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save suit cause.'
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status }) => (
            <Form className="branch-form">
              {status ? <div className="alert alert-danger py-2">{status}</div> : null}
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Suit Cause Code</label>
                  <Field
                    name="suitCauseCode"
                    className="form-control"
                    placeholder="Auto SC###"
                    disabled={readOnly || isEdit}
                  />
                </div>
                <div className="col-md-5">
                  <label className="form-label branch-form-label">
                    Suit Cause <span className="req">*</span>
                  </label>
                  <Field name="suitCauseName" className="form-control" disabled={readOnly} />
                  <div className="text-danger small">
                    <ErrorMessage name="suitCauseName" />
                  </div>
                </div>
                <div className="col-md-3">
                  <label className="form-label branch-form-label">Status</label>
                  <Field as="select" name="status" className="form-select" disabled={readOnly}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </Field>
                </div>
                <div className="col-12">
                  <label className="form-label branch-form-label">Description</label>
                  <Field
                    as="textarea"
                    name="description"
                    className="form-control"
                    rows={3}
                    disabled={readOnly}
                  />
                </div>
              </div>
              {!readOnly ? (
                <div className="d-flex gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving…' : 'Save'}
                  </button>
                </div>
              ) : null}
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
