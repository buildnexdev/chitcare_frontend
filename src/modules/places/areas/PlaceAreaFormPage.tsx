import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  emptyPlaceAreaForm,
  placeAreaApi,
  type PlaceAreaFormValues,
  type PlaceAreaRecord,
} from '../../../services/placeService';
import { PlaceHierarchyFields } from '../placeHierarchyFields';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/areas';

const schema = Yup.object({
  areaName: Yup.string().trim().required('Area name is required').max(150),
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  districtId: Yup.string().required('District is required'),
  cityId: Yup.string().required('City is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

const recordToForm = (record: PlaceAreaRecord): PlaceAreaFormValues => ({
  areaCode: record.areaCode ?? '',
  areaName: record.areaName ?? '',
  pincode: record.pincode ?? '',
  description: record.description ?? '',
  countryId: String(record.countryId),
  stateId: String(record.stateId),
  districtId: String(record.districtId),
  cityId: String(record.cityId),
  routeId: record.routeId ? String(record.routeId) : '',
  status: record.status ?? 'Active',
});

export default function PlaceAreaFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const areaId = id ? Number(id) : null;
  const isEdit = areaId !== null && !Number.isNaN(areaId);

  const [record, setRecord] = useState<PlaceAreaRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !areaId) return;
    let cancelled = false;
    setLoadingRecord(true);
    void placeAreaApi
      .get(areaId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load area.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [areaId, isEdit]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceAreaForm()),
    [record]
  );

  const title = readOnly ? 'View Area' : isEdit ? 'Edit Area' : 'Add Area';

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
                areaCode: values.areaCode.trim() || null,
                areaName: values.areaName.trim(),
                pincode: values.pincode.trim() || null,
                description: values.description.trim() || null,
                countryId: Number(values.countryId),
                stateId: Number(values.stateId),
                districtId: Number(values.districtId),
                cityId: Number(values.cityId),
                routeId: values.routeId ? Number(values.routeId) : null,
                status: values.status,
              };
              if (isEdit && areaId) await placeAreaApi.update(areaId, payload);
              else await placeAreaApi.create(payload);
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save area.'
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
                  <label className="form-label">Area Code</label>
                  <Field name="areaCode" className="form-control" disabled={readOnly || isEdit} />
                </div>
                <div className="col-md-4">
                  <label className="form-label">
                    Area Name <span className="text-danger">*</span>
                  </label>
                  <Field name="areaName" className="form-control" disabled={readOnly} />
                  <small className="text-danger">
                    <ErrorMessage name="areaName" />
                  </small>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Pincode</label>
                  <Field name="pincode" className="form-control" disabled={readOnly} />
                </div>
                <PlaceHierarchyFields
                  level="area"
                  includeRoute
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