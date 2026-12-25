/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the footer entry form page for the utilities footers.
 */
import { Field, Form, Formik } from 'formik';
import { Eye, PanelBottom, TextCursorInput } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptyReportFooterForm,
  reportFooterApi,
  type ReportFooterFormValues,
} from '../../../services/reportFooterService';
import './footers.css';

const LIST_PATH = '/utilities/footers/footers-entry-list';
const COLUMN_MAX = 150;
const COLUMNS = ['column1', 'column2', 'column3', 'column4', 'column5', 'column6'] as const;

/*
 * This function is used to define the column type.
*/
const column = () =>
  Yup.string().trim().max(COLUMN_MAX, `Maximum ${COLUMN_MAX} characters`);

const schema = Yup.object({
  column1: column().test('any-column', 'Enter at least one footer column', function () {
    const parent = (this.parent ?? {}) as Partial<ReportFooterFormValues>;
    return COLUMNS.some((key) => String(parent[key] ?? '').trim() !== '');
  }),
  column2: column(),
  column3: column(),
  column4: column(),
  column5: column(),
  column6: column(),
});

/*
 * This function is used to define the FooterEntryFormPage type.
*/
export default function FooterEntryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const footerId = id ? Number(id) : null;
  const isEdit = footerId !== null && !Number.isNaN(footerId);

  const [initialValues, setInitialValues] = useState<ReportFooterFormValues>(emptyReportFooterForm());
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || footerId === null) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const record = await reportFooterApi.get(footerId);
        if (!cancelled) {
          setInitialValues({
            column1: record.column1 ?? '',
            column2: record.column2 ?? '',
            column3: record.column3 ?? '',
            column4: record.column4 ?? '',
            column5: record.column5 ?? '',
            column6: record.column6 ?? '',
          });
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load footer.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, footerId]);

  return (
    <MasterFormShell
      codeEntity="footer"
      codeRecordId={footerId}
      uniqueCodeLabel="Footer Code"
      icon={<PanelBottom size={18} />}
      title={isEdit ? 'Edit Footer' : 'Footers Entry'}
      subtitle={isEdit ? 'Utilities → Footers → Edit Footer' : 'Utilities → Footers → Footers Entry'}
      listPath={LIST_PATH}
    >
      {loading || loadError ? (
        <MasterFormState loading={loading} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            helpers.setStatus(null);
            const payload = {
              column1: values.column1.trim(),
              column2: values.column2.trim(),
              column3: values.column3.trim(),
              column4: values.column4.trim(),
              column5: values.column5.trim(),
              column6: values.column6.trim(),
            };
            try {
              if (isEdit && footerId) {
                await reportFooterApi.update(footerId, payload);
                navigate(LIST_PATH, { state: { flash: 'Footer updated successfully.' } });
              } else {
                await reportFooterApi.create(payload);
                navigate(LIST_PATH, { state: { flash: 'Footer saved successfully.' } });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save footer.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, isSubmitting, status, dirty }) => (
            <Form noValidate>
              <MasterSection
                icon={<TextCursorInput size={15} />}
                title="Footer Columns"
                hint="Each column is printed as one signature block at the bottom of reports (e.g. Accountant, Branch Manager). Fill at least one column; empty columns are left blank."
              >
                <div className="row g-2 g-md-3">
                  {COLUMNS.map((key, index) => (
                    <div className="col-12 col-md-6 col-xl-4" key={key}>
                      <ReqLabel required={index === 0} htmlFor={key}>
                        Column {index + 1}
                      </ReqLabel>
                      <Field
                        id={key}
                        name={key}
                        maxLength={COLUMN_MAX}
                        placeholder={index === 0 ? 'e.g. Accountant' : 'Optional'}
                        className={`form-control${touched[key] && errors[key] ? ' is-invalid' : ''}`}
                        disabled={isSubmitting}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name={key} />
                        <small className="text-muted ms-auto">
                          {values[key].length}/{COLUMN_MAX}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              </MasterSection>

              <MasterSection
                icon={<Eye size={15} />}
                title="Preview"
                hint="How the footer will appear on printed reports."
              >
                <div className="ft-preview" aria-label="Footer preview">
                  {COLUMNS.map((key) => (
                    <div key={key} className={`ft-preview-cell${values[key].trim() ? '' : ' is-empty'}`}>
                      <span className="ft-preview-line" aria-hidden="true" />
                      <span className="ft-preview-text">{values[key].trim() || '—'}</span>
                    </div>
                  ))}
                </div>
              </MasterSection>

              <MasterFormActions
                submitting={isSubmitting}
                status={status as string | null}
                saveLabel={isEdit ? 'Update' : 'Save'}
                onCancel={() => {
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  navigate(LIST_PATH);
                }}
              />
            </Form>
          )}
        </Formik>
      )}
    </MasterFormShell>
  );
}
