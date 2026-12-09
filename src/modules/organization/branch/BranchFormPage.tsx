import { Formik, Form, Field, ErrorMessage, type FormikHelpers } from 'formik';
import {
  Building2,
  Globe2,
  Hash,
  Landmark,
  List,
  MapPin,
  MapPinned,
  Phone,
  Save,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  IconField,
  MultiSelectDropdown,
  PageHeader,
  showNotification,
} from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  branchApi,
  branchRecordToForm,
  emptyBranchForm,
  type BranchAccountOption,
  type BranchFormValues,
  type BranchManager,
} from '../../../services/branchService';
import '../../../styles/employee-form.css';
import '../../../styles/member-receipt.css';

const LIST_PATH = '/organization/branch-management';

const schema = Yup.object({
  branchName: Yup.string().trim().required('Branch name is required'),
  branchCode: Yup.string().trim().required('Branch code is required'),
  branchPincode: Yup.string()
    .trim()
    .required('Pin code is required')
    .matches(/^\d{6}$/, 'Enter a valid 6-digit pin code'),
  branchPhoneNumber: Yup.string()
    .trim()
    .test(
      'phone-10',
      'Phone must be exactly 10 digits',
      (value) => !value || /^\d{10}$/.test(value)
    ),
});

const joinIds = (values: string[]) =>
  values
    .map((item) => item.trim())
    .filter(Boolean)
    .join(',');

