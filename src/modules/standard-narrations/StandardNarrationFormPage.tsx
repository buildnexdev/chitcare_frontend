import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FileText, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  buildStandardNarrationEntryPayload,
  emptyStandardNarrationEntry,
  standardNarrationApi,
  standardNarrationEntryFromDetail,
  type StandardNarrationEntryValues,
} from '../../services/standardNarrationService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/standard-narrations';

type FormMode = 'create' | 'edit' | 'view';

type StandardNarrationFormPageProps = {
  mode: FormMode;
  narrationId?: number;
};

const schema = Yup.object({
  narration: Yup.string().trim().required('Narration is required'),
  ledgerAccountId: Yup.string().nullable(),
});

export default function StandardNarrationFormPage({
  mode,
  narrationId,
}: StandardNarrationFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Standard Narration'
      : mode === 'edit'
        ? 'Edit Standard Narration'
        : 'Standard Narration Entry';

  const description =
    mode === 'edit'
      ? 'Update narration text and optional linked account.'
      : mode === 'view'
        ? 'View standard narration details.'
        : 'Create a standard narration with optional account mapping.';

  const loadAccounts = useCallback(async () => {
    try {
      const result = await accountApi.list({ page: 1, pageSize: 300, status: 'Active' });
      setAccounts(result.data ?? []);
    } catch {
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const [initialValues, setInitialValues] = useState<StandardNarrationEntryValues>(
    emptyStandardNarrationEntry()
  );

  useEffect(() => {
    if (!isEdit || !narrationId || Number.isNaN(narrationId)) {
      setLoading(false);
      setInitialValues(emptyStandardNarrationEntry());
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await standardNarrationApi.get(narrationId);
        if (!cancelled) setInitialValues(standardNarrationEntryFromDetail(data));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load standard narration.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [narrationId, isEdit]);

  const formKey = useMemo(
    () => (isEdit ? `edit-${narrationId}-${initialValues.narration.slice(0, 20)}` : 'create'),
    [initialValues.narration, isEdit, narrationId]
  );

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading standard narration...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Standard Narration List" />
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
        backLabel="Back to Standard Narration List"
      />

      <Formik
        key={formKey}
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = buildStandardNarrationEntryPayload(values);
            if (mode === 'edit' && narrationId) {
              await standardNarrationApi.update(narrationId, payload);
              setSuccessMessage('Standard narration updated successfully.');
            } else {
              await standardNarrationApi.create(payload);
              setSuccessMessage('Standard narration saved successfully.');
              helpers.resetForm({ values: emptyStandardNarrationEntry() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save standard narration.'));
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
                  <FileText size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Narration Details</h3>
                  <p className="emp-entry-card-sub mb-0">Narration text and optional account</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">
                    Narration <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="textarea"
                    name="narration"
                    className="form-control"
                    rows={4}
                    placeholder="Enter narration text"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="narration" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Account Name</label>
                  <Field
                    as="select"
                    name="ledgerAccountId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">Select account (optional)</option>
                    {accounts.map((account) => (
                      <option key={account.accountId} value={account.accountId}>
                        {account.accountName}
                        {account.accountCode ? ` (${account.accountCode})` : ''}
                      </option>
                    ))}
                  </Field>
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
                  if (readOnly) {
                    navigate(LIST_PATH);
                    return;
                  }
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({
                    values:
                      mode === 'edit' ? initialValues : emptyStandardNarrationEntry(),
                  });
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