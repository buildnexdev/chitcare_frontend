import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  emptyPlaceCityForm,
  placeCityApi,
  type PlaceCityFormValues,
  type PlaceCityRecord,
} from '../../../services/placeService';
import { PlaceHierarchyFields } from '../placeHierarchyFields';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/cities';

const schema = Yup.object({
  cityName: Yup.string().trim().required('City name is required').max(150),
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  districtId: Yup.string().required('District is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

const recordToForm = (record: PlaceCityRecord): PlaceCityFormValues => ({
  cityCode: record.cityCode ?? '',
  cityName: record.cityName ?? '',
  cityShortCode: record.cityShortCode ?? '',
  pincode: record.pincode ?? '',
  countryId: String(record.countryId),
  stateId: String(record.stateId),
  districtId: String(record.districtId),
  status: record.status ?? 'Active',
});

export default function CityFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const cityId = id ? Number(id) : null;
  const isEdit = cityId !== null && !Number.isNaN(cityId);

  const [record, setRecord] = useState<PlaceCityRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !cityId) return;
    let cancelled = false;
    setLoadingRecord(true);
    void placeCityApi
      .get(cityId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load city.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cityId, isEdit]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceCityForm()),
    [record]
  );

  const title = readOnly ? 'View City' : isEdit ? 'Edit City' : 'Add City';

  if (loadingRecord) return <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>;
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
                cityCode: values.cityCode.trim() || null,
                cityName: values.cityName.trim(),
                cityShortCode: values.cityShortCode.trim() || null,
                pincode: values.pincode.trim() || null,
                countryId: Number(values.countryId),
                stateId: Number(values.stateId),
                districtId: Number(values.districtId),
                status: values.status,
              };
              if (isEdit && cityId) await placeCityApi.update(cityId, payload);
              else await placeCityApi.create(payload);
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save city.'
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
                  <label className="form-label">City Code</label>
                  <Field name="cityCode" className="form-control" disabled={readOnly || isEdit} />
                </div>
                <div className="col-md-4">
                  <label className="form-label">
                    City Name <span className="text-danger">*</span>
                  </label>
                  <Field name="cityName" className="form-control" disabled={readOnly} />
                  <small className="text-danger">
                    <ErrorMessage name="cityName" />
                  </small>
                </div>
                <div className="col-md-2">
                  <label className="form-label">Short Code</label>
                  <Field name="cityShortCode" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Pincode</label>
                  <Field name="pincode" className="form-control" disabled={readOnly} />
                </div>
                <PlaceHierarchyFields
                  level="city"
                  initial={{
                    countryId: initialValues.countryId,
                    stateId: initialValues.stateId,
                    districtId: initialValues.districtId,
                    cityId: '',
                  }}
                  setFieldValue={setFieldValue}
                  readOnly={readOnly}
                />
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