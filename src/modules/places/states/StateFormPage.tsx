import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, MapPinned, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptyPlaceStateForm,
  placeStateApi,
  type PlaceStateFormValues,
  type PlaceStateRecord,
} from '../../../services/placeService';
import { usePlaceHierarchyLookups } from '../usePlaceHierarchyLookups';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/states';

const schema = Yup.object({
  countryId: Yup.string().required('Country is required'),
  stateName: Yup.string().trim().required('State name is required').max(150),
});

const recordToForm = (record: PlaceStateRecord): PlaceStateFormValues => ({
  stateCode: record.stateCode ?? '',
  stateName: record.stateName ?? '',
  countryId: record.countryId ? String(record.countryId) : '',
  status: record.status ?? 'Active',
});

export default function StateFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const stateId = id ? Number(id) : null;
  const isEdit = stateId !== null && !Number.isNaN(stateId);

  const [record, setRecord] = useState<PlaceStateRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [countryId, setCountryId] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { countries } = usePlaceHierarchyLookups('state', {
    countryId,
    stateId: '',
    districtId: '',
    cityId: '',
  });

  const title = readOnly ? 'View State Entry' : isEdit ? 'Edit State Entry' : 'New State Entry';
  const description = readOnly
    ? 'View state master details.'
    : isEdit
      ? 'Update country and state name.'
      : 'Enter country and state name to create a new state.';

  useEffect(() => {
    if (!isEdit || !stateId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void placeStateApi
      .get(stateId)
      .then((data) => {
        if (!cancelled) {
          setRecord(data);
          setCountryId(data.countryId ? String(data.countryId) : '');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load state.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, stateId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceStateForm()),
    [record]
  );

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading state...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to States List" />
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
        backLabel="Back to States List"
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
              stateCode: values.stateCode.trim() || null,
              stateName: values.stateName.trim(),
              countryId: Number(values.countryId),
              status: values.status || 'Active',
            };
            if (isEdit && stateId) {
              await placeStateApi.update(stateId, payload);
              setSuccessMessage('State updated successfully.');
            } else {
              await placeStateApi.create(payload);
              setSuccessMessage('State saved successfully.');
              helpers.resetForm({ values: emptyPlaceStateForm() });
              setCountryId('');
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save state.'));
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
                  <MapPinned size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Country Details</h3>
                  <p className="emp-entry-card-sub mb-0">Country and state name</p>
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
                      void setFieldValue('countryId', event.target.value);
                      setCountryId(event.target.value);
                    }}
                  >
                    <option value="">Select country</option>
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
                    name="stateName"
                    className="form-control"
                    placeholder="e.g. AndhraPradesh"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="stateName" component="div" className="text-danger small" />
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
                  resetForm({ values: isEdit ? initialValues : emptyPlaceStateForm() });
                  setSuccessMessage(null);
                  if (!isEdit) setCountryId('');
                  else setCountryId(initialValues.countryId);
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
