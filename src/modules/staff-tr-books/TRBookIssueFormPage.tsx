import { Formik, Form, Field, ErrorMessage } from 'formik';
import { BookOpenCheck, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { employeeApi, type EmployeeListItem } from '../../services/employeeService';
import {
  buildStaffTRBookIssuePayload,
  emptyStaffTRBookIssue,
  staffTrBookIssueApi,
  type StaffTRBookIssueRecord,
  type StaffTRBookIssueValues,
  type StaffTRBookLookupItem,
} from '../../services/staffTrBookService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/tr-book-issues';

type FormMode = 'create' | 'edit';

type TRBookIssueFormPageProps = {
  mode: FormMode;
  issueId?: number;
};

const schema = Yup.object({
  bookSeries: Yup.string().trim().required('Book Series is required'),
  entryId: Yup.string().required('Book No is required'),
  bookNo: Yup.string().required('Book No is required'),
  allottedDate: Yup.string().required('Allotted Date is required'),
  allottedToUserId: Yup.string().required('Allotted To is required'),
});

const staffLabel = (item: EmployeeListItem) => {
  const name =
    item.fullName ||
    `${item.firstName ?? ''} ${item.lastName ?? ''}`.trim() ||
    item.employeeCode ||
    `User #${item.userID}`;
  const code = item.employeeCode ? `${item.employeeCode} - ` : '';
  return `${code}${name}`;
};

export default function TRBookIssueFormPage({ mode, issueId }: TRBookIssueFormPageProps) {
  const isEdit = mode === 'edit';

  const [detail, setDetail] = useState<StaffTRBookIssueRecord | null>(null);
  const [seriesOptions, setSeriesOptions] = useState<string[]>([]);
  const [bookOptions, setBookOptions] = useState<StaffTRBookLookupItem[]>([]);
  const [staffOptions, setStaffOptions] = useState<EmployeeListItem[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = isEdit ? 'Edit TR Book Issue' : 'TRBOOK ENTRY';
  const description = isEdit
    ? 'Update the allotted staff receipt book assignment.'
    : 'Allot a staff receipt book to a specified person.';

  const loadLookups = useCallback(async () => {
    try {
      const [series, staffResult] = await Promise.all([
        staffTrBookIssueApi.lookupSeries(),
        employeeApi.list({ page: 1, pageSize: 200 }),
      ]);
      setSeriesOptions(series);
      setStaffOptions(staffResult.data ?? []);
    } catch {
      setSeriesOptions([]);
      setStaffOptions([]);
    }
  }, []);

  const loadBooks = useCallback(async (bookSeries: string, includeEntryId?: number) => {
    if (!bookSeries) {
      setBookOptions([]);
      return;
    }
    try {
      const books = await staffTrBookIssueApi.lookupBooks(bookSeries, includeEntryId);
      setBookOptions(books);
    } catch {
      setBookOptions([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !issueId || Number.isNaN(issueId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await staffTrBookIssueApi.get(issueId);
        if (cancelled) return;
        setDetail(data);
        await loadBooks(data.bookSeries, data.entryId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load TR book issue.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [issueId, isEdit, loadBooks]);

  const initialValues = useMemo((): StaffTRBookIssueValues => {
    if (!detail) return emptyStaffTRBookIssue();
    return {
      bookSeries: detail.bookSeries ?? '',
      entryId: String(detail.entryId ?? ''),
      bookNo: String(detail.bookNo ?? ''),
      allottedDate: detail.allottedDate ? String(detail.allottedDate).slice(0, 10) : '',
      allottedToUserId: String(detail.allottedToUserId ?? ''),
    };
  }, [detail]);

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading TR book issue...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to TR Book Issue List" />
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
        backLabel="Back to TR Book Issue List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = buildStaffTRBookIssuePayload(values);
            if (isEdit && issueId) {
              await staffTrBookIssueApi.update(issueId, payload);
              setSuccessMessage('TR book issue updated successfully.');
            } else {
              await staffTrBookIssueApi.create(payload);
              setSuccessMessage('TR book issue saved successfully.');
              helpers.resetForm({ values: emptyStaffTRBookIssue() });
              setBookOptions([]);
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save TR book issue.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, isSubmitting, status, resetForm, dirty, setFieldValue }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <BookOpenCheck size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">General Information</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Book series, book number, allotted date, and allotted staff
                  </p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Book Series <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="bookSeries"
                    className="form-select"
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      const nextSeries = event.target.value;
                      void setFieldValue('bookSeries', nextSeries);
                      void setFieldValue('entryId', '');
                      void setFieldValue('bookNo', '');
                      void loadBooks(nextSeries, isEdit ? detail?.entryId : undefined);
                    }}
                  >
                    <option value="">Select book series</option>
                    {seriesOptions.map((series) => (
                      <option key={series} value={series}>
                        {series}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="bookSeries" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Book No <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="entryId"
                    className="form-select"
                    disabled={!values.bookSeries}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      const nextEntryId = event.target.value;
                      const selectedBook = bookOptions.find(
                        (item) => String(item.entryId) === nextEntryId
                      );
                      void setFieldValue('entryId', nextEntryId);
                      void setFieldValue(
                        'bookNo',
                        selectedBook ? String(selectedBook.bookNo) : ''
                      );
                    }}
                  >
                    <option value="">Select book no</option>
                    {bookOptions.map((item) => (
                      <option key={item.entryId} value={item.entryId}>
                        {item.bookNo} ({item.fromNo}–{item.toNo})
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="entryId" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Allotted Date <span className="text-danger">*</span>
                  </label>
                  <Field type="date" name="allottedDate" className="form-control" />
                  <ErrorMessage
                    name="allottedDate"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Allotted To <span className="text-danger">*</span>
                  </label>
                  <Field as="select" name="allottedToUserId" className="form-select">
                    <option value="">Select staff</option>
                    {staffOptions.map((item) => (
                      <option key={item.userID} value={item.userID}>
                        {staffLabel(item)}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="allottedToUserId"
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
                  resetForm({ values: isEdit ? initialValues : emptyStaffTRBookIssue() });
                  setSuccessMessage(null);
                  if (isEdit && detail) {
                    void loadBooks(detail.bookSeries, detail.entryId);
                  } else {
                    setBookOptions([]);
                  }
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
