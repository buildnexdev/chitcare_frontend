import { Formik, Form, Field } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptyReportFooterForm,
  reportFooterApi,
  type ReportFooterFormValues,
} from '../../../services/reportFooterService';
import '../../../styles/member-receipt.css';

const LIST_PATH = '/utilities/footers/footers-entry-list';

const schema = Yup.object({
  column1: Yup.string().trim().max(150),
  column2: Yup.string().trim().max(150),
  column3: Yup.string().trim().max(150),
  column4: Yup.string().trim().max(150),
  column5: Yup.string().trim().max(150),
  column6: Yup.string().trim().max(150),
});

export default function FooterEntryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const footerId = id ? Number(id) : null;
  const isEdit = footerId !== null && !Number.isNaN(footerId);

  const [initialValues, setInitialValues] = useState<ReportFooterFormValues>(emptyReportFooterForm());
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="emp-page">
        <PageHeader title="Footer Details" description="Loading…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title="Footer Details" description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title="Footer Details"
        description="Utilities → Footers → Footers Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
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
              setSuccessMessage('Footer updated successfully.');
            } else {
              await reportFooterApi.create(payload);
              setSuccessMessage('Footer saved successfully.');
            }
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save footer.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, resetForm }) => (
          <Form className="member-receipt-form">
            {typeof status === 'string' && status ? (
              <div className="alert alert-danger py-2 mb-0">{status}</div>
            ) : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}

            <div className="member-receipt-panel mb-3" style={{ maxWidth: 640, margin: '0 auto' }}>
              <h6 className="member-receipt-panel-title text-warning text-uppercase">
                Footer Details
              </h6>
              {[1, 2, 3, 4, 5, 6].map((index) => (
                <div className="mb-3" key={index}>
                  <label className="form-label small mb-1">Column - {index}</label>
                  <Field name={`column${index}`} className="form-control" />
                </div>
              ))}
            </div>

            <div className="d-flex flex-wrap gap-2 justify-content-center">
              <button type="submit" className="btn btn-primary d-inline-flex align-items-center gap-2" disabled={isSubmitting}>
                <Save size={15} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => {
                  resetForm({ values: emptyReportFooterForm() });
                  setSuccessMessage(null);
                  navigate(LIST_PATH);
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <Link to={LIST_PATH} className="btn btn-outline-primary d-inline-flex align-items-center gap-2">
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