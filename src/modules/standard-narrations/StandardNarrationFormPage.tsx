/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the standard narration form page for the standard narrations.
 */
import { Formik, Form, Field } from 'formik';
import { MessageSquareText } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  buildStandardNarrationEntryPayload,
  emptyStandardNarrationEntry,
  standardNarrationApi,
  standardNarrationEntryFromDetail,
  type StandardNarrationEntryValues,
} from '../../services/standardNarrationService';

const LIST_PATH = '/masters/standard-narrations';
const NARRATION_MAX = 500;

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the StandardNarrationFormPageProps type.
*/
type StandardNarrationFormPageProps = {
  mode: FormMode;
  narrationId?: number;
};

const schema = Yup.object({
  narration: Yup.string()
    .trim()
    .required('Narration is required')
    .min(3, 'Enter at least 3 characters')
    .max(NARRATION_MAX, `Maximum ${NARRATION_MAX} characters`),
  ledgerAccountId: Yup.string().nullable(),
});

/*
 * This function is used to define the StandardNarrationFormPage type.
*/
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
  const [initialValues, setInitialValues] = useState<StandardNarrationEntryValues>(
    emptyStandardNarrationEntry()
  );

  const title =
    mode === 'view'
      ? 'View Standard Narration'
      : mode === 'edit'
        ? 'Edit Standard Narration'
        : 'Standard Narration Entry';

  const subtitle =
    mode === 'edit'
      ? 'Update narration text and optional linked account.'
      : mode === 'view'
        ? 'Standard narration details.'
        : 'Create a reusable narration with optional account mapping.';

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

  return (
    <MasterFormShell
      codeEntity="narration"
      codeRecordId={narrationId}
      uniqueCodeLabel="Narration Code"
      uniqueCode={initialValues.narrationCode}
      icon={<MessageSquareText size={18} />}
      title={title}
      subtitle={subtitle}
      listPath={LIST_PATH}
    >
      {loading || loadError ? (
        <MasterFormState loading={loading} error={loadError} />
      ) : (
        <Formik
          key={formKey}
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const payload = buildStandardNarrationEntryPayload(values);
              if (mode === 'edit' && narrationId) {
                await standardNarrationApi.update(narrationId, payload);
                navigate(LIST_PATH, {
                  state: { flash: 'Standard narration updated successfully.' },
                });
              } else {
                await standardNarrationApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: 'Standard narration created successfully.' },
                });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save standard narration.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, isSubmitting, status, dirty }) => (
            <Form noValidate>
              <MasterSection icon={<MessageSquareText size={14} />} title="Narration Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-lg-8">
                    <ReqLabel required htmlFor="narration">
                      Narration
                    </ReqLabel>
                    <Field
                      as="textarea"
                      id="narration"
                      name="narration"
                      className="form-control"
                      rows={4}
                      maxLength={NARRATION_MAX}
                      placeholder="Enter narration text"
                      disabled={readOnly}
                    />
                    <div className="d-flex justify-content-between">
                      <MasterFieldError name="narration" />
                      <small className="text-muted ms-auto">
                        {values.narration.length}/{NARRATION_MAX}
                      </small>
                    </div>
                  </div>
                  <div className="col-12 col-lg-4">
                    <ReqLabel htmlFor="ledgerAccountId">Account Name</ReqLabel>
                    <Field
                      as="select"
                      id="ledgerAccountId"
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
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status as string | null}
                onCancel={() => {
                  if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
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
