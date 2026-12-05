import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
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
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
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
  const navigate = useNavigate();
  const readOnly = searchParams.get('view') === '1';
  const stateId = id ? Number(id) : null;
  const isEdit = stateId !== null && !Number.isNaN(stateId);

  const [record, setRecord] = useState<PlaceStateRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [countryId, setCountryId] = useState('');

  const { countries } = usePlaceHierarchyLookups('state', {
    countryId,
    stateId: '',
    districtId: '',
    cityId: '',
  });

  useEffect(() => {
    if (!isEdit || !stateId) return;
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
        if (!cancelled) {
          setLoadError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load state.'
          );
        }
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

  const title = readOnly ? 'View State' : isEdit ? 'Edit State' : 'Add State';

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
        <div className="page-header-copy">
          <h2 className="h4 mb-0">{title}</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">State master</p>
        </div>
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
                stateCode: values.stateCode.trim() || null,
                stateName: values.stateName.trim(),
                countryId: Number(values.countryId),
                status: values.status,
              };
              if (isEdit && stateId) await placeStateApi.update(stateId, payload);
              else await placeStateApi.create(payload);
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(
                ((err as { response?: { data?: { message?: string } } })?.response?.data
                  ?.message) ?? 'Unable to save state.'
              );
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, setFieldValue }) => (
            <Form className="branch-form">
              {status ? <div className="alert alert-danger py-2">{status}</div> : null}
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label branch-form-label">
                    Country <span className="req">*</span>
                  </label>
                  <Field
                    as="select"
                    name="countryId"
                    className="form-select"
                    disabled={readOnly}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                      void setFieldValue('countryId', e.target.value);
                      setCountryId(e.target.value);
                    }}
                  >
                    <option value="">Select country</option>
                    {countries.map((c) => (
                      <option key={c.countryId} value={String(c.countryId)}>
                        {c.countryName}
                      </option>
                    ))}
                  </Field>
                  <div className="text-danger small">
                    <ErrorMessage name="countryId" />
                  </div>
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">State Code</label>
                  <Field
                    name="stateCode"
                    className="form-control"
                    placeholder="Auto ST###"
                    disabled={readOnly || isEdit}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">
                    State Name <span className="req">*</span>
                  </label>
                  <Field name="stateName" className="form-control" disabled={readOnly} />
                  <div className="text-danger small">
                    <ErrorMessage name="stateName" />
                  </div>
                </div>
                <div className="col-md-3">
                  <label className="form-label branch-form-label">Status</label>
                  <Field as="select" name="status" className="form-select" disabled={readOnly}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </Field>
                </div>
              </div>
              {!readOnly ? (
                <div className="d-flex gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => navigate(LIST_PATH)}
                  >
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
