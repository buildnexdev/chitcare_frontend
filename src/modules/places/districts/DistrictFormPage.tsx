import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  emptyPlaceDistrictForm,
  placeDistrictApi,
  type PlaceDistrictFormValues,
  type PlaceDistrictRecord,
} from '../../../services/placeService';
import { PlaceHierarchyFields } from '../placeHierarchyFields';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/districts';

const schema = Yup.object({
  districtName: Yup.string().trim().required('District name is required').max(150),
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

const recordToForm = (record: PlaceDistrictRecord): PlaceDistrictFormValues => ({
  districtCode: record.districtCode ?? '',
  districtName: record.districtName ?? '',
  countryId: String(record.countryId),
  stateId: String(record.stateId),
  status: record.status ?? 'Active',
});

export default function DistrictFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const districtId = id ? Number(id) : null;
  const isEdit = districtId !== null && !Number.isNaN(districtId);

  const [record, setRecord] = useState<PlaceDistrictRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !districtId) return;
    let cancelled = false;
    setLoadingRecord(true);
    void placeDistrictApi
      .get(districtId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load district.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [districtId, isEdit]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceDistrictForm()),
    [record]
  );

  const title = readOnly ? 'View District' : isEdit ? 'Edit District' : 'Add District';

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
                districtCode: values.districtCode.trim() || null,
                districtName: values.districtName.trim(),
                countryId: Number(values.countryId),
                stateId: Number(values.stateId),
                status: values.status,
              };
              if (isEdit && districtId) await placeDistrictApi.update(districtId, payload);
              else await placeDistrictApi.create(payload);
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save district.'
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
                <div className="col-md-4">
                  <label className="form-label">District Code</label>
                  <Field name="districtCode" className="form-control" disabled={readOnly || isEdit} />
                </div>
                <div className="col-md-5">
                  <label className="form-label">
                    District Name <span className="text-danger">*</span>
                  </label>
                  <Field name="districtName" className="form-control" disabled={readOnly} />
                  <small className="text-danger">
                    <ErrorMessage name="districtName" />
                  </small>
                </div>
                <PlaceHierarchyFields
                  level="district"
                  initial={{
                    countryId: initialValues.countryId,
                    stateId: initialValues.stateId,
                    districtId: '',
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