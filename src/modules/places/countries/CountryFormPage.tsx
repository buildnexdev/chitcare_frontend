import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Globe2, List, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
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
});

const recordToForm = (record: PlaceCountryRecord): PlaceCountryFormValues => ({
  countryCode: record.countryCode ?? '',
  countryName: record.countryName ?? '',
  status: record.status ?? 'Active',
});

export default function CountryFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const countryId = id ? Number(id) : null;
  const isEdit = countryId !== null && !Number.isNaN(countryId);

  const [record, setRecord] = useState<PlaceCountryRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly
    ? 'View Country Entry'
    : isEdit
      ? 'Edit Country Entry'
      : 'New Country Entry';
  const description = readOnly
    ? 'View country master details.'
    : isEdit
      ? 'Update the country name.'
      : 'Create a country used when opening a new branch.';

  useEffect(() => {
    if (!isEdit || !countryId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void placeCountryApi
      .get(countryId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load country.'));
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

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading country...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Country List" />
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
        backLabel="Back to Country List"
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
              countryCode: values.countryCode.trim() || null,
              countryName: values.countryName.trim(),
              status: values.status || 'Active',
            };
            if (isEdit && countryId) {
              await placeCountryApi.update(countryId, payload);
              setSuccessMessage('Country updated successfully.');
            } else {
              await placeCountryApi.create(payload);
              setSuccessMessage('Country saved successfully.');
              helpers.resetForm({ values: emptyPlaceCountryForm() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save country.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, resetForm, dirty }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <Globe2 size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Country Details</h3>
                  <p className="emp-entry-card-sub mb-0">Country name for place hierarchy</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-8">
                  <label className="form-label">
                    Country Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="countryName"
                    className="form-control"
                    placeholder="e.g. INDIA"
                    disabled={readOnly}
                  />
                  <ErrorMessage
                    name="countryName"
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
                  resetForm({ values: isEdit ? initialValues : emptyPlaceCountryForm() });
                  setSuccessMessage(null);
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
