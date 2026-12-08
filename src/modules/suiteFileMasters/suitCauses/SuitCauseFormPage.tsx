import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, Scale, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptySuitCauseForm,
  suitCauseApi,
  type SuitCauseFormValues,
  type SuitCauseRecord,
} from '../../../services/suitCauseService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/suite-file-masters/suit-causes';

const schema = Yup.object({
  suitCauseName: Yup.string().trim().required('Suit cause is required').max(150),
});

const recordToForm = (record: SuitCauseRecord): SuitCauseFormValues => ({
  suitCauseCode: record.suitCauseCode ?? '',
  suitCauseName: record.suitCauseName ?? '',
  description: record.description ?? '',
  status: record.status ?? 'Active',
});

export default function SuitCauseFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const suitCauseId = id ? Number(id) : null;
  const isEdit = suitCauseId !== null && !Number.isNaN(suitCauseId);

  const [record, setRecord] = useState<SuitCauseRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly
    ? 'View Suit Cause'
    : isEdit
      ? 'Edit Suit Cause Entry'
      : 'New Suit Cause Entry';
  const description = readOnly
    ? 'View suit cause category details.'
    : isEdit
      ? 'Update the suit cause name.'
      : 'Create a suit cause category such as cheque bounce, criminal case, or original suit.';

  useEffect(() => {
    if (!isEdit || !suitCauseId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void suitCauseApi
      .get(suitCauseId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load suit cause.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, suitCauseId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptySuitCauseForm()),
    [record]
  );

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading suit cause...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Suit Causes List" />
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
        backLabel="Back to Suit Causes List"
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
              suitCauseCode: values.suitCauseCode.trim() || null,
              suitCauseName: values.suitCauseName.trim(),
              description: values.description.trim() || null,
              status: values.status || 'Active',
            };
            if (isEdit && suitCauseId) {
              await suitCauseApi.update(suitCauseId, payload);
              setSuccessMessage('Suit cause updated successfully.');
            } else {
              await suitCauseApi.create(payload);
              setSuccessMessage('Suit cause saved successfully.');
              helpers.resetForm({ values: emptySuitCauseForm() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save suit cause.'));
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
                  <Scale size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Suit Cause Details</h3>
                  <p className="emp-entry-card-sub mb-0">Legal action category name</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-8">
                  <label className="form-label">
                    Suit Cause <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="suitCauseName"
                    className="form-control"
                    placeholder="e.g. DEF PAY"
                    disabled={readOnly}
                  />
                  <ErrorMessage
                    name="suitCauseName"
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
                  resetForm({ values: isEdit ? initialValues : emptySuitCauseForm() });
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
