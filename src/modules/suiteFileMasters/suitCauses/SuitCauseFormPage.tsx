/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Suit cause entry matched to Chit Group Entry.
 */
import { Formik, Form, Field } from 'formik';
import { ClipboardList } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptySuitCauseForm,
  suitCauseApi,
  type SuitCauseFormValues,
  type SuitCauseRecord,
} from '../../../services/suitCauseService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/legal-entry.css';
import { EntryError, EntryRow, LegalEntryActions } from '../legalEntry';

const LIST_PATH = '/suite-file-masters/suit-causes';

const schema = Yup.object({
  suitCauseName: Yup.string().trim().required('Suit cause is required').max(150),
  description: Yup.string().trim().max(500),
});

const recordToForm = (record: SuitCauseRecord): SuitCauseFormValues => ({
  suitCauseCode: record.suitCauseCode ?? '',
  suitCauseName: record.suitCauseName ?? '',
  description: record.description ?? '',
  status: record.status ?? 'Active',
});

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

  if (isEdit && loadingRecord) {
    return (
      <div className="cg-entry-page legal-entry-page">
        <div className="legal-entry-state">
          <LoadingSpinner label="Loading suit cause…" size="sm" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page legal-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page">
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
          <Form className="cg-entry-form" noValidate>
            <div className="entry-titlebar">
              <h2 className="cg-entry-title">
                <span className="cg-entry-title-line" aria-hidden="true" />
                <ClipboardList size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode
                entity="suitCause"
                label="Suit Cause Code"
                value={record?.suitCauseCode}
                recordId={suitCauseId}
              />
            </div>

            {status ? <div className="cg-entry-alert">{status}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <ClipboardList size={15} aria-hidden="true" />
                Suit Cause Details
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Suit Cause" required>
                    <Field name="suitCauseName" type="text" placeholder="e.g. Cheque Bounce" disabled={readOnly} />
                    <EntryError name="suitCauseName" />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Description">
                    <Field
                      as="textarea"
                      name="description"
                      rows={3}
                      placeholder="Optional notes about when this cause applies"
                      disabled={readOnly}
                    />
                    <EntryError name="description" />
                  </EntryRow>
                </div>
              </div>
            </section>

            <LegalEntryActions readOnly={readOnly} submitting={isSubmitting} listPath={LIST_PATH} />
          </Form>
        )}
      </Formik>
    </div>
  );
}
