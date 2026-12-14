/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the branch form page for the organization branch.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  CheckCircle2,
  MapPinned,
  Pencil,
  Phone,
  Save,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { AuditMeta, MultiSelectDropdown, notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  branchApi,
  branchRecordToForm,
  emptyBranchForm,
  type BranchAccountOption,
  type BranchFormValues,
  type BranchManager,
  type BranchRecord,
} from '../../../services/branchService';
import './branch-ui.css';

const LIST_PATH = '/organization/branch-management';
const COL = 'col-12 col-md-6';
const COL_THIRD = 'col-12 col-md-6 col-xl-4';
const ACCOUNT_IDS_MAX = 150;

/*
 * This function is used to define the joinIds type.
*/
const joinIds = (values: Array<string | undefined>) =>
  values
    .map((item) => (item ?? '').trim())
    .filter(Boolean)
    .join(',');

/*
 * This function is used to define the fitsAccountColumn type.
*/
const fitsAccountColumn = (value: Array<string | undefined> | undefined) =>
  joinIds(value ?? []).length <= ACCOUNT_IDS_MAX;

const schema = Yup.object({
  branchName: Yup.string()
    .trim()
    .required('Branch name is required')
    .min(2, 'Branch name must be at least 2 characters')
    .max(150, 'Branch name must be at most 150 characters'),
  branchCode: Yup.string()
    .trim()
    .required('Branch code is required')
    .max(20, 'Branch code must be at most 20 characters')
    .matches(/^[A-Za-z0-9][A-Za-z0-9\-_/]*$/, 'Use letters, digits, - _ or / only'),
  branchAddressLine1: Yup.string().trim().max(255, 'Address must be at most 255 characters'),
  branchAddressLine2: Yup.string().trim().max(255, 'Address must be at most 255 characters'),
  branchAddressLine3: Yup.string().trim().max(255, 'Address must be at most 255 characters'),
  branchPincode: Yup.string()
    .trim()
    .required('Pin code is required')
    .matches(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pin code'),
  branchCity: Yup.string().trim().max(100, 'City must be at most 100 characters'),
  branchDistrict: Yup.string().trim().max(100, 'District must be at most 100 characters'),
  branchState: Yup.string().trim().max(100, 'State must be at most 100 characters'),
  branchCountry: Yup.string().trim().max(100, 'Country must be at most 100 characters'),
  branchPhoneNumber: Yup.string()
    .trim()
    .matches(/^\d{10}$/, 'Phone must be exactly 10 digits'),
  branchMailId: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .max(255, 'Email must be at most 255 characters'),
  bankAccountIds: Yup.array()
    .of(Yup.string())
    .test('fits', 'Too many bank accounts selected', fitsAccountColumn),
  branchAccountIds: Yup.array()
    .of(Yup.string())
    .test('fits', 'Too many branch accounts selected', fitsAccountColumn),
});

/*
 * This function is used to define the LookupStatus type.
*/
type LookupStatus = 'idle' | 'loading' | 'done' | 'error';

/*
 * This function is used to define the PincodeAutoFill type.
*/
function PincodeAutoFill({
  branchName,
  branchCode,
  pincode,
  disabled,
  setValues,
  onStatusChange,
}: {
  branchName: string;
  branchCode: string;
  pincode: string;
  disabled?: boolean;
  setValues: FormikHelpers<BranchFormValues>['setValues'];
  onStatusChange?: (status: LookupStatus) => void;
}) {
  const [status, setStatus] = useState<LookupStatus>('idle');

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);
  const [message, setMessage] = useState<string | null>(null);
  const lastFetched = useRef('');

  useEffect(() => {
    if (disabled) return;
    const nameOk = branchName.trim().length > 0;
    const codeOk = branchCode.trim().length > 0;
    const pin = pincode.trim();
    const pinOk = /^\d{6}$/.test(pin);

    if (!nameOk || !codeOk || !pinOk) {
      setStatus('idle');
      setMessage(null);
      return;
    }

    if (lastFetched.current === pin) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        setStatus('loading');
        setMessage('Fetching location from pincode…');
        try {
          const result = await branchApi.lookupPincode(pin);
          if (cancelled) return;
          lastFetched.current = pin;
          await setValues((current) => ({
            ...current,
            branchCity: result.city || result.area || '',
            branchDistrict: result.district || '',
            branchState: result.state || '',
            branchCountry: result.country || 'India',
          }));
          setStatus('done');
          setMessage('City, district, state and country filled from pincode.');
        } catch (err: unknown) {
          if (cancelled) return;
          lastFetched.current = pin;
          setStatus('error');
          setMessage(
            `${getApiMessage(err, 'Unable to fetch pincode details.')} Enter city, district, state and country manually.`
          );
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [branchName, branchCode, pincode, disabled, setValues]);

  if (!message) return null;

  return (
    <div className={`br-pin-status is-${status}`} role="status">
      {status === 'loading' ? (
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      ) : null}
      {message}
    </div>
  );
}

/*
 * This function is used to define the BranchFormPage type.
*/
export default function BranchFormPage() {
  const { branchID } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const branchId = branchID ? Number(branchID) : null;
  const isEdit = branchId !== null && !Number.isNaN(branchId);
  const readOnly = isEdit && location.pathname.endsWith('/view');

  const [initialValues, setInitialValues] = useState<BranchFormValues>(emptyBranchForm());
  const [auditRecord, setAuditRecord] = useState<BranchRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BranchAccountOption[]>([]);
  const [branchAccounts, setBranchAccounts] = useState<BranchAccountOption[]>([]);
  const submitModeRef = useRef<'save' | 'save-new'>('save');
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');
  const handleLookupStatus = useCallback((status: LookupStatus) => setLookupStatus(status), []);
  const manualLocation = !readOnly && lookupStatus === 'error';

  const title = readOnly ? 'View Branch' : isEdit ? 'Edit Branch Entry' : 'Branch Entry';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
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
          const record = await branchApi.get(branchId);
          if (!cancelled) {
            setInitialValues(branchRecordToForm(record));
            setAuditRecord(record);
          }
        } else if (!cancelled) {
          setAuditRecord(null);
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

  const formValues = useMemo<BranchFormValues>(() => {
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
    return {
      ...initialValues,
      bankAccountIds: resolveStoredIds(initialValues.bankAccountIds, bankAccounts),
      branchAccountIds: resolveStoredIds(initialValues.branchAccountIds, branchAccounts),
    };
  }, [initialValues, bankAccounts, branchAccounts]);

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

  const textInput = (
    name: keyof BranchFormValues,
    label: string,
    {
      required,
      placeholder,
      className = COL,
      maxLength,
      locked,
      type = 'text',
    }: {
      required?: boolean;
      placeholder?: string;
      className?: string;
      maxLength?: number;
      locked?: boolean;
      type?: string;
    } = {}
  ) => (
    <div className={className}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field
        id={name}
        name={name}
        type={type}
        className="form-control"
        placeholder={placeholder}
        maxLength={maxLength}
        readOnly={locked}
        disabled={readOnly}
      />
      <MasterFieldError name={name} />
    </div>
  );

  return (
    <MasterFormShell
      icon={<Building2 size={18} />}
      title={title}
      subtitle="Utilities → Branch Entry"
      listPath={LIST_PATH}
      listLabel="Go To List"
    >
      <MasterFormState loading={loading} error={loadError} />
      {!loading && !loadError ? (
        <Formik
          initialValues={formValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            const payload = buildPayload(values);
            try {
              if (isEdit && branchId) {
                await branchApi.update(branchId, payload);
                navigate(LIST_PATH, { state: { flash: 'Branch updated successfully.' } });
                return;
              }
              await branchApi.create(payload);
              if (submitModeRef.current === 'save-new') {
                notifySuccess('Branch saved', 'New branch created successfully.');
                helpers.resetForm({ values: emptyBranchForm() });
              } else {
                navigate(LIST_PATH, { state: { flash: 'Branch saved successfully.' } });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save branch.'));
            } finally {
              submitModeRef.current = 'save';
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, setValues, isSubmitting, status, submitForm, setStatus }) => {
            const manager = managers.find(
              (item) => String(item.userID) === String(values.branchManagerID)
            );
            const place = [values.branchCity, values.branchDistrict, values.branchState]
              .map((item) => item.trim())
              .filter(Boolean)
              .join(', ');

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Branch Details">
                      <div className="row g-2 g-md-3">
                        {textInput('branchName', 'Branch Name', {
                          required: true,
                          placeholder: 'e.g. Coimbatore Main',
                          maxLength: 150,
                        })}
                        <div className={COL}>
                          <ReqLabel required htmlFor="branchCode">
                            Branch Code
                          </ReqLabel>
                          <Field
                            id="branchCode"
                            name="branchCode"
                            className="form-control text-uppercase"
                            placeholder="e.g. BR-002"
                            maxLength={20}
                            disabled={readOnly}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue(
                                'branchCode',
                                event.target.value.toUpperCase().replace(/\s+/g, '')
                              )
                            }
                          />
                          <MasterFieldError name="branchCode" />
                        </div>
                        <div className={COL}>
                          <ReqLabel htmlFor="branchManagerID">Branch Manager</ReqLabel>
                          <Field
                            as="select"
                            id="branchManagerID"
                            name="branchManagerID"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="">Select manager</option>
                            {managers.map((item) => (
                              <option key={item.userID} value={item.userID}>
                                {item.fullName}
                                {item.employeeCode ? ` (${item.employeeCode})` : ''}
                                {item.designation ? ` — ${item.designation}` : ''}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className={COL}>
                          <ReqLabel htmlFor="branch-is-active">Status</ReqLabel>
                          <div className="form-check form-switch br-switch">
                            <Field
                              type="checkbox"
                              name="isActive"
                              id="branch-is-active"
                              className="form-check-input"
                              role="switch"
                              disabled={readOnly}
                            />
                            <label className="form-check-label" htmlFor="branch-is-active">
                              {values.isActive ? 'Active' : 'Inactive'}
                            </label>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<MapPinned size={15} />}
                      title="Address & Location"
                      hint="Enter branch name, code and a 6-digit pin code to auto-fill city, district, state and country."
                    >
                      <div className="row g-2 g-md-3">
                        {textInput('branchAddressLine1', 'Address 1', {
                          className: COL_THIRD,
                          placeholder: 'Door no, street',
                          maxLength: 255,
                        })}
                        {textInput('branchAddressLine2', 'Address 2', {
                          className: COL_THIRD,
                          placeholder: 'Area, locality',
                          maxLength: 255,
                        })}
                        {textInput('branchAddressLine3', 'Address 3', {
                          className: COL_THIRD,
                          placeholder: 'Landmark',
                          maxLength: 255,
                        })}
                        <div className={COL_THIRD}>
                          <ReqLabel required htmlFor="branchPincode">
                            Pin Code
                          </ReqLabel>
                          <Field
                            id="branchPincode"
                            name="branchPincode"
                            className="form-control"
                            inputMode="numeric"
                            placeholder="6-digit pin code"
                            maxLength={6}
                            disabled={readOnly}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue(
                                'branchPincode',
                                event.target.value.replace(/\D/g, '').slice(0, 6)
                              )
                            }
                          />
                          <MasterFieldError name="branchPincode" />
                          <PincodeAutoFill
                            branchName={values.branchName}
                            branchCode={values.branchCode}
                            pincode={values.branchPincode}
                            disabled={readOnly}
                            setValues={setValues}
                            onStatusChange={handleLookupStatus}
                          />
                        </div>
                        {textInput('branchCity', 'City', {
                          className: COL_THIRD,
                          placeholder: manualLocation ? 'Enter city' : 'Auto-filled',
                          maxLength: 100,
                          locked: !manualLocation,
                        })}
                        {textInput('branchDistrict', 'District', {
                          className: COL_THIRD,
                          placeholder: manualLocation ? 'Enter district' : 'Auto-filled',
                          maxLength: 100,
                          locked: !manualLocation,
                        })}
                        {textInput('branchState', 'State', {
                          className: COL_THIRD,
                          placeholder: manualLocation ? 'Enter state' : 'Auto-filled',
                          maxLength: 100,
                          locked: !manualLocation,
                        })}
                        {textInput('branchCountry', 'Country', {
                          className: COL_THIRD,
                          placeholder: manualLocation ? 'Enter country' : 'Auto-filled',
                          maxLength: 100,
                          locked: !manualLocation,
                        })}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Phone size={15} />} title="Contact">
                      <div className="row g-2 g-md-3">
                        <div className={COL}>
                          <ReqLabel htmlFor="branchPhoneNumber">Phone</ReqLabel>
                          <Field
                            id="branchPhoneNumber"
                            name="branchPhoneNumber"
                            type="tel"
                            inputMode="numeric"
                            className="form-control"
                            placeholder="10-digit mobile number"
                            maxLength={10}
                            disabled={readOnly}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue(
                                'branchPhoneNumber',
                                event.target.value.replace(/\D/g, '').slice(0, 10)
                              )
                            }
                          />
                          <MasterFieldError name="branchPhoneNumber" />
                        </div>
                        {textInput('branchMailId', 'Email', {
                          type: 'email',
                          placeholder: 'branch@example.com',
                          maxLength: 255,
                        })}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Wallet size={15} />}
                      title="Accounts"
                      hint="Map the ledger accounts this branch posts to. Multiple accounts can be selected."
                    >
                      <div className="row g-2 g-md-3">
                        <div className={COL}>
                          <ReqLabel>Bank Accounts</ReqLabel>
                          <MultiSelectDropdown
                            options={bankOptions}
                            value={values.bankAccountIds}
                            onChange={(next) => void setFieldValue('bankAccountIds', next)}
                            placeholder="Select bank accounts"
                            disabled={readOnly}
                          />
                          <MasterFieldError name="bankAccountIds" />
                        </div>
                        <div className={COL}>
                          <ReqLabel>Branch Accounts</ReqLabel>
                          <MultiSelectDropdown
                            options={branchAccountOptions}
                            value={values.branchAccountIds}
                            onChange={(next) => void setFieldValue('branchAccountIds', next)}
                            placeholder="Select branch accounts"
                            disabled={readOnly}
                          />
                          <MasterFieldError name="branchAccountIds" />
                        </div>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <Building2 size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {values.branchName.trim() || 'New branch'}
                          </div>
                          <div className="rc-side-sub">
                            {values.branchCode.trim() || 'Branch code not set'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className={`rc-side-stat ${values.isActive ? 'is-green' : 'is-red'}`}>
                          <span>Status</span>
                          <strong>{values.isActive ? 'Active' : 'Inactive'}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Pin Code</span>
                          <strong>{values.branchPincode || '—'}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Bank A/c</span>
                          <strong>{values.bankAccountIds.length}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Branch A/c</span>
                          <strong>{values.branchAccountIds.length}</strong>
                        </div>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Location</dt>
                        <dd>{place || '—'}</dd>
                        <dt>Country</dt>
                        <dd>{values.branchCountry || '—'}</dd>
                        <dt>Manager</dt>
                        <dd>{manager?.fullName || '—'}</dd>
                        <dt>Phone</dt>
                        <dd>{values.branchPhoneNumber || '—'}</dd>
                        <dt>Email</dt>
                        <dd>{values.branchMailId || '—'}</dd>
                      </dl>

                      {auditRecord ? (
                        <AuditMeta
                          id={auditRecord.branchID}
                          isActive={values.isActive}
                          isPublish={auditRecord.isPublish ?? values.isPublish}
                          createdBy={auditRecord.createdByName ?? auditRecord.createdBy}
                          createdOn={auditRecord.createdAt}
                          updatedBy={auditRecord.updatedByName ?? auditRecord.updatedBy}
                          updatedOn={auditRecord.updatedAt}
                          branchId={auditRecord.branchID}
                        />
                      ) : (
                        <AuditMeta isActive={values.isActive} isPublish={values.isPublish} />
                      )}

                      {!readOnly ? (
                        <p className="br-side-note">
                          <CheckCircle2 size={14} aria-hidden="true" />
                          Fields marked <span className="req">*</span> are required.
                        </p>
                      ) : null}
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  readOnly={readOnly}
                  submitting={isSubmitting}
                  status={typeof status === 'string' ? status : null}
                  saveLabel={isEdit ? 'Update Branch' : 'Save Branch'}
                  onCancel={() => navigate(LIST_PATH)}
                  extra={
                    readOnly && branchId ? (
                      <button
                        type="button"
                        className="sc-btn sc-btn--ghost"
                        onClick={() => navigate(`${LIST_PATH}/${branchId}/edit`)}
                      >
                        <Pencil size={15} />
                        Edit
                      </button>
                    ) : !isEdit ? (
                      <button
                        type="button"
                        className="sc-btn sc-btn--ghost"
                        disabled={isSubmitting}
                        onClick={() => {
                          submitModeRef.current = 'save-new';
                          setStatus(null);
                          void submitForm().finally(() => {
                            submitModeRef.current = 'save';
                          });
                        }}
                      >
                        <Save size={15} />
                        Save &amp; New
                      </button>
                    ) : null
                  }
                />
              </Form>
            );
          }}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
