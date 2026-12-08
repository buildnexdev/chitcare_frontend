import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  branchApi,
  emptyBranchForm,
  type BranchFormValues,
} from '../../../services/branchService';
import '../../../styles/employee-form.css';
import '../../../styles/member-receipt.css';

const LIST_PATH = '/organization/branch-management';
const ENTRY_PATH = '/organization/branch-management/add';

const schema = Yup.object({
  branchName: Yup.string().trim().required('Branch name is required'),
  branchCode: Yup.string().trim().required('Branch code is required'),
});

export default function BranchFormPage() {
  const { branchID } = useParams();
  const navigate = useNavigate();
  const branchId = branchID ? Number(branchID) : null;
  const isEdit = branchId !== null && !Number.isNaN(branchId);

  const [initialValues, setInitialValues] = useState<BranchFormValues>(emptyBranchForm());
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = useMemo(
    () => (isEdit ? 'Edit Branch Entry' : 'Branch Entry'),
    [isEdit]
  );

  useEffect(() => {
    if (!isEdit || branchId === null) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const result = await branchApi.list({ page: 1, pageSize: 500 });
        const record = result.data.find((row) => row.branchID === branchId);
        if (!record) throw new Error('Branch not found.');
        if (!cancelled) {
          setInitialValues({
            branchCode: record.branchCode ?? '',
            branchName: record.branchName ?? '',
            branchPhoneNumber: record.branchPhoneNumber ?? '',
            branchMailId: record.branchMailId ?? '',
            branchAddressLine1: record.branchAddressLine1 ?? '',
            branchAddressLine2: record.branchAddressLine2 ?? '',
            branchAddressLine3: record.branchAddressLine3 ?? '',
            branchPincode: record.branchPincode ?? '',
            branchCity: record.branchCity ?? '',
            branchState: record.branchState ?? '',
            branchCountry: record.branchCountry ?? 'India',
            branchDistrict: record.branchDistrict ?? '',
            branchAccount: record.branchAccount ?? '',
            bankAccount: record.bankAccount ?? '',
            branchManagerID: record.branchManagerID ? String(record.branchManagerID) : '',
            isActive: Boolean(record.isActive),
            isPublish: Boolean(record.isPublish),
          });
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load branch.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, branchId]);

  const buildPayload = (values: BranchFormValues) => ({
    branchCode: values.branchCode.trim(),
    branchName: values.branchName.trim(),
    branchPhoneNumber: values.branchPhoneNumber.trim() || null,
    branchMailId: values.branchMailId.trim() || null,
    branchAddressLine1: values.branchAddressLine1.trim() || null,
    branchAddressLine2: values.branchAddressLine2.trim() || null,
    branchAddressLine3: values.branchAddressLine3.trim() || null,
    branchPincode: values.branchPincode.trim() || null,
    branchCity: values.branchCity.trim() || null,
    branchState: values.branchState.trim() || null,
    branchCountry: values.branchCountry.trim() || 'India',
    branchDistrict: values.branchDistrict.trim() || null,
    branchAccount: values.branchAccount.trim() || null,
    bankAccount: values.bankAccount.trim() || null,
    branchManagerID: values.branchManagerID || null,
    isActive: values.isActive,
    isPublish: values.isPublish,
  });

  if (loading) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading…" />
        <div className="text-muted p-3">Loading…</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader title={title} description="Utilities → Branch Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildPayload(values);
          try {
            if (isEdit && branchId) {
              await branchApi.update(branchId, payload);
              setSuccessMessage('Branch updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            await branchApi.create(payload);
            setSuccessMessage('Branch saved successfully.');
            if (helpers.status === 'save-new') {
              helpers.resetForm({ values: emptyBranchForm() });
            } else {
              navigate(LIST_PATH);
            }
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save branch.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, setStatus, submitForm, resetForm }) => (
          <Form className="member-receipt-form">
            {typeof status === 'string' && status && status !== 'save-new' ? (
              <div className="alert alert-danger py-2 mb-0">{status}</div>
            ) : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}

            <div className="member-receipt-panel mb-3">
              <h6 className="member-receipt-panel-title text-danger text-uppercase">
                Branch Details
              </h6>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Branch Name
                  </label>
                  <Field name="branchName" className="form-control" />
                  <ErrorMessage name="branchName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Branch Code
                  </label>
                  <Field name="branchCode" className="form-control" />
                  <ErrorMessage name="branchCode" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Address 1</label>
                  <Field name="branchAddressLine1" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Address 2</label>
                  <Field name="branchAddressLine2" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Address 3</label>
                  <Field name="branchAddressLine3" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Phone</label>
                  <Field name="branchPhoneNumber" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">City</label>
                  <Field name="branchCity" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">District</label>
                  <Field name="branchDistrict" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">State</label>
                  <Field name="branchState" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Country</label>
                  <Field name="branchCountry" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Pin Code</label>
                  <Field name="branchPincode" className="form-control" />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Bank Account</label>
                  <Field
                    name="bankAccount"
                    className="form-control"
                    placeholder="Default Bank A/c"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small mb-1">Branch Account</label>
                  <Field name="branchAccount" className="form-control" />
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 justify-content-center">
              {!isEdit ? (
                <button
                  type="button"
                  className="btn btn-success d-inline-flex align-items-center gap-2"
                  disabled={isSubmitting}
                  onClick={() => {
                    setStatus('save-new');
                    void submitForm();
                  }}
                >
                  <Save size={15} />
                  Save &amp; New
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary d-inline-flex align-items-center gap-2"
                  disabled={isSubmitting}
                  onClick={() => {
                    setStatus(undefined);
                    void submitForm();
                  }}
                >
                  <Save size={15} />
                  Save
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => {
                  resetForm({ values: emptyBranchForm() });
                  setSuccessMessage(null);
                  navigate(LIST_PATH);
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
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