function PincodeAutoFill({
  branchName,
  branchCode,
  pincode,
  setFieldValue,
}: {
  branchName: string;
  branchCode: string;
  pincode: string;
  setFieldValue: FormikHelpers<BranchFormValues>['setFieldValue'];
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const lastFetched = useRef('');

  useEffect(() => {
    const nameOk = branchName.trim().length > 0;
    const codeOk = branchCode.trim().length > 0;
    const pin = pincode.trim();
    const pinOk = /^\d{6}$/.test(pin);

    if (!nameOk || !codeOk || !pinOk) {
      setStatus('idle');
      setMessage(null);
      return;
    }

    const key = `${nameOk}:${codeOk}:${pin}`;
    if (lastFetched.current === key) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        setStatus('loading');
        setMessage('Fetching location from pincode…');
        try {
          const result = await branchApi.lookupPincode(pin);
          if (cancelled) return;
          lastFetched.current = key;
          await setFieldValue('branchCity', result.city || result.area || '');
          await setFieldValue('branchDistrict', result.district || '');
          await setFieldValue('branchState', result.state || '');
          await setFieldValue('branchCountry', result.country || 'India');
          setStatus('done');
          setMessage('City, district, state and country filled from pincode.');
        } catch (err: unknown) {
          if (cancelled) return;
          setStatus('error');
          setMessage(getApiMessage(err, 'Unable to fetch pincode details.'));
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [branchName, branchCode, pincode, setFieldValue]);

  if (!message) return null;

  return (
    <div
      className={`small mt-1 ${
        status === 'error' ? 'text-danger' : status === 'done' ? 'text-success' : 'text-muted'
      }`}
    >
      {status === 'loading' ? (
        <span className="d-inline-flex align-items-center gap-2">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          {message}
        </span>
      ) : (
        message
      )}
    </div>
  );
}

export default function BranchFormPage() {
  const { branchID } = useParams();
  const navigate = useNavigate();
  const branchId = branchID ? Number(branchID) : null;
  const isEdit = branchId !== null && !Number.isNaN(branchId);

  const [initialValues, setInitialValues] = useState<BranchFormValues>(emptyBranchForm());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BranchAccountOption[]>([]);
  const [branchAccounts, setBranchAccounts] = useState<BranchAccountOption[]>([]);
  const submitModeRef = useRef<'save' | 'save-new'>('save');

  const title = useMemo(() => (isEdit ? 'Edit Branch Entry' : 'Branch Entry'), [isEdit]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const [managerResult, accountResult] = await Promise.all([
          branchApi.managers().catch(() => ({ data: [] as BranchManager[] })),
          branchApi.accountOptions().catch(() => ({
            bankAccounts: [] as BranchAccountOption[],
            branchAccounts: [] as BranchAccountOption[],
          })),
        ]);

        if (cancelled) return;
        setManagers(managerResult.data ?? []);
        setBankAccounts(accountResult.bankAccounts ?? []);
        setBranchAccounts(accountResult.branchAccounts ?? []);

        if (isEdit && branchId !== null) {
          const result = await branchApi.list({
            page: 1,
            pageSize: 500,
            includeUnpublished: true, // allow edit of unpublished via direct URL
          });
          const record = result.data.find((row) => row.branchID === branchId);
          if (!record) throw new Error('Branch not found.');
          if (!cancelled) setInitialValues(branchRecordToForm(record));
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

  const bankOptions = useMemo(() => {
    const source = bankAccounts.length > 0 ? bankAccounts : branchAccounts;
    return source.map((item) => ({
      value: String(item.accountId),
      label: item.label || item.accountName,
    }));
  }, [bankAccounts, branchAccounts]);

  const branchAccountOptions = useMemo(
    () =>
      branchAccounts.map((item) => ({
        value: String(item.accountId),
        label: item.label || item.accountName,
      })),
    [branchAccounts]
  );

  const resolveStoredIds = (stored: string[], options: BranchAccountOption[]) => {
    if (!stored.length) return [] as string[];
    return stored
      .map((token) => {
        if (options.some((item) => String(item.accountId) === token)) return token;
        const byName = options.find(
          (item) =>
            item.accountName === token ||
            item.label === token ||
            item.accountCode === token ||
            `${item.accountCode} — ${item.accountName}` === token
        );
        return byName ? String(byName.accountId) : token;
      })
      .filter(Boolean);
  };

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
    branchAccount: joinIds(values.branchAccountIds) || null,
    bankAccount: joinIds(values.bankAccountIds) || null,
    branchManagerID: values.branchManagerID || null,
    isActive: values.isActive,
    isPublish: true,
  });

  if (loading) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading…" />
        <div className="ui-inline-loader" role="status" aria-label="Loading">
          <span className="ui-loading-spinner-ring" aria-hidden="true" />
          <span>Loading…</span>
        </div>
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

  const formValues: BranchFormValues = {
    ...initialValues,
    bankAccountIds: resolveStoredIds(initialValues.bankAccountIds, bankAccounts),
    branchAccountIds: resolveStoredIds(initialValues.branchAccountIds, branchAccounts),
  };

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader title={title} description="Utilities → Branch Entry" />

      <Formik
        initialValues={formValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildPayload(values);
          try {
            if (isEdit && branchId) {
              await branchApi.update(branchId, payload);
              setSuccessMessage('Branch updated successfully.');
              showNotification('Branch updated', 'Branch details saved successfully.', 'success');
              helpers.setSubmitting(false);
              return;
            }
            await branchApi.create(payload);
            setSuccessMessage('Branch saved successfully.');
            showNotification('Branch saved', 'New branch created successfully.', 'success');
            if (submitModeRef.current === 'save-new') {
              helpers.resetForm({ values: emptyBranchForm() });
            } else {
              navigate(LIST_PATH);
            }
            submitModeRef.current = 'save';
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            const message = getApiMessage(err, 'Unable to save branch.');
            helpers.setStatus(message);
            showNotification('Save failed', message, 'danger');
            helpers.setSubmitting(false);
          }
        }}
      >
        {({
          isSubmitting,
          status,
          setStatus,
          submitForm,
          resetForm,
          values,
          setFieldValue,
        }) => (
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
                  <IconField icon={Building2} label="Branch Name" required>
                    <Field name="branchName" className="form-control" />
                  </IconField>
                  <ErrorMessage name="branchName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <IconField icon={Hash} label="Branch Code" required>
                    <Field name="branchCode" className="form-control" />
                  </IconField>
                  <ErrorMessage name="branchCode" component="div" className="text-danger small" />
                </div>

                <div className="col-md-6">
                  <IconField icon={MapPin} label="Address 1">
                    <Field name="branchAddressLine1" className="form-control" />
                  </IconField>
                </div>
                <div className="col-md-6">
                  <IconField icon={MapPinned} label="Address 2">
                    <Field name="branchAddressLine2" className="form-control" />
                  </IconField>
                </div>
                <div className="col-md-6">
                  <IconField icon={Landmark} label="Address 3">
                    <Field name="branchAddressLine3" className="form-control" />
                  </IconField>
                </div>
                <div className="col-md-6">
                  <IconField icon={Phone} label="Phone">
                    <Field name="branchPhoneNumber">
                      {({
                        field,
                        form,
                      }: {
                        field: { name: string; value: string };
                        form: { setFieldValue: (name: string, value: string) => void };
                      }) => (
                        <input
                          {...field}
                          type="tel"
                          inputMode="numeric"
                          className="form-control"
                          placeholder="10-digit mobile number"
                          maxLength={10}
                          value={field.value ?? ''}
                          onChange={(event) => {
                            const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
                            void form.setFieldValue(field.name, digits);
                          }}
                        />
                      )}
                    </Field>
                  </IconField>
                  <ErrorMessage
                    name="branchPhoneNumber"
                    component="div"
                    className="text-danger small"
                  />
                </div>

                <div className="col-md-6">
                  <IconField icon={Hash} label="Pin Code" required>
                    <Field
                      name="branchPincode"
                      className="form-control"
                      placeholder="6-digit pincode"
                      maxLength={6}
                    />
                  </IconField>
                  <ErrorMessage name="branchPincode" component="div" className="text-danger small" />
                  <PincodeAutoFill
                    branchName={values.branchName}
                    branchCode={values.branchCode}
                    pincode={values.branchPincode}
                    setFieldValue={setFieldValue}
                  />
                  <div className="form-text">
                    Enter branch name, code and 6-digit pincode to auto-fill city, district, state
                    and country.
                  </div>
                </div>
                <div className="col-md-6">
                  <IconField icon={User} label="Branch Manager">
                    <Field as="select" name="branchManagerID" className="form-select">
                      <option value="">Select manager</option>
                      {managers.map((manager) => (
                        <option key={manager.userID} value={manager.userID}>
                          {manager.fullName}
                          {manager.employeeCode ? ` (${manager.employeeCode})` : ''}
                          {manager.designation ? ` — ${manager.designation}` : ''}
                        </option>
                      ))}
                    </Field>
                  </IconField>
                </div>

                <div className="col-md-6">
                  <IconField icon={MapPin} label="City">
                    <Field name="branchCity" className="form-control" readOnly />
                  </IconField>
                </div>
                <div className="col-md-6">
                  <IconField icon={MapPinned} label="District">
                    <Field name="branchDistrict" className="form-control" readOnly />
                  </IconField>
                </div>
                <div className="col-md-6">
                  <IconField icon={MapPinned} label="State">
                    <Field name="branchState" className="form-control" readOnly />
                  </IconField>
                </div>
                <div className="col-md-6">
                  <IconField icon={Globe2} label="Country">
                    <Field name="branchCountry" className="form-control" readOnly />
                  </IconField>
                </div>

                <div className="col-md-6">
                  <IconField icon={Wallet} label="Bank Account">
                    <MultiSelectDropdown
                      options={bankOptions}
                      value={values.bankAccountIds}
                      onChange={(next) => void setFieldValue('bankAccountIds', next)}
                      placeholder="Select bank accounts"
                    />
                  </IconField>
                  <div className="form-text">Multi-select bank ledger accounts</div>
                </div>
                <div className="col-md-6">
                  <IconField icon={Building2} label="Branch Account">
                    <MultiSelectDropdown
                      options={branchAccountOptions}
                      value={values.branchAccountIds}
                      onChange={(next) => void setFieldValue('branchAccountIds', next)}
                      placeholder="Select branch accounts"
                    />
                  </IconField>
                  <div className="form-text">Multi-select branch ledger accounts</div>
                </div>

                <div className="col-md-6">
                  <label className="form-label small mb-1 d-block">Is Active</label>
                  <div className="form-check form-switch mt-2">
                    <Field
                      type="checkbox"
                      name="isActive"
                      className="form-check-input"
                      id="branch-is-active"
                    />
                    <label className="form-check-label" htmlFor="branch-is-active">
                      {values.isActive ? 'Active' : 'Inactive'}
                    </label>
                  </div>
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
                    submitModeRef.current = 'save-new';
                    setStatus(undefined);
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
                    submitModeRef.current = 'save';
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
