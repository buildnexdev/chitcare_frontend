/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit cause form page for the suite file masters suit causes.
 */
import { Formik, Form, Field } from 'formik';
import { ClipboardList } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  emptySuitCauseForm,
  suitCauseApi,
  type SuitCauseFormValues,
  type SuitCauseRecord,
} from '../../../services/suitCauseService';

const LIST_PATH = '/suite-file-masters/suit-causes';

const schema = Yup.object({
  suitCauseName: Yup.string().trim().required('Suit cause is required').max(150),
  description: Yup.string().trim().max(500),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: SuitCauseRecord): SuitCauseFormValues => ({
  suitCauseCode: record.suitCauseCode ?? '',
  suitCauseName: record.suitCauseName ?? '',
  description: record.description ?? '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the SuitCauseFormPage type.
*/
export default function SuitCauseFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1' || location.pathname.endsWith('/view');
  const suitCauseId = id ? Number(id) : null;
  const isEdit = suitCauseId !== null && !Number.isNaN(suitCauseId);

  const [record, setRecord] = useState<SuitCauseRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const title = readOnly ? 'View Suit Cause' : isEdit ? 'Edit Suit Cause' : 'Add Suit Cause';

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

  return (
    <MasterFormShell
      icon={<ClipboardList size={18} />}
      title={title}
      subtitle="Legal action categories such as cheque bounce, criminal case or original suit."
      listPath={LIST_PATH}
      listLabel="Suit Causes"
    >
      <MasterFormState loading={isEdit && loadingRecord} error={loadError} />
      {!(isEdit && loadingRecord) && !loadError ? (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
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
              } else {
                await suitCauseApi.create(payload);
              }
              navigate(LIST_PATH, {
                state: { flash: `Suit cause ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save suit cause.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status }) => (
            <Form noValidate>
              <MasterSection icon={<ClipboardList size={15} />} title="Suit Cause Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className="col-12 col-md-4">
                      <ReqLabel htmlFor="suitCauseCode">Code</ReqLabel>
                      <Field
                        id="suitCauseCode"
                        name="suitCauseCode"
                        className="form-control"
                        disabled
                      />
                    </div>
                  ) : null}
                  <div className={isEdit ? 'col-12 col-md-8' : 'col-12 col-md-6'}>
                    <ReqLabel required htmlFor="suitCauseName">
                      Suit Cause
                    </ReqLabel>
                    <Field
                      id="suitCauseName"
                      name="suitCauseName"
                      className="form-control"
                      placeholder="e.g. Cheque Bounce"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="suitCauseName" />
                  </div>
                  <div className="col-12">
                    <ReqLabel htmlFor="description">Description</ReqLabel>
                    <Field
                      as="textarea"
                      id="description"
                      name="description"
                      rows={3}
                      className="form-control"
                      placeholder="Optional notes about when this cause applies"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="description" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Suit Cause' : 'Save Suit Cause'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
