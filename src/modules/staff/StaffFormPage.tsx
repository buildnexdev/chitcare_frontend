/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 10/12/2026
 * @description This file contains the form page for the staff management.
*/
import { Formik, Form, Field, ErrorMessage, useFormikContext } from 'formik';
import {
  Camera,
  List,
  MapPin,
  Phone,
  Save,
  UserRound,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentType,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { LoadingSpinner, notifyError } from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { roleApi, type RoleRecord } from '../../services/roleService';
import { MEMBER_OCCUPATION_OPTIONS, computeAgeFromDob } from '../../services/memberService';
import {
  buildStaffRegistrationPayload,
  detailToStaffRegistrationForm,
  emptyStaffRegistrationForm,
  generateStaffCode,
  employeeApi,
  type EmployeeDetail,
  type StaffRegistrationFormValues,
} from '../../services/employeeService';
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';
import '../../styles/master-crud.css';

const LIST_PATH = '/masters/staffpage';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the SectionId type.
*/
type SectionId = 'personal' | 'contact' | 'address';

/*
 * This function is used to define the StaffFormPageProps type.
*/
type StaffFormPageProps = {
  mode: FormMode;
  userId?: number;
};

const MOBILE_RE = /^[6-9]\d{9}$/;
const PHONE_RE = /^\d{6,12}$/;
const PIN_RE = /^[1-9]\d{5}$/;
const NAME_RE = /^[A-Za-z][A-Za-z .']*$/;

/*
 * This function is used to define the todayIso type.
*/
const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
};

/*
 * This function is used to define the optionalMatch type.
*/
const optionalMatch = (pattern: RegExp, message: string) =>
  Yup.string()
    .trim()
    .test('format', message, (value) => !value || pattern.test(value));

/*
 * This function is used to define the optionalPastDate type.
*/
const optionalPastDate = (label: string) =>
  Yup.string().test('not-future', `${label} cannot be in the future`, (value) =>
    !value || value <= todayIso()
  );

const submitSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  roleId: Yup.string().required('Role is required'),
  agentName: Yup.string()
    .trim()
    .required('First Name is required')
    .min(2, 'First Name must be at least 2 characters')
    .max(150, 'First Name must be at most 150 characters')
    .matches(NAME_RE, 'Use letters, space, dot or apostrophe only'),
  fatherHusbandName: Yup.string()
    .trim()
    .max(150, 'Name must be at most 150 characters')
    .test('name', 'Use letters, space, dot or apostrophe only', (value) =>
      !value || NAME_RE.test(value)
    ),
  mobileNumber: Yup.string()
    .trim()
    .required('Mobile number is required')
    .matches(MOBILE_RE, 'Enter a valid 10-digit mobile number'),
  alternateMobile: optionalMatch(MOBILE_RE, 'Enter a valid 10-digit mobile number').test(
    'different',
    'Alternate mobile must be different from mobile',
    function check(value) {
      return !value || value.trim() !== String(this.parent.mobileNumber ?? '').trim();
    }
  ),
  email: Yup.string().trim().email('Enter a valid email').max(150),
  password: Yup.string().test(
    'length',
    'Password must be at least 6 characters',
    (value) => !value || value.length >= 6
  ),
  confirmPassword: Yup.string().when('password', {
    is: (value: string | undefined) => Boolean(value?.trim()),
    then: (schema) =>
      schema.oneOf([Yup.ref('password')], 'Passwords must match').required('Confirm password'),
    otherwise: (schema) => schema,
  }),
  dateOfBirth: optionalPastDate('Date of Birth').test(
    'adult',
    'Staff must be at least 18 years old',
    (value) => !value || Number(computeAgeFromDob(value) || 0) >= 18
  ),
  registrationDate: optionalPastDate('Entry Date'),
  currentPincode: optionalMatch(PIN_RE, 'Enter a valid 6-digit pin code'),
  officePincode: optionalMatch(PIN_RE, 'Enter a valid 6-digit pin code'),
  correspondPincode: optionalMatch(PIN_RE, 'Enter a valid 6-digit pin code'),
  resPhone: optionalMatch(PHONE_RE, 'Enter a valid phone number'),
  officePhone: optionalMatch(PHONE_RE, 'Enter a valid phone number'),
  correspondPhone: optionalMatch(PHONE_RE, 'Enter a valid phone number'),
  officeMobile: optionalMatch(MOBILE_RE, 'Enter a valid 10-digit mobile number'),
  correspondMobile: optionalMatch(MOBILE_RE, 'Enter a valid 10-digit mobile number'),
});

