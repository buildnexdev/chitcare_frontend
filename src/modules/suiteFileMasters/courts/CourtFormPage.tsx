import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Gavel, List, Save, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import api from '../../../services/apiClient';
import { getApiMessage, unwrapApiData } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  courtApi,
  emptyCourtForm,
  type CourtFormValues,
  type CourtRecord,
} from '../../../services/courtService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/courts';

type PlaceCityOption = { cityId: number; cityName: string };

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  courtName: Yup.string().trim().required('Court name is required').max(150),
  courtShort: Yup.string().trim().required('Court short is required').max(50),
  cityName: Yup.string().trim().required('City name is required').max(100),
});

const recordToForm = (record: CourtRecord): CourtFormValues => ({
  courtCode: record.courtCode ?? '',
  courtName: record.courtName ?? '',
  courtShort: record.courtShort ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  cityName: record.cityName ?? '',
  status: record.status ?? 'Active',
});

export default function CourtFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const courtId = id ? Number(id) : null;
  const isEdit = courtId !== null && !Number.isNaN(courtId);

  const [record, setRecord] = useState<CourtRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [cities, setCities] = useState<PlaceCityOption[]>([]);
  const [cityDropdown, setCityDropdown] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly ? 'View Court' : isEdit ? 'Edit Court Entry' : 'New Court Entry';
  const description = readOnly
    ? 'View court details for suite file processing.'
    : isEdit
      ? 'Update court name, short name, and city.'
      : 'Create court details for cases where a chit fund group has sued a subscriber.';

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadCities = useCallback(async () => {
    try {
      const response = await api.get('/places/cities', {
        params: { page: 1, pageSize: 500, status: 'Active' },
      });
      const payload = unwrapApiData<{
        data: Array<{ cityId: number; cityName: string }>;
      }>(response.data);
      setCities(payload.data ?? []);
      setCityDropdown(true);
    } catch {
      setCities([]);
      setCityDropdown(false);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
    void loadCities();
  }, [loadBranches, loadCities]);

  useEffect(() => {
    if (!isEdit || courtId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await courtApi.get(courtId);
        if (!cancelled) setRecord(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load court.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courtId, isEdit]);

  const initialValues = useMemo((): CourtFormValues => {
    if (record) return recordToForm(record);
    return emptyCourtForm();
  }, [record]);

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading court...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Courts List" />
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
        backLabel="Back to Courts List"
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
            const selectedCity = cities.find((city) => String(city.cityId) === values.cityId);
            const cityName = (
              cityDropdown
                ? selectedCity?.cityName ?? values.cityName
                : values.cityName
            ).trim();
            const payload = {
              courtCode: values.courtCode.trim() || null,
              courtName: values.courtName.trim(),
              courtShort: values.courtShort.trim(),
              branchId: Number(values.branchId),
              cityId: values.cityId ? Number(values.cityId) : null,
              cityName: cityName || null,
              status: values.status || 'Active',
            };
            if (isEdit && courtId) {
              await courtApi.update(courtId, payload);
              setSuccessMessage('Court updated successfully.');
            } else {
              await courtApi.create(payload);
              setSuccessMessage('Court saved successfully.');
              helpers.resetForm({ values: emptyCourtForm() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save court.'));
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
                  <Gavel size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Court Details</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Branch, court name, short name, and city
                  </p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Branch <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="branchId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch.branchID} value={String(branch.branchID)}>
                        {branch.branchName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="branchId" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Court Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="courtName"
                    className="form-control"
                    placeholder="e.g. HIGH COURT"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="courtName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Court Short <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="courtShort"
                    className="form-control"
                    placeholder="e.g. HC"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="courtShort" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    City Name <span className="text-danger">*</span>
                  </label>
                  {cityDropdown ? (
                    <Field
                      as="select"
                      name="cityId"
                      className="form-select"
                      disabled={readOnly}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('cityId', event.target.value);
                        const match = cities.find(
                          (city) => String(city.cityId) === event.target.value
                        );
                        void setFieldValue('cityName', match?.cityName ?? '');
                      }}
                    >
                      <option value="">Select city</option>
                      {cities.map((city) => (
                        <option key={city.cityId} value={String(city.cityId)}>
                          {city.cityName}
                        </option>
                      ))}
                    </Field>
                  ) : (
                    <Field
                      name="cityName"
                      className="form-control"
                      placeholder="City name"
                      disabled={readOnly}
                    />
                  )}
                  <ErrorMessage name="cityName" component="div" className="text-danger small" />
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
                  resetForm({ values: isEdit ? initialValues : emptyCourtForm() });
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
