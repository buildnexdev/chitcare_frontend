import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Building2, Gavel, Hash, MapPin, Save } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import api from '../../../services/apiClient';
import { unwrapApiData } from '../../../services/apiEnvelope';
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
  courtName: Yup.string().trim().required('Court name is required').max(150),
  courtShort: Yup.string().trim().required('Short name is required').max(50),
  branchId: Yup.string().required('Branch is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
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

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

export default function CourtFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const courtId = id ? Number(id) : null;
  const isEdit = courtId !== null && !Number.isNaN(courtId);

  const [record, setRecord] = useState<CourtRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [cities, setCities] = useState<PlaceCityOption[]>([]);
  const [cityDropdown, setCityDropdown] = useState(false);

  const title = readOnly ? 'View Court' : isEdit ? 'Edit Court' : 'Add Court';

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 100 });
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
    if (!isEdit || courtId === null) return;
    void (async () => {
      setLoadingRecord(true);
      setLoadError(null);
      try {
        const data = await courtApi.get(courtId);
        setRecord(data);
      } catch (err: unknown) {
        setLoadError(
          ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
            'Unable to load court.'
        );
      } finally {
        setLoadingRecord(false);
      }
    })();
  }, [courtId, isEdit]);

  const initialValues = useMemo((): CourtFormValues => {
    if (record) return recordToForm(record);
    return emptyCourtForm();
  }, [record]);

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading court...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <FormPageHeader title={title} />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <FormPageHeader title={title} />
      <div className="role-table-wrap p-3">
        <Formik
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const selectedCity = cities.find((city) => String(city.cityId) === values.cityId);
              const payload = {
                courtCode: values.courtCode.trim() || null,
                courtName: values.courtName.trim(),
                courtShort: values.courtShort.trim(),
                branchId: Number(values.branchId),
                cityId: values.cityId ? Number(values.cityId) : null,
                cityName: (() => {
                  const name = cityDropdown
                    ? selectedCity?.cityName ?? values.cityName.trim()
                    : values.cityName.trim();
                  return name || null;
                })(),
                status: values.status,
              };
              if (isEdit && courtId) {
                await courtApi.update(courtId, payload);
              } else {
                await courtApi.create(payload);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save court.'
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ setFieldValue, isSubmitting, status }) => (
            <Form>
              {status && <div className="alert alert-danger py-2">{status}</div>}
              <section className="branch-form-section">
                <FormSectionHint icon={<Gavel size={18} />} subtitle="Court registration details" />
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Court Code</label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Hash size={16} />
                      </span>
                      <Field
                        name="courtCode"
                        className="form-control"
                        placeholder="Auto CRT###"
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Branch <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Building2 size={16} />
                      </span>
                      <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <FieldError name="branchId" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Court Name <span className="req">*</span>
                    </label>
                    <Field name="courtName" className="form-control" disabled={readOnly} />
                    <FieldError name="courtName" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Short Name <span className="req">*</span>
                    </label>
                    <Field name="courtShort" className="form-control" disabled={readOnly} />
                    <FieldError name="courtShort" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">City</label>
                    {cityDropdown ? (
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <MapPin size={16} />
                        </span>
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
                      </div>
                    ) : (
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <MapPin size={16} />
                        </span>
                        <Field
                          name="cityName"
                          className="form-control"
                          placeholder="City name"
                          disabled={readOnly}
                        />
                      </div>
                    )}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Status</label>
                    <Field as="select" name="status" className="form-select" disabled={readOnly}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </Field>
                  </div>
                </div>
              </section>
              <div className="d-flex justify-content-end gap-2 border-top pt-3 mt-3">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(LIST_PATH)}
                >
                  {readOnly ? 'Back' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : 'Save'}
                  </button>
                )}
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}

function FormPageHeader({ title }: { title: string }) {
  return (
    <div className="emp-page-header mb-3">
      <div>
        <Link to={LIST_PATH} className="text-decoration-none small text-muted">
          ← Back to courts
        </Link>
        <h2 className="h4 mb-0 mt-1">{title}</h2>
      </div>
    </div>
  );
}

function FormSectionHint({ icon, subtitle }: { icon: ReactNode; subtitle: string }) {
  return (
    <div className="d-flex align-items-center gap-2 mb-3">
      <span className="text-primary">{icon}</span>
      <p className="text-muted small mb-0">{subtitle}</p>
    </div>
  );
}