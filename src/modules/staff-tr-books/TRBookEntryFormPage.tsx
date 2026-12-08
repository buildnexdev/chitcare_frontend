import { Formik, Form, Field, ErrorMessage } from 'formik';
import { BookMarked, List, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  buildStaffTRBookEntryPayload,
  emptyStaffTRBookEntry,
  staffTrBookEntryApi,
  type StaffTRBookEntryRecord,
  type StaffTRBookEntryValues,
} from '../../services/staffTrBookService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/tr-book-entries';

type FormMode = 'create' | 'edit';

type TRBookEntryFormPageProps = {
  mode: FormMode;
  entryId?: number;
};

const schema = Yup.object({
  bookSeries: Yup.string().trim().required('Book Series is required').max(50),
  bookNo: Yup.number()
    .typeError('Book No must be a number')
    .integer('Book No must be a whole number')
    .min(1, 'Book No must be at least 1')
    .required('Book No is required'),
  fromNo: Yup.number()
    .typeError('From must be a number')
    .integer('From must be a whole number')
    .required('From is required'),
  toNo: Yup.number()
    .typeError('To must be a number')
    .integer('To must be a whole number')
    .required('To is required')
    .moreThan(Yup.ref('fromNo'), 'To must be greater than From'),
});

export default function TRBookEntryFormPage({ mode, entryId }: TRBookEntryFormPageProps) {
  const isEdit = mode === 'edit';

  const [detail, setDetail] = useState<StaffTRBookEntryRecord | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = isEdit ? 'Edit TR Book Entry' : 'TR Book Entry';
  const description = isEdit
    ? 'Update the staff receipt book series, number, and range.'
    : 'Create a staff receipt book entry with series, book number, and from/to range.';

  useEffect(() => {
    if (!isEdit || !entryId || Number.isNaN(entryId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await staffTrBookEntryApi.get(entryId);
        if (!cancelled) setDetail(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load TR book entry.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entryId, isEdit]);

  const initialValues = useMemo((): StaffTRBookEntryValues => {
    if (!detail) return emptyStaffTRBookEntry();
    return {
      bookSeries: detail.bookSeries ?? '',
      bookNo: String(detail.bookNo ?? ''),
      fromNo: String(detail.fromNo ?? ''),
      toNo: String(detail.toNo ?? ''),
    };
  }, [detail]);

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading TR book entry...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to TR Book Entry List" />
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
        backLabel="Back to TR Book Entry List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = buildStaffTRBookEntryPayload(values);
            if (isEdit && entryId) {
              await staffTrBookEntryApi.update(entryId, payload);
              setSuccessMessage('TR book entry updated successfully.');
            } else {
              await staffTrBookEntryApi.create(payload);
              setSuccessMessage('TR book entry saved successfully.');
              helpers.resetForm({ values: emptyStaffTRBookEntry() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save TR book entry.'));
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
                  <BookMarked size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">General Information</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Book series, book number, and receipt number range
                  </p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Book Series <span className="text-danger">*</span>
                  </label>
                  <Field name="bookSeries" className="form-control" placeholder="e.g. tr1" />
                  <ErrorMessage name="bookSeries" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Book No <span className="text-danger">*</span>
                  </label>
                  <Field name="bookNo" className="form-control" placeholder="e.g. 1" />
                  <ErrorMessage name="bookNo" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    From <span className="text-danger">*</span>
                  </label>
                  <Field name="fromNo" className="form-control" placeholder="e.g. 1" />
                  <ErrorMessage name="fromNo" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    To <span className="text-danger">*</span>
                  </label>
                  <Field name="toNo" className="form-control" placeholder="e.g. 101" />
                  <ErrorMessage name="toNo" component="div" className="text-danger small" />
                </div>
              </div>
            </div>

            {status ? <div className="alert alert-danger py-2 mb-3">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-3">{successMessage}</div>
            ) : null}

            <div className="emp-entry-actions">
              <button
                type="submit"
                className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                disabled={isSubmitting}
              >
                <Save size={15} />
                {isSubmitting ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                disabled={isSubmitting}
                onClick={() => {
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({ values: isEdit ? initialValues : emptyStaffTRBookEntry() });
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
