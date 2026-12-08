import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  advocateApi,
  emptyAdvocateForm,
  type AdvocateFormValues,
  type AdvocateRecord,
} from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/advocates';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  advocateName: Yup.string().trim().required('Advocate name is required').max(150),
  advocateShort: Yup.string().trim().required('Advocate short is required').max(50),
  appointmentDate: Yup.string().required('Appointment date is required'),
  email: Yup.string().trim().email('Enter a valid email').max(150).nullable(),
});

const recordToForm = (record: AdvocateRecord): AdvocateFormValues => ({
  advocateCode: record.advocateCode ?? '',
  advocateName: record.advocateName ?? '',
  advocateShort: record.advocateShort ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  appointmentDate: record.appointmentDate ? String(record.appointmentDate).slice(0, 10) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  cityName: record.cityName ?? '',
  address1: record.address1 ?? record.address ?? '',
  address2: record.address2 ?? '',
  address3: record.address3 ?? '',
  phoneOff1: record.phoneOff1 ?? '',
  phoneOff2: record.phoneOff2 ?? '',
  phoneRes1: record.phoneRes1 ?? '',
  phoneRes2: record.phoneRes2 ?? '',
  mobile: record.mobile ?? '',
  email: record.email ?? '',
  status: record.status ?? 'Active',
});

export default function AdvocateFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const advocateId = id ? Number(id) : null;
  const isEdit = advocateId !== null && !Number.isNaN(advocateId);

  const [record, setRecord] = useState<AdvocateRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly
    ? 'View Advocate'
    : isEdit
      ? 'Edit Advocate Details Entry'
      : 'New Advocate Details Entry';
  const description = readOnly
    ? 'View advocate information for suite file cases.'
    : isEdit
      ? 'Update advocate contact and appointment details.'
      : 'Create advocate information. One advocate handles one case based on the branch name.';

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
    if (!isEdit || advocateId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await advocateApi.get(advocateId);
        if (!cancelled) setRecord(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load advocate.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [advocateId, isEdit]);

  const initialValues = useMemo((): AdvocateFormValues => {
    if (record) return recordToForm(record);
    return emptyAdvocateForm();
  }, [record]);

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading advocate...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Advocates List" />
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
        backLabel="Back to Advocates List"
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
              advocateCode: values.advocateCode.trim() || null,
              advocateName: values.advocateName.trim(),
              advocateShort: values.advocateShort.trim(),
              branchId: Number(values.branchId),
              appointmentDate: values.appointmentDate,
              cityId: values.cityId ? Number(values.cityId) : null,
              cityName: values.cityName.trim() || null,
              address1: values.address1.trim() || null,
              address2: values.address2.trim() || null,
              address3: values.address3.trim() || null,
              phoneOff1: values.phoneOff1.trim() || null,
              phoneOff2: values.phoneOff2.trim() || null,
              phoneRes1: values.phoneRes1.trim() || null,
              phoneRes2: values.phoneRes2.trim() || null,
              mobile: values.mobile.trim() || null,
              email: values.email.trim() || null,
              status: values.status || 'Active',
            };
            if (isEdit && advocateId) {
              await advocateApi.update(advocateId, payload);
              setSuccessMessage('Advocate updated successfully.');
            } else {
              await advocateApi.create(payload);
              setSuccessMessage('Advocate saved successfully.');
              helpers.resetForm({ values: emptyAdvocateForm() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save advocate.'));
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
                  <UserRound size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Advocate Details</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Appointment, address, and contact information
                  </p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Branch Name <span className="text-danger">*</span>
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
                    Appointment Date <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="appointmentDate"
                    type="date"
                    className="form-control"
                    disabled={readOnly}
                  />
                  <ErrorMessage
                    name="appointmentDate"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Advocate Name <span className="text-danger">*</span>
                  </label>
                  <Field name="advocateName" className="form-control" disabled={readOnly} />
                  <ErrorMessage
                    name="advocateName"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Advocate Short <span className="text-danger">*</span>
                  </label>
                  <Field name="advocateShort" className="form-control" disabled={readOnly} />
                  <ErrorMessage
                    name="advocateShort"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Address1</label>
                  <Field name="address1" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Address2</label>
                  <Field name="address2" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Address3</label>
                  <Field name="address3" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">City</label>
                  <Field name="cityName" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone (OFF1)</label>
                  <Field name="phoneOff1" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone (Off2)</label>
                  <Field name="phoneOff2" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone (RES1)</label>
                  <Field name="phoneRes1" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone (RES2)</label>
                  <Field name="phoneRes2" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Mobile</label>
                  <Field name="mobile" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email-Id</label>
                  <Field name="email" className="form-control" disabled={readOnly} />
                  <ErrorMessage name="email" component="div" className="text-danger small" />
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
                  resetForm({ values: isEdit ? initialValues : emptyAdvocateForm() });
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
