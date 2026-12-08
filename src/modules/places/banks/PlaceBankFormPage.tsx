import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Landmark, List, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptyPlaceBankForm,
  placeBankApi,
  type PlaceBankFormValues,
  type PlaceBankRecord,
} from '../../../services/placeService';
import '../../../styles/employee-form.css';

const LIST_PATH = '/places/banks';

const schema = Yup.object({
  bankName: Yup.string().trim().required('Bank name is required').max(150),
  bankCode: Yup.string().trim().required('Bank code is required').max(50),
  accountNumber: Yup.string().trim().max(50),
  placeName: Yup.string().trim().max(150),
});

const recordToForm = (record: PlaceBankRecord): PlaceBankFormValues => ({
  bankName: record.bankName ?? '',
  bankCode: record.bankCode ?? '',
  accountNumber: record.accountNumber ?? '',
  placeName: record.placeName ?? '',
  status: record.status ?? 'Active',
});

export default function PlaceBankFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1';
  const bankId = id ? Number(id) : null;
  const isEdit = bankId !== null && !Number.isNaN(bankId);

  const [record, setRecord] = useState<PlaceBankRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = readOnly ? 'View Bank Entry' : isEdit ? 'Edit Bank Entry' : 'New Bank Entry';
  const description = readOnly
    ? 'View place bank details.'
    : isEdit
      ? 'Update bank name, code, account number, and place.'
      : 'Create a new bank under Places masters.';

  useEffect(() => {
    if (!isEdit || !bankId) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void placeBankApi
      .get(bankId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bank.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, bankId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceBankForm()),
    [record]
  );

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading bank...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Banks List" />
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
        backLabel="Back to Banks List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = {
              bankName: values.bankName.trim(),
              bankCode: values.bankCode.trim(),
              accountNumber: values.accountNumber.trim() || null,
              placeName: values.placeName.trim() || null,
              status: values.status || 'Active',
            };
            if (isEdit && bankId) {
              await placeBankApi.update(bankId, payload);
              setSuccessMessage('Bank updated successfully.');
            } else {
              await placeBankApi.create(payload);
              setSuccessMessage('Bank saved successfully.');
              helpers.resetForm({ values: emptyPlaceBankForm() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save bank.'));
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
                  <Landmark size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Bank Details</h3>
                  <p className="emp-entry-card-sub mb-0">Bank name, code, account, and place</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Bank Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="bankName"
                    className="form-control"
                    placeholder="e.g. State Bank of Hyderabad"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="bankName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Bank Code <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="bankCode"
                    className="form-control"
                    placeholder="e.g. SBH"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="bankCode" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">A/C No</label>
                  <Field
                    name="accountNumber"
                    className="form-control"
                    placeholder="Account number"
                    disabled={readOnly}
                  />
                  <ErrorMessage
                    name="accountNumber"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Place</label>
                  <Field
                    name="placeName"
                    className="form-control"
                    placeholder="e.g. Hyderabad"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="placeName" component="div" className="text-danger small" />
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
                  if (readOnly) return;
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({ values: isEdit ? initialValues : emptyPlaceBankForm() });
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