const FIELD_SECTION: Record<string, SectionId> = {
  mobileNumber: 'contact',
  alternateMobile: 'contact',
  email: 'contact',
  password: 'contact',
  confirmPassword: 'contact',
  currentPincode: 'address',
  officePincode: 'address',
  correspondPincode: 'address',
  resPhone: 'address',
  officePhone: 'address',
  correspondPhone: 'address',
  officeMobile: 'address',
  correspondMobile: 'address',
};

const MAX_IMAGE_BYTES = 1024 * 1024;

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

/*
 * This function is used to define the FieldError type.
*/
function FieldError({ name }: { name: string }) {
  return <ErrorMessage name={name} component="div" className="gr-field-error" />;
}

/*
 * This function is used to define the Req type.
*/
function Req() {
  return <span className="req">*</span>;
}

/*
 * This function is used to define the StaffSection type.
*/
function StaffSection({
  id,
  icon: Icon,
  title,
  description,
  errorCount,
  children,
}: {
  id: SectionId;
  icon: ComponentType<{ size?: number }>;
  title: string;
  description: string;
  errorCount: number;
  children: ReactNode;
}) {
  return (
    <section id={`staff-sec-${id}`} className={`staff-sec${errorCount ? ' has-error' : ''}`}>
      <header className="staff-sec-head">
        <span className="staff-sec-icon" aria-hidden="true">
          <Icon size={16} />
        </span>
        <div className="staff-sec-title">
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        {errorCount > 0 && (
          <span className="staff-sec-badge">
            {errorCount} field{errorCount === 1 ? '' : 's'} to fix
          </span>
        )}
      </header>
      <div className="staff-sec-body">{children}</div>
    </section>
  );
}

/*
 * This function is used to define the residentialBlock type.
*/
const residentialBlock = (values: StaffRegistrationFormValues) => ({
  offDoorNo: values.resDoorNo,
  offStreetName: values.resStreetName,
  officeAddressLine1: values.currentAddressLine1,
  officeCity: values.currentCity,
  officeDistrict: values.currentDistrict,
  officeState: values.currentState,
  officeCountry: values.currentCountry,
  officePincode: values.currentPincode,
  officePhone: values.resPhone,
  officeMobile: values.mobileNumber,
});

/*
 * This function is used to define the residentialToCorrespond type.
*/
const residentialToCorrespond = (values: StaffRegistrationFormValues) => ({
  corrDoorNo: values.resDoorNo,
  corrStreetName: values.resStreetName,
  correspondAddressLine1: values.currentAddressLine1,
  correspondCity: values.currentCity,
  correspondDistrict: values.currentDistrict,
  correspondState: values.currentState,
  correspondCountry: values.currentCountry,
  correspondPincode: values.currentPincode,
  correspondPhone: values.resPhone,
  correspondMobile: values.mobileNumber,
});

/*
 * This function is used to define the officeToCorrespond type.
*/
const officeToCorrespond = (values: StaffRegistrationFormValues) => ({
  corrDoorNo: values.offDoorNo,
  corrStreetName: values.offStreetName,
  correspondAddressLine1: values.officeAddressLine1,
  correspondCity: values.officeCity,
  correspondDistrict: values.officeDistrict,
  correspondState: values.officeState,
  correspondCountry: values.officeCountry,
  correspondPincode: values.officePincode,
  correspondPhone: values.officePhone,
  correspondMobile: values.officeMobile,
});

/*
 * This function is used to define the AddressKey type.
*/
type AddressKey = keyof StaffRegistrationFormValues;

