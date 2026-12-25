/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Bank entry starts with IFSC and fills branch details on Enter.
 */
import { Field, Form, Formik, useFormikContext } from 'formik';
import { Landmark } from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { bankApi, emptyBankForm, type BankFormValues } from '../../services/bankService';
import '../../styles/chit-group-entry.css';
import '../../styles/legal-entry.css';
import '../../styles/bank-entry.css';
import { usePlaceFormRecord } from '../places/usePlaceFormRecord';
import { EntryError, EntryRow, LegalEntryActions } from '../suiteFileMasters/legalEntry';
import { bankSchema, bankToForm, buildBankPayload } from './bankForm';

const LIST_PATH = '/masters/banks';
const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/* IfscEntry component */
function IfscEntry({
  readOnly,
  detailsVisible,
  onDetailsVisible,
}: {
  readOnly: boolean;
  detailsVisible: boolean;
  onDetailsVisible: (visible: boolean) => void;
}) {
  const { values, setFieldValue, setFieldTouched } = useFormikContext<BankFormValues>();
  const [busy, setBusy] = useState(false);

  /* Clear details */
  const clearDetails = () => {
    void setFieldValue('bankName', '');
    void setFieldValue('bankBranchName', '');
    void setFieldValue('branchAddress', '');
    void setFieldValue('micrCode', '');
    void setFieldValue('city', '');
    void setFieldValue('district', '');
    void setFieldValue('state', '');
    onDetailsVisible(false);
  };

  /* Lookup */
  const lookup = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!IFSC_PATTERN.test(code)) {
      notifyError('Invalid IFSC', 'Enter a valid 11-character IFSC code first.');
      return;
    }
    setBusy(true);
    try {
      const result = await bankApi.lookupIfsc(code);
      void setFieldValue('ifscCode', code);
      void setFieldValue('bankName', result.bankName || '');
      void setFieldValue('bankBranchName', result.branchName || '');
      void setFieldValue('branchAddress', result.address || '');
      void setFieldValue('micrCode', result.micrCode || '');
      void setFieldValue('city', result.city || '');
      void setFieldValue('district', result.district || '');
      void setFieldValue('state', result.state || '');
      onDetailsVisible(true);
      notifySuccess('Bank details filled from IFSC.');
    } catch (err: unknown) {
      clearDetails();
      notifyError('IFSC lookup failed', getApiMessage(err, 'Unable to look up IFSC code.'));
    } finally {
      setBusy(false);
    }
  };


  return (
    <>
      <EntryRow label="IFSC Code" required>
        <Field name="ifscCode">
          {({ field }: { field: { name: string; value: string; onBlur: (event: unknown) => void } }) => (
            <input
              {...field}
              type="text"
              placeholder="Enter IFSC and press Enter"
              maxLength={11}
              disabled={readOnly || busy}
              autoComplete="off"
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const next = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
                void setFieldValue('ifscCode', next);
                if (detailsVisible) clearDetails();
              }}
              onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                void setFieldTouched('ifscCode', true);
                void lookup(values.ifscCode);
              }}
            />
          )}
        </Field>
        <div className="bank-hint">
          {busy ? 'Fetching bank details…' : 'Press Enter to fetch bank name, branch, address and MICR.'}
        </div>
        <EntryError name="ifscCode" />
      </EntryRow>

      {detailsVisible ? (
        <>
          <EntryRow label="Bank Name" required>
            <Field name="bankName" type="text" disabled={readOnly} />
            <EntryError name="bankName" />
          </EntryRow>
          <EntryRow label="Branch Name" required>
            <Field name="bankBranchName" type="text" disabled={readOnly} />
            <EntryError name="bankBranchName" />
          </EntryRow>
          <EntryRow label="Address">
            <Field as="textarea" name="branchAddress" rows={2} disabled={readOnly} />
          </EntryRow>
          <EntryRow label="MICR Code">
            <Field name="micrCode" type="text" disabled={readOnly} />
          </EntryRow>
        </>
      ) : null}
    </>
  );
}

export default function BankFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    bankApi.get,
    'bank'
  );
  const [detailsVisible, setDetailsVisible] = useState(isEdit);

  const title = readOnly ? 'View Bank' : isEdit ? 'Edit Bank' : 'Add Bank';
  const initialValues = useMemo(
    () => (record ? bankToForm(record) : emptyBankForm()),
    [record]
  );
  const schema = useMemo(() => bankSchema(), []);

  if (loading) {
    return (
      <div className="cg-entry-page legal-entry-page bank-entry-page">
        <div className="legal-entry-state">
          <LoadingSpinner label="Loading bank…" size="sm" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="cg-entry-page legal-entry-page bank-entry-page">
        <div className="cg-entry-alert">{error}</div>
      </div>
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page bank-entry-page">
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          if (!detailsVisible || !values.bankName.trim() || !values.bankBranchName.trim()) {
            helpers.setStatus('Enter IFSC and press Enter to fetch bank details before saving.');
            helpers.setSubmitting(false);
            return;
          }
          helpers.setStatus(null);
          try {
            const payload = buildBankPayload(values);
            if (isEdit && recordId) await bankApi.update(recordId, payload);
            else await bankApi.create(payload);
            navigate(LIST_PATH, {
              state: { flash: `Bank ${isEdit ? 'updated' : 'created'} successfully.` },
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save bank.'));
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
                <Landmark size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode
                entity="bank"
                label="Bank Code"
                value={record?.bankCode}
                recordId={recordId}
              />
            </div>

            {status ? <div className="cg-entry-alert">{status}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <Landmark size={15} aria-hidden="true" />
                Bank Details
              </h3>
              <div className="bank-ifsc-form">
                <IfscEntry
                  readOnly={readOnly}
                  detailsVisible={detailsVisible || Boolean(record)}
                  onDetailsVisible={setDetailsVisible}
                />
              </div>
            </section>

            <LegalEntryActions readOnly={readOnly} submitting={isSubmitting} listPath={LIST_PATH} />
          </Form>
        )}
      </Formik>
    </div>
  );
}
