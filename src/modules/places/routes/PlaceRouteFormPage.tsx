import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Route, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  emptyPlaceRouteForm,
  placeRouteApi,
  type PlaceRouteFormValues,
  type PlaceRouteRecord,
} from '../../../services/placeService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/routes';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  routeName: Yup.string().trim().required('Route name is required').max(150),
});

const recordToForm = (record: PlaceRouteRecord): PlaceRouteFormValues => ({
  routeCode: record.routeCode ?? '',
  routeName: record.routeName ?? '',
  description: record.description ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  countryId: record.countryId ? String(record.countryId) : '',
  stateId: record.stateId ? String(record.stateId) : '',
  districtId: record.districtId ? String(record.districtId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  status: record.status ?? 'Active',
});

export default function PlaceRouteFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const routeId = id ? Number(id) : null;
  const isEdit = routeId !== null && !Number.isNaN(routeId);

  const [record, setRecord] = useState<PlaceRouteRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly ? 'View Route Entry' : isEdit ? 'Edit Route Entry' : 'New Route Entry';
  const description = readOnly
    ? 'View route details for the selected branch.'
    : isEdit
      ? 'Update branch and route name.'
      : 'Create a new route based on a branch.';

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    if (!isEdit || !routeId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void placeRouteApi
      .get(routeId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load route.'));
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

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading route...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Routes List" />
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
        backLabel="Back to Routes List"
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
              routeCode: values.routeCode.trim() || null,
              routeName: values.routeName.trim(),
              branchId: Number(values.branchId),
              status: values.status || 'Active',
            };
            if (isEdit && routeId) {
              await placeRouteApi.update(routeId, payload);
              setSuccessMessage('Route updated successfully.');
            } else {
              await placeRouteApi.create(payload);
              setSuccessMessage('Route saved successfully.');
              helpers.resetForm({ values: emptyPlaceRouteForm() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save route.'));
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
                  <Route size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Route Details</h3>
                  <p className="emp-entry-card-sub mb-0">Branch and route name</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Branch <span className="text-danger">*</span>
                  </label>
                  <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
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
                    Route Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="routeName"
                    className="form-control"
                    placeholder="e.g. gayathnagar"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="routeName" component="div" className="text-danger small" />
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
                  resetForm({ values: isEdit ? initialValues : emptyPlaceRouteForm() });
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