/*
 * This function is used to define the PincodeAutofill type.
*/
function PincodeAutofill({
  pinField,
  areaField,
  districtField,
  stateField,
  countryField,
}: {
  pinField: AddressKey;
  areaField: AddressKey;
  districtField: AddressKey;
  stateField: AddressKey;
  countryField: AddressKey;
}) {
  const { values, setFieldValue } = useFormikContext<StaffRegistrationFormValues>();
  const pincode = String(values[pinField] ?? '').trim();
  const lastFetched = useRef(pincode);
  const [state, setState] = useState<{ kind: 'idle' | 'loading' | 'done' | 'error'; text?: string }>({
    kind: 'idle',
  });

  useEffect(() => {
    if (!/^\d{6}$/.test(pincode)) {
      setState({ kind: 'idle' });
      if (pincode.length < 6) lastFetched.current = '';
      return;
    }
    if (lastFetched.current === pincode) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setState({ kind: 'loading', text: 'Fetching location…' });
      branchApi
        .lookupPincode(pincode)
        .then(async (result) => {
          if (cancelled) return;
          lastFetched.current = pincode;
          await setFieldValue(areaField, (result.area || result.city || '').trim(), false);
          await setFieldValue(districtField, (result.district || '').trim(), false);
          await setFieldValue(stateField, (result.state || '').trim(), false);
          await setFieldValue(countryField, (result.country || 'India').trim(), false);
          setState({ kind: 'done', text: 'Area, district, state filled.' });
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setState({ kind: 'error', text: apiErrorMessage(err, 'Pincode not found.') });
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pincode, areaField, districtField, stateField, countryField, setFieldValue]);

  if (state.kind === 'idle') return null;
  return <div className={`gr-pin-status is-${state.kind}`}>{state.text}</div>;
}

/*
 * This function is used to define the AddressCard type.
*/
const AddressCard = ({
  title,
  actions,
  doorField,
  streetField,
  addressField,
  areaField,
  districtField,
  stateField,
  countryField,
  pinField,
  phoneField,
  mobileField,
  faxField,
  readOnly,
}: {
  title: string;
  actions?: ReactNode;
  doorField: AddressKey;
  streetField: AddressKey;
  addressField: AddressKey;
  areaField: AddressKey;
  districtField: AddressKey;
  stateField: AddressKey;
  countryField: AddressKey;
  pinField: AddressKey;
  phoneField: AddressKey;
  mobileField?: AddressKey;
  faxField?: AddressKey;
  readOnly: boolean;
}) => (
  <div className="col-lg-4">
    <div className="staff-addr-card">
      <div className="staff-addr-head">
        <span>{title}</span>
        {actions}
      </div>
      <div className="row g-2">
        <div className="col-4">
          <label className="form-label">Door No</label>
          <Field name={doorField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-8">
          <label className="form-label">Street</label>
          <Field name={streetField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-12">
          <label className="form-label">Address</label>
          <Field name={addressField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-6">
          <label className="form-label">Pin Code</label>
          <Field
            name={pinField}
            className="form-control"
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit pin"
            disabled={readOnly}
          />
          <FieldError name={pinField} />
          {!readOnly && (
            <PincodeAutofill
              pinField={pinField}
              areaField={areaField}
              districtField={districtField}
              stateField={stateField}
              countryField={countryField}
            />
          )}
        </div>
        <div className="col-6">
          <label className="form-label">Area</label>
          <Field name={areaField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-6">
          <label className="form-label">District</label>
          <Field name={districtField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-6">
          <label className="form-label">State</label>
          <Field name={stateField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-6">
          <label className="form-label">Country</label>
          <Field name={countryField} className="form-control" disabled={readOnly} />
        </div>
        <div className="col-6">
          <label className="form-label">Phone</label>
          <Field
            name={phoneField}
            className="form-control"
            inputMode="numeric"
            maxLength={12}
            disabled={readOnly}
          />
          <FieldError name={phoneField} />
        </div>
        {mobileField && (
          <div className="col-6">
            <label className="form-label">Mobile</label>
            <Field
              name={mobileField}
              className="form-control"
              inputMode="numeric"
              maxLength={10}
              disabled={readOnly}
            />
            <FieldError name={mobileField} />
          </div>
        )}
        {faxField && (
          <div className="col-6">
            <label className="form-label">Fax</label>
            <Field name={faxField} className="form-control" disabled={readOnly} />
          </div>
        )}
      </div>
    </div>
  </div>
);

/*
 * This function is used to define the StaffFormPage type.
*/
export default function StaffFormPage({ mode, userId }: StaffFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [detail, setDetail] = useState<EmployeeDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [savedUserId, setSavedUserId] = useState<number | null>(
    userId && Number.isFinite(userId) ? userId : null
  );

  const title =
    mode === 'view' ? 'View Staff' : mode === 'edit' ? 'Edit Staff' : 'Staff Registration';

  const loadBranches = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    let cancelled = false;
    roleApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => {
        if (!cancelled) setRoles(result.data);
      })
      .catch(() => {
        if (!cancelled) setRoles([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!userId || !isEdit) return;
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await employeeApi.get(userId);
        if (cancelled) return;
        setDetail(data);
        setSavedUserId(data.userID);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(apiErrorMessage(err, 'Unable to load Staff.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isEdit]);

  const initialValues = useMemo(() => {
    if (detail) return detailToStaffRegistrationForm(detail);
    const base = emptyStaffRegistrationForm();
    if (mode === 'create' && !base.agentCode) {
      base.agentCode = generateStaffCode();
    }
    return base;
  }, [detail, mode]);

  if (loadingRecord) {
    return (
      <div className="emp-page py-5 text-center">
        <LoadingSpinner label="Loading staff…" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page staff-form-page">
        <div className="staff-form-head">
          <span className="lv-head-icon" aria-hidden="true">
            <UserRound size={18} />
          </span>
          <div className="staff-form-head-text">
            <h2>{title}</h2>
          </div>
          <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
            <List size={15} />
            <span>Go To List</span>
          </Link>
        </div>
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }

  const codeReadOnly = readOnly || Boolean(savedUserId);

  return (
    <div className="emp-page staff-form-page">
      <div className="staff-form-head">
        <span className="lv-head-icon" aria-hidden="true">
          <UserRound size={18} />
        </span>
        <div className="staff-form-head-text">
          <h2>{title}</h2>
          <p>
            {mode === 'view'
              ? 'Staff profile details.'
              : 'Fill in the staff details below. Fields marked * are required.'}
          </p>
        </div>
        <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
          <List size={15} />
          <span>Go To List</span>
        </Link>
      </div>

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          errors,
          setFieldValue,
          setValues,
          setErrors,
          setStatus,
          isSubmitting,
          status,
          setSubmitting,
          setTouched,
          dirty,
        }) => {
          const errorCount = (id: SectionId) =>
            Object.keys(errors).filter((key) => (FIELD_SECTION[key] ?? 'personal') === id).length;

          const onDobChange = async (event: ChangeEvent<HTMLInputElement>) => {
            const dob = event.target.value;
            await setFieldValue('dateOfBirth', dob);
            await setFieldValue('age', computeAgeFromDob(dob));
          };

          const onMediaPick = async (
            field: 'photoDataUrl' | 'signatureDataUrl',
            fileNameField: 'photoFileName' | 'signatureFileName',
            event: ChangeEvent<HTMLInputElement>
          ) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (!file.type.startsWith('image/')) {
              notifyError('Invalid file', 'Please choose an image file (JPG, PNG).');
              event.target.value = '';
              return;
            }
            if (file.size > MAX_IMAGE_BYTES) {
              notifyError('File too large', 'Image must be 1 MB or smaller.');
              event.target.value = '';
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              void setFieldValue(field, String(reader.result ?? ''));
              void setFieldValue(fileNameField, file.name);
            };
            reader.readAsDataURL(file);
          };

          const onCopyToggle = async (
            field: 'copyResToOffice' | 'copyResToCorrespond' | 'copyOffToCorrespond',
            checked: boolean
          ) => {
            await setFieldValue(field, checked);
            if (!checked) return;
            if (field === 'copyResToOffice') {
              await setValues({ ...values, copyResToOffice: true, ...residentialBlock(values) });
            } else if (field === 'copyResToCorrespond') {
              await setValues({
                ...values,
                copyResToCorrespond: true,
                ...residentialToCorrespond(values),
              });
            } else {
              await setValues({
                ...values,
                copyOffToCorrespond: true,
                ...officeToCorrespond(values),
              });
            }
          };

          const focusFirstError = (formErrors: Record<string, string>) => {
            window.requestAnimationFrame(() => {
              const target = Array.from(
                document.querySelectorAll<HTMLElement>('.staff-form-page [name]')
              ).find((el) => formErrors[el.getAttribute('name') ?? '']);
              target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              target?.focus({ preventScroll: true });
            });
          };

          const saveStaff = async () => {
            if (readOnly) return;
            setStatus(null);
            try {
              await submitSchema.validate(values, { abortEarly: false });
              setErrors({});
            } catch (validationError) {
              if (validationError instanceof Yup.ValidationError) {
                const formErrors: Record<string, string> = {};
                validationError.inner.forEach((item) => {
                  if (item.path && !formErrors[item.path]) formErrors[item.path] = item.message;
                });
                const errorKeys = Object.keys(formErrors);
                await setTouched(
                  Object.fromEntries(errorKeys.map((key) => [key, true])),
                  false
                );
                setErrors(formErrors);
                setStatus(
                  `Please fix ${errorKeys.length} highlighted field${
                    errorKeys.length === 1 ? '' : 's'
                  } before saving.`
                );
                notifyError('Validation failed', formErrors[errorKeys[0]] ?? 'Please check the form.');
                focusFirstError(formErrors);
                return;
              }
            }

            setSubmitting(true);
            try {
              const branchName =
                branches.find((item) => String(item.branchID) === values.branchId)?.branchName ??
                undefined;
              const payload = buildStaffRegistrationPayload(values, branchName);
              const id = savedUserId;
              const name = values.agentName.trim();
              if (id) {
                await employeeApi.update(id, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Staff "${name}" updated successfully.` },
                });
              } else {
                await employeeApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Staff "${name}" registered successfully.` },
                });
              }
            } catch (err: unknown) {
              const message = apiErrorMessage(err, 'Unable to save Staff.');
              setStatus(message);
              notifyError('Save failed', message);
              setSubmitting(false);
            }
          };

          return (
            <Form className="staff-form">
              {status && <div className="alert alert-danger py-2 mb-3">{status}</div>}

              <StaffSection
                id="personal"
                icon={UserRound}
                title="Personal Information"
                description="Branch, name, family and identity details"
                errorCount={errorCount('personal')}
              >
                <div className="row g-3">
                  <div className="col-xl-9 col-lg-8">
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label">
                          Branch <Req />
                        </label>
                        <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <FieldError name="branchId" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">
                          Role <Req />
                        </label>
                        <Field as="select" name="roleId" className="form-select" disabled={readOnly}>
                          <option value="">Select role</option>
                          {roles
                            .filter((role) => role.isActive || String(role.roleID) === values.roleId)
                            .map((role) => (
                              <option key={role.roleID} value={String(role.roleID)}>
                                {role.roleName}
                              </option>
                            ))}
                        </Field>
                        <FieldError name="roleId" />
                        {!readOnly && roles.length === 0 && (
                          <small className="text-muted">No roles found. Create one under Security → Roles.</small>
                        )}
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">User Code</label>
                        <Field
                          name="agentCode"
                          className="form-control"
                          disabled={codeReadOnly}
                          readOnly={codeReadOnly}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">
                          Staff Name <Req />
                        </label>
                        <div className="input-group">
                          <Field
                            as="select"
                            name="namePrefix"
                            className="form-select staff-prefix"
                            disabled={readOnly}
                            aria-label="Prefix"
                          >
                            <option value="">—</option>
                            <option value="Mr.">Mr.</option>
                            <option value="Mrs.">Mrs.</option>
                            <option value="Ms.">Ms.</option>
                            <option value="Dr.">Dr.</option>
                          </Field>
                          <Field
                            name="agentName"
                            className="form-control"
                            placeholder="First name"
                            disabled={readOnly}
                          />
                        </div>
                        <FieldError name="agentName" />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Father / Husband Name</label>
                        <div className="input-group">
                          <Field
                            as="select"
                            name="relationType"
                            className="form-select staff-prefix"
                            disabled={readOnly}
                            aria-label="Relation"
                          >
                            <option value="">—</option>
                            <option value="S/o">S/o</option>
                            <option value="D/o">D/o</option>
                            <option value="W/o">W/o</option>
                          </Field>
                          <Field
                            name="fatherHusbandName"
                            className="form-control"
                            maxLength={150}
                            disabled={readOnly}
                          />
                        </div>
                        <FieldError name="fatherHusbandName" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">Date of Birth</label>
                        <Field
                          name="dateOfBirth"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
                          max={todayIso()}
                          onChange={onDobChange}
                        />
                        <FieldError name="dateOfBirth" />
                      </div>
                      <div className="col-md-2">
                        <label className="form-label">Age</label>
                        <Field name="age" className="form-control" readOnly disabled />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label d-block">Gender</label>
                        <div className="staff-choice-group">
                          {['Male', 'Female'].map((gender) => (
                            <label key={gender} className="staff-choice">
                              <Field
                                type="radio"
                                name="gender"
                                value={gender}
                                className="form-check-input"
                                disabled={readOnly}
                              />
                              <span>{gender}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Occupation</label>
                        <Field as="select" name="occupation" className="form-select" disabled={readOnly}>
                          <option value="">Select</option>
                          {MEMBER_OCCUPATION_OPTIONS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      {values.occupation === 'Other' ? (
                        <div className="col-md-6">
                          <label className="form-label">Occupation (Other)</label>
                          <Field name="occupationOther" className="form-control" disabled={readOnly} />
                        </div>
                      ) : null}
                      <div className="col-md-6">
                        <label className="form-label">Entry Date</label>
                        <Field
                          name="registrationDate"
                          type="date"
                          className="form-control"
                          max={todayIso()}
                          disabled={readOnly}
                        />
                        <FieldError name="registrationDate" />
                      </div>
                    </div>
                  </div>

                  <div className="col-xl-3 col-lg-4">
                    <div className="staff-media">
                      {(
                        [
                          ['photoDataUrl', 'photoFileName', 'Photo'],
                          ['signatureDataUrl', 'signatureFileName', 'Signature'],
                        ] as const
                      ).map(([dataField, nameField, label]) => (
                        <div key={dataField} className="staff-media-item">
                          <span className="form-label">{label}</span>
                          <label
                            className={`staff-media-drop${
                              dataField === 'signatureDataUrl' ? ' is-wide' : ''
                            }${readOnly ? ' is-disabled' : ''}`}
                          >
                            {values[dataField] ? (
                              <img src={values[dataField]} alt={label} />
                            ) : (
                              <span className="staff-media-empty">
                                <Camera size={18} />
                                {readOnly ? `No ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
                              </span>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              disabled={readOnly}
                              onChange={(event) => {
                                void onMediaPick(dataField, nameField, event);
                              }}
                            />
                          </label>
                          <small className="staff-media-note">
                            {values[nameField] || 'JPG or PNG, max 1 MB'}
                          </small>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </StaffSection>

              <StaffSection
                id="contact"
                icon={Phone}
                title="Contact & Login"
                description="Mobile, email and portal password"
                errorCount={errorCount('contact')}
              >
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">
                      Mobile <Req />
                    </label>
                    <Field
                      name="mobileNumber"
                      className="form-control"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit mobile"
                      disabled={readOnly}
                    />
                    <FieldError name="mobileNumber" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Alternate Mobile</label>
                    <Field
                      name="alternateMobile"
                      className="form-control"
                      inputMode="numeric"
                      maxLength={10}
                      disabled={readOnly}
                    />
                    <FieldError name="alternateMobile" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Email</label>
                    <Field name="email" type="email" className="form-control" disabled={readOnly} />
                    <FieldError name="email" />
                  </div>
                  {!readOnly && (
                    <>
                      <div className="col-md-4">
                        <label className="form-label">Password</label>
                        <Field
                          name="password"
                          type="password"
                          className="form-control"
                          autoComplete="new-password"
                          placeholder={values.passwordSet ? 'Leave blank to keep current' : 'Min 6 characters'}
                        />
                        <FieldError name="password" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">Confirm Password</label>
                        <Field
                          name="confirmPassword"
                          type="password"
                          className="form-control"
                          autoComplete="new-password"
                        />
                        <FieldError name="confirmPassword" />
                      </div>
                    </>
                  )}
                </div>
              </StaffSection>

              <StaffSection
                id="address"
                icon={MapPin}
                title="Address Information"
                description="Residential, office and correspondence addresses"
                errorCount={errorCount('address')}
              >
                <div className="row g-3">
                  <AddressCard
                    title="Residential"
                    doorField="resDoorNo"
                    streetField="resStreetName"
                    addressField="currentAddressLine1"
                    areaField="currentCity"
                    districtField="currentDistrict"
                    stateField="currentState"
                    countryField="currentCountry"
                    pinField="currentPincode"
                    phoneField="resPhone"
                    readOnly={readOnly}
                  />
                  <AddressCard
                    title="Office"
                    actions={
                      !readOnly && (
                        <label className="staff-copy">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={values.copyResToOffice}
                            onChange={(event) => {
                              void onCopyToggle('copyResToOffice', event.target.checked);
                            }}
                          />
                          Same as Residential
                        </label>
                      )
                    }
                    doorField="offDoorNo"
                    streetField="offStreetName"
                    addressField="officeAddressLine1"
                    areaField="officeCity"
                    districtField="officeDistrict"
                    stateField="officeState"
                    countryField="officeCountry"
                    pinField="officePincode"
                    phoneField="officePhone"
                    mobileField="officeMobile"
                    faxField="officeFax"
                    readOnly={readOnly}
                  />
                  <AddressCard
                    title="Correspondence"
                    actions={
                      !readOnly && (
                        <span className="staff-copy-group">
                          <label className="staff-copy">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={values.copyResToCorrespond}
                              onChange={(event) => {
                                void onCopyToggle('copyResToCorrespond', event.target.checked);
                              }}
                            />
                            Residential
                          </label>
                          <label className="staff-copy">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={values.copyOffToCorrespond}
                              onChange={(event) => {
                                void onCopyToggle('copyOffToCorrespond', event.target.checked);
                              }}
                            />
                            Office
                          </label>
                        </span>
                      )
                    }
                    doorField="corrDoorNo"
                    streetField="corrStreetName"
                    addressField="correspondAddressLine1"
                    areaField="correspondCity"
                    districtField="correspondDistrict"
                    stateField="correspondState"
                    countryField="correspondCountry"
                    pinField="correspondPincode"
                    phoneField="correspondPhone"
                    mobileField="correspondMobile"
                    readOnly={readOnly}
                  />
                </div>
              </StaffSection>

              <div className="staff-form-footer">
                <span className="staff-form-footer-note">
                  {readOnly ? 'Read-only view' : (
                    <>
                      Fields marked <Req /> are required
                    </>
                  )}
                </span>
                <button
                  type="button"
                  className="sc-btn sc-btn--ghost"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) {
                      return;
                    }
                    navigate(LIST_PATH);
                  }}
                >
                  <X size={15} />
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button
                    type="button"
                    className="sc-btn sc-btn--success"
                    disabled={isSubmitting}
                    onClick={() => {
                      void saveStaff();
                    }}
                  >
                    <Save size={15} />
                    {isSubmitting ? 'Saving...' : savedUserId ? 'Update Staff' : 'Save Staff'}
                  </button>
                )}
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
