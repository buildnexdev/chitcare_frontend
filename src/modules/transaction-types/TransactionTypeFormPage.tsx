import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Receipt, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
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
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/transaction-types';

type FormMode = 'create' | 'edit' | 'view';

type TransactionTypeFormPageProps = {
  mode: FormMode;
  transactionTypeId?: number;
};

const schema = Yup.object({
  voucherType: Yup.string().required('Voucher type is required'),
  transactionTypeName: Yup.string().trim().required('Transaction name is required').max(150),
  shortName: Yup.string().trim().required('Short name is required').max(50),
  seriesType: Yup.string().nullable(),
  vatType: Yup.string().nullable(),
  voucherSeries: Yup.string().trim().max(100).nullable(),
});

export default function TransactionTypeFormPage({
  mode,
  transactionTypeId,
}: TransactionTypeFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<TransactionTypeEntryValues>(
    emptyTransactionTypeEntry()
  );

  const title =
    mode === 'view'
      ? 'View Transaction Type'
      : mode === 'edit'
        ? 'Edit Transaction Type'
        : 'Transaction Type Entry';

  const description =
    mode === 'edit'
      ? 'Update voucher type, transaction name, and series settings.'
      : mode === 'view'
        ? 'View transaction type details.'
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
    () =>
      isEdit
        ? `edit-${transactionTypeId}-${initialValues.transactionTypeName}`
        : 'create',
    [initialValues.transactionTypeName, isEdit, transactionTypeId]
  );

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading transaction type...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Transaction Types List" />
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
        backLabel="Back to Transaction Types List"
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
            const payload = buildTransactionTypeEntryPayload(values);
            if (mode === 'edit' && transactionTypeId) {
              await transactionTypeApi.update(transactionTypeId, payload);
              setSuccessMessage('Transaction type updated successfully.');
            } else {
              await transactionTypeApi.create(payload);
              setSuccessMessage('Transaction type saved successfully.');
              helpers.resetForm({ values: emptyTransactionTypeEntry() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save transaction type.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, resetForm, dirty, values, setFieldValue }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <Receipt size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Transaction Type Details</h3>
                  <p className="emp-entry-card-sub mb-0">Voucher, naming, and series configuration</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Voucher Type <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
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
                  <ErrorMessage name="voucherType" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Transaction Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="transactionTypeName"
                    className="form-control"
                    placeholder="Enter transaction name"
                    disabled={readOnly}
                  />
                  <ErrorMessage
                    name="transactionTypeName"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">
                    Short Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="shortName"
                    className="form-control"
                    placeholder="Short code"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="shortName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Series Type</label>
                  <Field
                    as="select"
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
                <div className="col-md-4">
                  <label className="form-label d-block">VAT Type</label>
                  <div className="d-flex flex-wrap gap-3 pt-1">
                    {VAT_TYPES.map((type) => (
                      <label key={type} className="form-check-label d-inline-flex align-items-center gap-1">
                        <input
                          type="radio"
                          name="vatType"
                          className="form-check-input"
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
                <div className="col-md-6">
                  <label className="form-label">Voucher Series</label>
                  <Field
                    name="voucherSeries"
                    className="form-control"
                    placeholder="Optional voucher series prefix or pattern"
                    disabled={readOnly}
                  />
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
                    values: mode === 'edit' ? initialValues : emptyTransactionTypeEntry(),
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