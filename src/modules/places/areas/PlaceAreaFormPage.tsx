import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, MapPinned, Save, X } from 'lucide-react';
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
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  emptyPlaceAreaForm,
  placeAreaApi,
  placeRouteApi,
  type PlaceAreaFormValues,
  type PlaceAreaRecord,
  type PlaceRouteRecord,
} from '../../../services/placeService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/areas';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  routeId: Yup.string().required('Route is required'),
  areaName: Yup.string().trim().required('Area name is required').max(150),
});

const recordToForm = (record: PlaceAreaRecord): PlaceAreaFormValues => ({
  areaCode: record.areaCode ?? '',
  areaName: record.areaName ?? '',
  pincode: record.pincode ?? '',
  description: record.description ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  countryId: record.countryId ? String(record.countryId) : '',
  stateId: record.stateId ? String(record.stateId) : '',
  districtId: record.districtId ? String(record.districtId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  routeId: record.routeId ? String(record.routeId) : '',
  status: record.status ?? 'Active',
});

export default function PlaceAreaFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const areaId = id ? Number(id) : null;
  const isEdit = areaId !== null && !Number.isNaN(areaId);

  const [record, setRecord] = useState<PlaceAreaRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [routes, setRoutes] = useState<PlaceRouteRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly ? 'View Area Entry' : isEdit ? 'Edit Area Entry' : 'New Area Entry';
  const description = readOnly
    ? 'View area details for the selected branch and route.'
    : isEdit
      ? 'Update branch, route, and area name.'
      : 'Create a new area based on branch and route.';

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadRoutesForBranch = useCallback(async (selectedBranchId: string) => {
    if (!selectedBranchId) {
      setRoutes([]);
      return;
    }
    try {
      const result = await placeRouteApi.list({
        page: 1,
        pageSize: 500,
        status: 'Active',
        branchId: Number(selectedBranchId),
        includeNullBranch: true,
      });
      setRoutes(result.data ?? []);
    } catch {
      setRoutes([]);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    void loadRoutesForBranch(branchId);
  }, [branchId, loadRoutesForBranch]);

  useEffect(() => {
    if (!isEdit || !areaId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void placeAreaApi
      .get(areaId)
      .then((data) => {
        if (!cancelled) {
          setRecord(data);
          setBranchId(data.branchId ? String(data.branchId) : '');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load area.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, areaId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceAreaForm()),
    [record]
  );

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading area...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Areas List" />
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
        backLabel="Back to Areas List"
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
              areaCode: values.areaCode.trim() || null,
              areaName: values.areaName.trim(),
              branchId: Number(values.branchId),
              routeId: Number(values.routeId),
              status: values.status || 'Active',
            };
            if (isEdit && areaId) {
              await placeAreaApi.update(areaId, payload);
              setSuccessMessage('Area updated successfully.');
            } else {
              await placeAreaApi.create(payload);
              setSuccessMessage('Area saved successfully.');
              helpers.resetForm({ values: emptyPlaceAreaForm() });
              setBranchId('');
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save area.'));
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
                  <h3 className="emp-entry-card-title">Area Details</h3>
                  <p className="emp-entry-card-sub mb-0">Branch, route, and area name</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">
                    Branch <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="branchId"
                    className="form-select"
                    disabled={readOnly}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      void setFieldValue('branchId', event.target.value);
                      void setFieldValue('routeId', '');
                      setBranchId(event.target.value);
                    }}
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
                <div className="col-md-4">
                  <label className="form-label">
                    Route <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="routeId"
                    className="form-select"
                    disabled={readOnly || !branchId}
                  >
                    <option value="">Select route</option>
                    {routes.map((route) => (
                      <option key={route.routeId} value={String(route.routeId)}>
                        {route.routeName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="routeId" component="div" className="text-danger small" />
                </div>
                <div className="col-md-4">
                  <label className="form-label">
                    Area Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="areaName"
                    className="form-control"
                    placeholder="e.g. mitri vanum"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="areaName" component="div" className="text-danger small" />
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
                  resetForm({ values: isEdit ? initialValues : emptyPlaceAreaForm() });
                  setSuccessMessage(null);
                  if (!isEdit) setBranchId('');
                  else setBranchId(initialValues.branchId);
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
