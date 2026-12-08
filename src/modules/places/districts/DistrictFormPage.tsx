import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Building, List, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptyPlaceDistrictForm,
  placeDistrictApi,
  type PlaceDistrictFormValues,
  type PlaceDistrictRecord,
} from '../../../services/placeService';
import { usePlaceHierarchyLookups } from '../usePlaceHierarchyLookups';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/districts';

const schema = Yup.object({
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  districtName: Yup.string().trim().required('District name is required').max(150),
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
  const readOnly = searchParams.get('view') === '1';
  const districtId = id ? Number(id) : null;
  const isEdit = districtId !== null && !Number.isNaN(districtId);

  const [record, setRecord] = useState<PlaceDistrictRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hierarchy, setHierarchy] = useState({ countryId: '', stateId: '' });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { countries, states } = usePlaceHierarchyLookups('district', {
    countryId: hierarchy.countryId,
    stateId: hierarchy.stateId,
    districtId: '',
    cityId: '',
  });

  const title = readOnly
    ? 'View District Entry'
    : isEdit
      ? 'Edit District Entry'
      : 'New District Entry';
  const description = readOnly
    ? 'View district master details.'
    : isEdit
      ? 'Update country, state, and district name.'
      : 'Create district information by selecting country and state.';

  useEffect(() => {
    if (!isEdit || !districtId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void placeDistrictApi
      .get(districtId)
      .then((data) => {
        if (!cancelled) {
          setRecord(data);
          setHierarchy({
            countryId: String(data.countryId),
            stateId: String(data.stateId),
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load district.'));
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

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading district...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Districts List" />
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <PageHeader
        title={title}
        description={description}
        backTo={LIST_PATH}
        backLabel="Back to Districts List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = {
              districtCode: values.districtCode.trim() || null,
              districtName: values.districtName.trim(),
              countryId: Number(values.countryId),
              stateId: Number(values.stateId),
              status: values.status || 'Active',
            };
            if (isEdit && districtId) {
              await placeDistrictApi.update(districtId, payload);
              setSuccessMessage('District updated successfully.');
            } else {
              await placeDistrictApi.create(payload);
              setSuccessMessage('District saved successfully.');
              helpers.resetForm({ values: emptyPlaceDistrictForm() });
              setHierarchy({ countryId: '', stateId: '' });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save district.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, resetForm, dirty, setFieldValue }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <Building size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Country Details</h3>
                  <p className="emp-entry-card-sub mb-0">Country, state, and district name</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Country <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="countryId"
                    className="form-select"
                    disabled={readOnly}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      const nextCountry = event.target.value;
                      void setFieldValue('countryId', nextCountry);
                      void setFieldValue('stateId', '');
                      setHierarchy({ countryId: nextCountry, stateId: '' });
                    }}
                  >
                    <option value="">Select Country</option>
                    {countries.map((country) => (
                      <option key={country.countryId} value={String(country.countryId)}>
                        {country.countryName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="countryId" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    State Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="stateId"
                    className="form-select"
                    disabled={readOnly || !hierarchy.countryId}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      void setFieldValue('stateId', event.target.value);
                      setHierarchy((prev) => ({ ...prev, stateId: event.target.value }));
                    }}
                  >
                    <option value="">Select State</option>
                    {states.map((state) => (
                      <option key={state.stateId} value={String(state.stateId)}>
                        {state.stateName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="stateId" component="div" className="text-danger small" />
                </div>
                <div className="col-md-8">
                  <label className="form-label">
                    District Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="districtName"
                    className="form-control"
                    placeholder="District name"
                    disabled={readOnly}
                  />
                  <ErrorMessage
                    name="districtName"
                    component="div"
                    className="text-danger small"
                  />
                </div>
              </div>
            </div>

            {status ? <div className="alert alert-danger py-2 mb-3">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-3">{successMessage}</div>
            ) : null}

            <div className="emp-entry-actions">
              {!readOnly ? (
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                disabled={isSubmitting}
                onClick={() => {
                  if (readOnly) return;
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({ values: isEdit ? initialValues : emptyPlaceDistrictForm() });
                  setSuccessMessage(null);
                  if (!isEdit) setHierarchy({ countryId: '', stateId: '' });
                  else {
                    setHierarchy({
                      countryId: initialValues.countryId,
                      stateId: initialValues.stateId,
                    });
                  }
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4"
              >
                <List size={15} />
                Go To List
              </Link>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
