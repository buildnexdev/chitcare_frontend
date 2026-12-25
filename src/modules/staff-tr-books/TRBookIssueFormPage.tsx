/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trbook issue form page for the staff tr books.
 */
import { Formik, Form, Field } from 'formik';
import { BookOpenCheck, UserRound } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { notifyError } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  buildStaffTRBookIssuePayload,
  emptyStaffTRBookIssue,
  staffTrBookIssueApi,
  type StaffTRBookIssueRecord,
  type StaffTRBookIssueValues,
  type StaffTRBookLookupItem,
  type StaffTRBookStaffOption,
} from '../../services/staffTrBookService';

const LIST_PATH = '/masters/tr-book-issues';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit';

/*
 * This function is used to define the TRBookIssueFormPageProps type.
*/
type TRBookIssueFormPageProps = {
  mode: FormMode;
  issueId?: number;
};

/*
 * This function is used to define the todayIso type.
*/
const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
};

const schema = Yup.object({
  bookSeries: Yup.string().trim().required('Book Series is required'),
  entryId: Yup.string().required('Book No is required'),
  bookNo: Yup.string(),
  allottedDate: Yup.string()
    .required('Allotted Date is required')
    .test('not-future', 'Allotted Date cannot be in the future', (value) =>
      value ? value <= todayIso() : true
    ),
  allottedToStaffId: Yup.string().required('Allotted To is required'),
});

/*
 * This function is used to define the staffLabel type.
*/
const staffLabel = (item: StaffTRBookStaffOption) => {
  const name = [item.namePrefix, item.staffName].filter(Boolean).join(' ').trim() || item.staffCode;
  return item.staffCode ? `${item.staffCode} - ${name}` : name;
};

