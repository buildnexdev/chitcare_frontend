import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  emptyPlaceRouteForm,
  placeRouteApi,
  type PlaceRouteFormValues,
  type PlaceRouteRecord,
} from '../../../services/placeService';
import { PlaceHierarchyFields } from '../placeHierarchyFields';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/routes';

const schema = Yup.object({
  routeName: Yup.string().trim().required('Route name is required').max(150),
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  districtId: Yup.string().required('District is required'),
  cityId: Yup.string().required('City is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

const recordToForm = (record: PlaceRouteRecord): PlaceRouteFormValues => ({
  routeCode: record.routeCode ?? '',
  routeName: record.routeName ?? '',
  description: record.description ?? '',
  countryId: String(record.countryId),
  stateId: String(record.stateId),
  districtId: String(record.districtId),
  cityId: String(record.cityId),
  status: record.status ?? 'Active',
});

export default function PlaceRouteFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const routeId = id ? Number(id) : null;
  const isEdit = routeId !== null && !Number.isNaN(routeId);

  const [record, setRecord] = useState<PlaceRouteRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !routeId) return;
    let cancelled = false;
    setLoadingRecord(true);
    void placeRouteApi
      .get(routeId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load route.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, routeId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceRouteForm()),
    [record]
  );

  const title = readOnly ? 'View Route' : isEdit ? 'Edit Route' : 'Add Route';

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
        <h2 className="h4 mb-0">{title}</h2>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back
        </Link>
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
                routeCode: values.routeCode.trim() || null,
                routeName: values.routeName.trim(),
                description: values.description.trim() || null,
                countryId: Number(values.countryId),
                stateId: Number(values.stateId),
                districtId: Number(values.districtId),
                cityId: Number(values.cityId),
                status: values.status,
              };
              if (isEdit && routeId) await placeRouteApi.update(routeId, payload);
              else await placeRouteApi.create(payload);
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save route.'
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ setFieldValue, isSubmitting, status }) => (
            <Form>
              {status ? <div className="alert alert-danger py-2">{status}</div> : null}
              <div className="row g-3">
                <div className="col-md-3">
                  <label className="form-label">Route Code</label>
                  <Field name="routeCode" className="form-control" disabled={readOnly || isEdit} />
                </div>
                <div className="col-md-5">
                  <label className="form-label">
                    Route Name <span className="text-danger">*</span>
                  </label>
                  <Field name="routeName" className="form-control" disabled={readOnly} />
                  <small className="text-danger">
                    <ErrorMessage name="routeName" />
                  </small>
                </div>
                <PlaceHierarchyFields
                  level="route"
                  initial={{
                    countryId: initialValues.countryId,
                    stateId: initialValues.stateId,
                    districtId: initialValues.districtId,
                    cityId: initialValues.cityId,
                  }}
                  setFieldValue={setFieldValue}
                  readOnly={readOnly}
                />
                <div className="col-12">
                  <label className="form-label">Description</label>
                  <Field as="textarea" name="description" className="form-control" rows={2} disabled={readOnly} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Status</label>
                  <Field as="select" name="status" className="form-select" disabled={readOnly}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </Field>
                </div>
              </div>
              {!readOnly ? (
                <div className="d-flex gap-2 mt-3">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(LIST_PATH)}>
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