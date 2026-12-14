/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place bank form page for the places banks.
 */
import { Formik, Form, Field } from 'formik';
import { Landmark } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
  emptyPlaceBankForm,
  placeBankApi,
  type PlaceBankFormValues,
  type PlaceBankRecord,
} from '../../../services/placeService';
import { PLACE_COL } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/banks';

const schema = Yup.object({
  bankName: Yup.string().trim().required('Bank name is required').max(150),
  bankCode: Yup.string().trim().required('Bank code is required').max(50),
  accountNumber: Yup.string()
    .trim()
    .max(50)
    .matches(/^[0-9A-Za-z-]*$/, 'Use only letters, numbers and hyphens'),
  placeName: Yup.string().trim().max(150),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceBankRecord): PlaceBankFormValues => ({
  bankName: record.bankName ?? '',
  bankCode: record.bankCode ?? '',
  accountNumber: record.accountNumber ?? '',
  placeName: record.placeName ?? '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the PlaceBankFormPage type.
*/
export default function PlaceBankFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeBankApi.get,
    'bank'
  );
  const title = readOnly ? 'View Bank' : isEdit ? 'Edit Bank' : 'Add Bank';

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceBankForm()),
    [record]
  );

  const textField = (
    name: keyof PlaceBankFormValues,
    label: string,
    placeholder: string,
    required = false
  ) => (
    <div className={PLACE_COL}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field
        id={name}
        name={name}
        className="form-control"
        placeholder={placeholder}
        disabled={readOnly}
      />
      <MasterFieldError name={name} />
    </div>
  );

  return (
    <MasterFormShell
      icon={<Landmark size={18} />}
      title={title}
      subtitle="Banks referenced by place, cheques and deposits."
      listPath={LIST_PATH}
      listLabel="Banks"
    >
      <MasterFormState loading={loading} error={error} />
      {!loading && !error ? (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const payload = {
                bankName: values.bankName.trim(),
                bankCode: values.bankCode.trim(),
                accountNumber: values.accountNumber.trim() || null,
                placeName: values.placeName.trim() || null,
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeBankApi.update(recordId, payload);
              else await placeBankApi.create(payload);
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
            <Form noValidate>
              <MasterSection icon={<Landmark size={15} />} title="Bank Details">
                <div className="row g-2 g-md-3">
                  {textField('bankName', 'Bank Name', 'e.g. State Bank of India', true)}
                  {textField('bankCode', 'Bank Code', 'e.g. SBI', true)}
                  {textField('accountNumber', 'Account Number', 'Optional')}
                  {textField('placeName', 'Place', 'e.g. Chennai')}
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Bank' : 'Save Bank'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