/*
 * This function is used to define the TRBookIssueFormPage type.
*/
export default function TRBookIssueFormPage({ mode, issueId }: TRBookIssueFormPageProps) {
  const navigate = useNavigate();
  const isEdit = mode === 'edit';

  const [detail, setDetail] = useState<StaffTRBookIssueRecord | null>(null);
  const [seriesOptions, setSeriesOptions] = useState<string[]>([]);
  const [bookOptions, setBookOptions] = useState<StaffTRBookLookupItem[]>([]);
  const [staffOptions, setStaffOptions] = useState<StaffTRBookStaffOption[]>([]);
  const [lookupsLoaded, setLookupsLoaded] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadLookups = useCallback(async () => {
    try {
      const [series, staff] = await Promise.all([
        staffTrBookIssueApi.lookupSeries(),
        staffTrBookIssueApi.lookupStaff(),
      ]);
      setSeriesOptions(series);
      setStaffOptions(staff);
    } catch (err: unknown) {
      setSeriesOptions([]);
      setStaffOptions([]);
      notifyError('Unable to load options', getApiMessage(err, 'Unable to load book series or staff.'));
    } finally {
      setLookupsLoaded(true);
    }
  }, []);

  const loadBooks = useCallback(async (bookSeries: string, includeEntryId?: number) => {
    if (!bookSeries) {
      setBookOptions([]);
      return;
    }
    try {
      setBookOptions(await staffTrBookIssueApi.lookupBooks(bookSeries, includeEntryId));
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
    if (!detail) return { ...emptyStaffTRBookIssue(), allottedDate: todayIso() };
    return {
      bookSeries: detail.bookSeries ?? '',
      entryId: String(detail.entryId ?? ''),
      bookNo: String(detail.bookNo ?? ''),
      allottedDate: detail.allottedDate ? String(detail.allottedDate).slice(0, 10) : '',
      allottedToUserId: detail.allottedToUserId ? String(detail.allottedToUserId) : '',
      allottedToStaffId: detail.allottedToStaffId
        ? String(detail.allottedToStaffId)
        : String(
            staffOptions.find((item) => item.userId && item.userId === detail.allottedToUserId)?.staffId ?? ''
          ),
    };
  }, [detail, staffOptions]);

  return (
    <MasterFormShell
      codeEntity="staffTrIssue"
      codeRecordId={issueId}
      uniqueCodeLabel="Issue Code"
      icon={<BookOpenCheck size={18} />}
      title={isEdit ? 'Edit TR Book Allotment' : 'Allot TR Book'}
      subtitle={
        isEdit
          ? 'Update the allotted staff receipt book assignment.'
          : 'Allot an available staff receipt book to a staff member.'
      }
      listPath={LIST_PATH}
    >
      {loading || loadError ? (
        <MasterFormState loading={loading} error={loadError} />
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            helpers.setStatus(null);
            try {
              const payload = buildStaffTRBookIssuePayload(values);
              const label = `${values.bookSeries} / Book ${values.bookNo}`;
              if (isEdit && issueId) {
                await staffTrBookIssueApi.update(issueId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `TR book issue "${label}" updated successfully.` },
                });
              } else {
                await staffTrBookIssueApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `TR book "${label}" issued successfully.` },
                });
              }
            } catch (err: unknown) {
              const message = getApiMessage(err, 'Unable to save TR book issue.');
              helpers.setStatus(message);
              notifyError('Save failed', message);
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, isSubmitting, status, dirty, setFieldValue }) => {
            const selectedBook = bookOptions.find(
              (item) => String(item.entryId) === values.entryId
            );
            return (
              <Form noValidate>
                <MasterSection
                  icon={<BookOpenCheck size={14} />}
                  title="Book Selection"
                  hint={
                    lookupsLoaded && seriesOptions.length === 0
                      ? 'No active TR book series found. Create a TR Book Entry first.'
                      : 'Only books that are not already issued are listed.'
                  }
                >
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-md-4">
                      <ReqLabel required htmlFor="bookSeries">
                        Book Series
                      </ReqLabel>
                      <Field
                        as="select"
                        id="bookSeries"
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
                      <MasterFieldError name="bookSeries" />
                    </div>
                    <div className="col-12 col-md-4">
                      <ReqLabel required htmlFor="entryId">
                        Book No
                      </ReqLabel>
                      <Field
                        as="select"
                        id="entryId"
                        name="entryId"
                        className="form-select"
                        disabled={!values.bookSeries}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const nextEntryId = event.target.value;
                          const book = bookOptions.find(
                            (item) => String(item.entryId) === nextEntryId
                          );
                          void setFieldValue('entryId', nextEntryId);
                          void setFieldValue('bookNo', book ? String(book.bookNo) : '');
                        }}
                      >
                        <option value="">
                          {!values.bookSeries
                            ? 'Select a series first'
                            : bookOptions.length === 0
                              ? 'No available books'
                              : 'Select book no'}
                        </option>
                        {bookOptions.map((item) => (
                          <option key={item.entryId} value={item.entryId}>
                            Book {item.bookNo} ({item.fromNo}–{item.toNo})
                          </option>
                        ))}
                      </Field>
                      <MasterFieldError name="entryId" />
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="mc-stat is-blue mt-md-4">
                        <span>Receipt Range</span>
                        <strong>
                          {selectedBook
                            ? `${selectedBook.fromNo} – ${selectedBook.toNo}`
                            : '—'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </MasterSection>

                <MasterSection icon={<UserRound size={14} />} title="Allotment">
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-md-4">
                      <ReqLabel required htmlFor="allottedDate">
                        Allotted Date
                      </ReqLabel>
                      <Field
                        type="date"
                        id="allottedDate"
                        name="allottedDate"
                        className="form-control"
                        max={todayIso()}
                      />
                      <MasterFieldError name="allottedDate" />
                    </div>
                    <div className="col-12 col-md-8">
                      <ReqLabel required htmlFor="allottedToStaffId">
                        Allotted To
                      </ReqLabel>
                      <Field
                        as="select"
                        id="allottedToStaffId"
                        name="allottedToStaffId"
                        className="form-select"
                      >
                        <option value="">Select staff</option>
                        {staffOptions.map((item) => (
                          <option key={item.staffId} value={item.staffId}>
                            {staffLabel(item)}
                          </option>
                        ))}
                        {detail?.allottedToStaffId &&
                        !staffOptions.some((item) => item.staffId === detail.allottedToStaffId) ? (
                          <option value={detail.allottedToStaffId}>
                            {detail.allottedToName ?? `Staff #${detail.allottedToStaffId}`}
                          </option>
                        ) : null}
                      </Field>
                      <MasterFieldError name="allottedToStaffId" />
                    </div>
                  </div>
                </MasterSection>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status as string | null}
                  saveLabel={isEdit ? 'Save' : 'Issue Book'}
                  onCancel={() => {
                    if (dirty && !window.confirm('Discard unsaved changes?')) return;
                    navigate(LIST_PATH);
                  }}
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
