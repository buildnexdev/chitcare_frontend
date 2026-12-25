/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trbook entry form page for the staff tr books.
 */
import { Formik, Form, Field, type FieldProps } from 'formik';
import { BookMarked, Hash } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
  buildStaffTRBookEntryPayload,
  emptyStaffTRBookEntry,
  staffTrBookEntryApi,
  type StaffTRBookEntryRecord,
  type StaffTRBookEntryValues,
} from '../../services/staffTrBookService';

const LIST_PATH = '/masters/tr-book-entries';
const MAX_RECEIPT_NO = 99999999;

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit';

/*
 * This function is used to define the TRBookEntryFormPageProps type.
*/
type TRBookEntryFormPageProps = {
  mode: FormMode;
  entryId?: number;
};

/*
 * This function is used to define the wholeNumber type.
*/
const wholeNumber = (label: string) =>
  Yup.number()
    .transform((value, original) => (original === '' ? undefined : value))
    .typeError(`${label} must be a number`)
    .integer(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`)
    .max(MAX_RECEIPT_NO, `${label} is too large`)
    .required(`${label} is required`);

const schema = Yup.object({
  bookSeries: Yup.string()
    .trim()
    .required('Book Series is required')
    .max(50, 'Book Series must be at most 50 characters')
    .matches(
      /^[A-Za-z0-9][A-Za-z0-9 _/-]*$/,
      'Use letters, numbers, space, - _ / only'
    ),
  bookNo: wholeNumber('Book No'),
  fromNo: wholeNumber('Receipt From'),
  toNo: wholeNumber('Receipt To').moreThan(
    Yup.ref('fromNo'),
    'Receipt To must be greater than Receipt From'
  ),
});

/*
 * This function is used to define the DigitsField type.
*/
function DigitsField({
  name,
  placeholder,
  disabled,
}: {
  name: keyof StaffTRBookEntryValues;
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <Field name={name}>
      {({ field, form, meta }: FieldProps<string, StaffTRBookEntryValues>) => (
        <input
          {...field}
          id={name}
          className={`form-control${meta.touched && meta.error ? ' is-invalid' : ''}`}
          placeholder={placeholder}
          inputMode="numeric"
          maxLength={8}
          disabled={disabled}
          onChange={(event) =>
            void form.setFieldValue(name, event.target.value.replace(/\D/g, ''))
          }
        />
      )}
    </Field>
  );
}

/*
 * This function is used to define the TRBookEntryFormPage type.
*/
export default function TRBookEntryFormPage({ mode, entryId }: TRBookEntryFormPageProps) {
  const navigate = useNavigate();
  const isEdit = mode === 'edit';

  const [detail, setDetail] = useState<StaffTRBookEntryRecord | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const locked = Boolean(detail?.isIssued);

  return (
    <MasterFormShell
      codeEntity="staffTrBook"
      codeRecordId={entryId}
      uniqueCodeLabel="TR Book Code"
      icon={<BookMarked size={18} />}
      title={isEdit ? 'Edit TR Book' : 'Register TR Book'}
      subtitle={
        isEdit
          ? 'Update the staff receipt book series, number and receipt range.'
          : 'Register a staff receipt book with its series, book number and receipt range.'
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
              const payload = buildStaffTRBookEntryPayload(values);
              const label = `${values.bookSeries.trim()} / Book ${values.bookNo}`;
              if (isEdit && entryId) {
                await staffTrBookEntryApi.update(entryId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `TR book entry "${label}" updated successfully.` },
                });
              } else {
                await staffTrBookEntryApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `TR book entry "${label}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              const message = getApiMessage(err, 'Unable to save TR book entry.');
              helpers.setStatus(message);
              notifyError('Save failed', message);
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, isSubmitting, status, dirty }) => {
            const from = Number(values.fromNo);
            const to = Number(values.toNo);
            const leaves = values.fromNo && values.toNo && to > from ? to - from + 1 : 0;
            return (
              <Form noValidate>
                <MasterSection
                  icon={<BookMarked size={14} />}
                  title="Book Details"
                  hint={
                    locked
                      ? 'This book is already issued to a staff member, so Series and Book No are locked.'
                      : undefined
                  }
                >
                  <div className="row g-2 g-md-3">
                    <div className="col-12 col-md-6">
                      <ReqLabel required htmlFor="bookSeries">
                        Book Series
                      </ReqLabel>
                      <Field
                        id="bookSeries"
                        name="bookSeries"
                        className="form-control"
                        placeholder="e.g. TR1"
                        maxLength={50}
                        disabled={locked}
                      />
                      <MasterFieldError name="bookSeries" />
                    </div>
                    <div className="col-12 col-md-6">
                      <ReqLabel required htmlFor="bookNo">
                        Book No
                      </ReqLabel>
                      <DigitsField name="bookNo" placeholder="e.g. 1" disabled={locked} />
                      <MasterFieldError name="bookNo" />
                    </div>
                  </div>
                </MasterSection>

                <MasterSection
                  icon={<Hash size={14} />}
                  title="Receipt Range"
                  hint="Receipt numbers must not overlap another book in the same series."
                >
                  <div className="row g-2 g-md-3 align-items-start">
                    <div className="col-12 col-md-4">
                      <ReqLabel required htmlFor="fromNo">
                        Receipt From
                      </ReqLabel>
                      <DigitsField name="fromNo" placeholder="e.g. 1" />
                      <MasterFieldError name="fromNo" />
                    </div>
                    <div className="col-12 col-md-4">
                      <ReqLabel required htmlFor="toNo">
                        Receipt To
                      </ReqLabel>
                      <DigitsField name="toNo" placeholder="e.g. 100" />
                      <MasterFieldError name="toNo" />
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="mc-stat is-blue mt-md-4">
                        <span>Total Leaves</span>
                        <strong>{leaves || '—'}</strong>
                      </div>
                    </div>
                  </div>
                </MasterSection>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status as string | null}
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
