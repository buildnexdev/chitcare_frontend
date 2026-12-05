import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  emptyPlaceCountryForm,
  placeCountryApi,
  type PlaceCountryFormValues,
  type PlaceCountryRecord,
} from '../../../services/placeService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/countries';

const schema = Yup.object({
  countryName: Yup.string().trim().required('Country name is required').max(150),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

const recordToForm = (record: PlaceCountryRecord): PlaceCountryFormValues => ({
  countryCode: record.countryCode ?? '',
  countryName: record.countryName ?? '',
  status: record.status ?? 'Active',
});

export default function CountryFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const countryId = id ? Number(id) : null;
  const isEdit = countryId !== null && !Number.isNaN(countryId);

  const [record, setRecord] = useState<PlaceCountryRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !countryId) return;
    let cancelled = false;
    setLoadingRecord(true);
    void placeCountryApi
      .get(countryId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load country.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, countryId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceCountryForm()),
    [record]
  );

  const title = readOnly ? 'View Country' : isEdit ? 'Edit Country' : 'Add Country';

  if (loadingRecord) return <div className="text-muted p-3">Loading…</div>;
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
          <p className="text-muted mb-0 page-header-sub">Country master</p>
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
                countryCode: values.countryCode.trim() || null,
                countryName: values.countryName.trim(),
                status: values.status,
              };
              if (isEdit && countryId) {
                await placeCountryApi.update(countryId, payload);
              } else {
                await placeCountryApi.create(payload);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save country.'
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
                  <label className="form-label branch-form-label">Country Code</label>
                  <Field
                    name="countryCode"
                    className="form-control"
                    placeholder="Auto CTRY###"
                    disabled={readOnly || isEdit}
                  />
                </div>
                <div className="col-md-5">
                  <label className="form-label branch-form-label">
                    Country Name <span className="req">*</span>
                  </label>
                  <Field name="countryName" className="form-control" disabled={readOnly} />
                  <div className="text-danger small">
                    <ErrorMessage name="countryName" />
                  </div>
                </div>
                <div className="col-md-3">
                  <label className="form-label branch-form-label">Status</label>
                  <Field as="select" name="status" className="form-select" disabled={readOnly}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </Field>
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
