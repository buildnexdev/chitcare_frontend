/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the transaction type form page for the transaction types.
 */
import { Formik, Form, Field } from 'formik';
import { ArrowLeftRight, Hash } from 'lucide-react';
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
import { getApiMessage } from '../../services/apiEnvelope';
import {
  buildTransactionTypeEntryPayload,
  emptyTransactionTypeEntry,
  SERIES_TYPES,
  transactionTypeApi,
  transactionTypeEntryFromDetail,
  VAT_TYPES,
  VOUCHER_TYPES,
  type TransactionTypeEntryValues,
} from '../../services/transactionTypeService';

const LIST_PATH = '/masters/transaction-types';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the TransactionTypeFormPageProps type.
*/
type TransactionTypeFormPageProps = {
  mode: FormMode;
  transactionTypeId?: number;
};

const schema = Yup.object({
  voucherType: Yup.string().required('Voucher type is required'),
  transactionTypeName: Yup.string()
    .trim()
    .required('Transaction name is required')
    .min(2, 'Enter at least 2 characters')
    .max(150, 'Maximum 150 characters'),
  shortName: Yup.string()
    .trim()
    .required('Short name is required')
    .matches(/^[A-Za-z0-9 _-]+$/, 'Only letters, numbers, space, - and _ allowed')
    .max(50, 'Maximum 50 characters'),
  seriesType: Yup.string().nullable(),
  vatType: Yup.string().nullable(),
  voucherSeries: Yup.string().trim().max(100, 'Maximum 100 characters').nullable(),
});

/*
 * This function is used to define the TransactionTypeFormPage type.
*/
export default function TransactionTypeFormPage({
  mode,
  transactionTypeId,
}: TransactionTypeFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<TransactionTypeEntryValues>(
    emptyTransactionTypeEntry()
  );

  const title =
    mode === 'view'
      ? 'View Transaction Type'
      : mode === 'edit'
        ? 'Edit Transaction Type'
        : 'Transaction Type Entry';

  const subtitle =
    mode === 'edit'
      ? 'Update voucher type, transaction name and series settings.'
      : mode === 'view'
        ? 'Transaction type details.'
        : 'Define a transaction type with voucher and series settings.';

  useEffect(() => {
    if (!isEdit || !transactionTypeId || Number.isNaN(transactionTypeId)) {
      setLoading(false);
      setInitialValues(emptyTransactionTypeEntry());
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await transactionTypeApi.get(transactionTypeId);
        if (!cancelled) setInitialValues(transactionTypeEntryFromDetail(data));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load transaction type.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [transactionTypeId, isEdit]);

  const formKey = useMemo(
    () => (isEdit ? `edit-${transactionTypeId}-${initialValues.transactionTypeName}` : 'create'),
    [initialValues.transactionTypeName, isEdit, transactionTypeId]
  );

  return (
    <MasterFormShell
      codeEntity="transactionType"
      codeRecordId={transactionTypeId}
      uniqueCodeLabel="Transaction Code"
      uniqueCode={initialValues.transactionTypeCode}
      icon={<ArrowLeftRight size={18} />}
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
              const payload = buildTransactionTypeEntryPayload(values);
              const name = values.transactionTypeName.trim();
              if (mode === 'edit' && transactionTypeId) {
                await transactionTypeApi.update(transactionTypeId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Transaction type "${name}" updated successfully.` },
                });
              } else {
                await transactionTypeApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Transaction type "${name}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save transaction type.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, dirty, values, setFieldValue }) => (
            <Form noValidate>
              <MasterSection icon={<ArrowLeftRight size={14} />} title="Transaction Type Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="voucherType">
                      Voucher Type
                    </ReqLabel>
                    <Field
                      as="select"
                      id="voucherType"
                      name="voucherType"
                      className="form-select"
                      disabled={readOnly}
                    >
                      {VOUCHER_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="voucherType" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-5">
                    <ReqLabel required htmlFor="transactionTypeName">
                      Transaction Name
                    </ReqLabel>
                    <Field
                      id="transactionTypeName"
                      name="transactionTypeName"
                      className="form-control"
                      placeholder="Enter transaction name"
                      maxLength={150}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="transactionTypeName" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel required htmlFor="shortName">
                      Short Name
                    </ReqLabel>
                    <Field
                      id="shortName"
                      name="shortName"
                      className="form-control"
                      placeholder="Short code"
                      maxLength={50}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="shortName" />
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<Hash size={14} />} title="Series & Tax Settings">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel htmlFor="seriesType">Series Type</ReqLabel>
                    <Field
                      as="select"
                      id="seriesType"
                      name="seriesType"
                      className="form-select"
                      disabled={readOnly}
                    >
                      {SERIES_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel htmlFor="voucherSeries">Voucher Series</ReqLabel>
                    <Field
                      id="voucherSeries"
                      name="voucherSeries"
                      className="form-control"
                      placeholder="Optional prefix or pattern"
                      maxLength={100}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="voucherSeries" />
                  </div>
                  <div className="col-12 col-lg-4">
                    <ReqLabel>VAT Type</ReqLabel>
                    <div className="mc-choice-group">
                      {VAT_TYPES.map((type) => (
                        <label key={type} className="mc-choice">
                          <input
                            type="radio"
                            name="vatType"
                            value={type}
                            checked={values.vatType === type}
                            disabled={readOnly}
                            onChange={() => void setFieldValue('vatType', type)}
                          />
                          {type}
                        </label>
                      ))}
                    </div>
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
