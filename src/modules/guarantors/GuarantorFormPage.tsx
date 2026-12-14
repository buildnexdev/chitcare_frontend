/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the guarantor form page for the guarantors.
 */
import { Formik, Form, Field, getIn, useField, useFormikContext } from 'formik';
import {
  Briefcase,
  Building2,
  Eye,
  Image as ImageIcon,
  List,
  MapPin,
  PenLine,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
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
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  MEMBER_OCCUPATION_OPTIONS,
  computeAgeFromDob,
  computeNetSalary,
} from '../../services/memberService';
import {
  buildGuarantorRegistrationPayload,
  detailToRegistrationForm,
  emptyGuarantorRegistrationForm,
  guarantorApi,
  type GuarantorDetail,
  type GuarantorRegistrationFormValues,
} from '../../services/guarantorService';
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';

const LIST_PATH = '/masters/guarantor-management';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the GuarantorFormPageProps type.
*/
type GuarantorFormPageProps = {
  mode: FormMode;
  guarantorId?: number;
};

const NAME_RE = /^[A-Za-z][A-Za-z.'\s]*$/;
const MOBILE_RE = /^[6-9]\d{9}$/;
const PHONE_RE = /^\d{6,12}$/;
const PIN_RE = /^[1-9]\d{5}$/;
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
const TAN_RE = /^[A-Z]{4}\d{5}[A-Z]$/;
const PF_RE = /^[A-Za-z0-9/-]+$/;

/*
 * This function is used to define the todayIso type.
*/
const todayIso = () => new Date().toISOString().slice(0, 10);

/*
 * This function is used to define the ageOn type.
*/
const ageOn = (dob: string) => {
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
};

/*
 * This function is used to define the text type.
*/
const text = (max: number) => Yup.string().trim().max(max, `Maximum ${max} characters`);

/*
 * This function is used to define the pattern type.
*/
const pattern = (re: RegExp, message: string, max = 100) =>
  text(max).matches(re, { message, excludeEmptyString: true });

/*
 * This function is used to define the personName type.
*/
const personName = (label: string) =>
  pattern(NAME_RE, `${label} must contain letters only`, 100);
const mobile = pattern(MOBILE_RE, 'Enter a valid 10-digit mobile number', 10);
const phone = pattern(PHONE_RE, 'Enter 6 to 12 digits', 12);
const pincode = pattern(PIN_RE, 'Enter a valid 6-digit pin code', 6);
const pan = pattern(PAN_RE, 'Invalid PAN (e.g. ABCDE1234F)', 10);

/*
 * This function is used to define the amount type.
*/
const amount = (label: string) =>
  Yup.number()
    .transform((value, original) => (original === '' || original == null ? 0 : value))
    .typeError(`${label} must be a number`)
    .min(0, `${label} cannot be negative`)
    .max(9999999999, `${label} is too large`);

/*
 * This function is used to define the notFuture type.
*/
const notFuture = (label: string) =>
  Yup.string().test('not-future', `${label} cannot be in the future`, (value) => !value || value <= todayIso());

/*
 * This function is used to define the grossSalary type.
*/
const grossSalary = (values: Record<string, unknown>) =>
  ['basicSalary', 'hra', 'da', 'othersAllowance'].reduce(
    (sum, key) => sum + (Number(values[key]) || 0),
    0
  );

const SALARY_FIELDS = [
  ['basicSalary', 'Basic Salary'],
  ['hra', 'HRA'],
  ['da', 'DA'],
  ['othersAllowance', 'Others Allowance'],
  ['deductions', 'Deductions'],
] as const;

const submitSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  password: Yup.string().test(
    'min',
    'Password must be at least 6 characters',
    (value) => !value || value.length >= 6
  ),
  confirmPassword: Yup.string().when('password', {
    is: (value: string | undefined) => Boolean(value?.trim()),
    then: (schema) =>
      schema.required('Confirm password is required').oneOf([Yup.ref('password')], 'Passwords must match'),
    otherwise: (schema) => schema,
  }),
  guarantorName: personName('First Name').required('First Name is required'),
  fatherHusbandName: personName('Father / Husband Name').required('Father / Husband Name is required'),
  occupationOther: Yup.string().when('occupation', {
    is: 'Other',
    then: () => text(100).required('Specify the occupation'),
    otherwise: (schema) => schema,
  }),
  gender: Yup.string().required('Gender is required'),
  dateOfBirth: Yup.string()
    .required('Date of Birth is required')
    .test('past', 'Date of Birth cannot be in the future', (value) => !value || value <= todayIso())
    .test('adult', 'Guarantor must be at least 18 years old', (value) => !value || ageOn(value) >= 18)
    .test('max-age', 'Enter a valid Date of Birth', (value) => !value || ageOn(value) <= 100),
  registrationDate: notFuture('Entry Date').required('Entry Date is required'),
  mobileNumber: mobile.required('Mobile number is required'),
  alternateMobile: mobile.test(
    'different',
    'Alternate mobile must differ from mobile',
    (value, context) => !value || value !== context.parent.mobileNumber
  ),
  email: Yup.string().trim().email('Enter a valid email').max(150, 'Maximum 150 characters'),

  resDoorNo: text(20),
  resStreetName: text(100),
  currentAddressLine1: text(250).required('Address is required'),
  currentCity: text(100).required('Area is required'),
  currentDistrict: pattern(NAME_RE, 'District must contain letters only').required('District is required'),
  currentState: pattern(NAME_RE, 'State must contain letters only').required('State is required'),
  currentCountry: pattern(NAME_RE, 'Country must contain letters only'),
  currentPincode: pincode.required('Pin Code is required'),
  resPhone: phone,

  offDoorNo: text(20),
  offStreetName: text(100),
  officeAddressLine1: text(250),
  officeCity: text(100),
  officeDistrict: pattern(NAME_RE, 'District must contain letters only'),
  officeState: pattern(NAME_RE, 'State must contain letters only'),
  officeCountry: pattern(NAME_RE, 'Country must contain letters only'),
  officePincode: pincode,
  officePhone: phone,
  officeMobile: mobile,
  officeFax: phone,

  corrDoorNo: text(20),
  corrStreetName: text(100),
  correspondAddressLine1: text(250),
  correspondCity: text(100),
  correspondDistrict: pattern(NAME_RE, 'District must contain letters only'),
  correspondState: pattern(NAME_RE, 'State must contain letters only'),
  correspondCountry: pattern(NAME_RE, 'Country must contain letters only'),
  correspondPincode: pincode,
  correspondPhone: phone,
  correspondMobile: mobile,

  organization: text(150),
  department: text(100),
  designation: text(100),
  pfNumber: pattern(PF_RE, 'PF Number allows letters, digits, / and - only', 30),
  dateOfJoining: notFuture('Date of Joining'),
  retirementDate: Yup.string().test(
    'after-joining',
    'Retirement Date must be after Date of Joining',
    (value, context) => !value || !context.parent.dateOfJoining || value > context.parent.dateOfJoining
  ),
  basicSalary: amount('Basic Salary'),
  hra: amount('HRA'),
  da: amount('DA'),
  othersAllowance: amount('Others Allowance'),
  deductions: amount('Deductions').test(
    'within-gross',
    'Deductions cannot exceed total salary',
    (value, context) => !value || value <= grossSalary(context.parent)
  ),
  itPan: pan,
  tanNumber: pattern(TAN_RE, 'Invalid TAN (e.g. ABCD12345E)', 10),

  firmName: text(150),
  businessNature: text(150),
  businessCapital: amount('Business Capital'),
  businessIncome: amount('Business Income'),
  businessItPan: pan,
});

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
  const { errors, touched } = useFormikContext<GuarantorRegistrationFormValues>();
  const error = getIn(errors, name);
  if (!error || !getIn(touched, name)) return null;
  return <div className="gr-field-error">{String(error)}</div>;
}

/*
 * This function is used to define the FieldLabel type.
*/
function FieldLabel({
  children,
  required,
  className = '',
}: {
  children: ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={`form-label branch-form-label ${className}`.trim()}>
      {children}
      {required ? <span className="req">*</span> : null}
    </label>
  );
}

/*
 * This function is used to define the MaskedField type.
*/
function MaskedField({
  name,
  maxLength,
  mode,
  disabled,
  small,
  placeholder,
}: {
  name: string;
  maxLength: number;
  mode: 'digits' | 'alnum-upper';
  disabled: boolean;
  small?: boolean;
  placeholder?: string;
}) {
  const [field, , helpers] = useField<string>(name);
  return (
    <input
      {...field}
      value={field.value ?? ''}
      inputMode={mode === 'digits' ? 'numeric' : 'text'}
      maxLength={maxLength}
      placeholder={placeholder}
      className={`form-control${small ? ' form-control-sm' : ''}`}
      disabled={disabled}
      onChange={(event) => {
        const raw = event.target.value;
        const clean =
          mode === 'digits' ? raw.replace(/\D/g, '') : raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
        void helpers.setValue(clean.slice(0, maxLength));
      }}
    />
  );
}

/*
 * This function is used to define the residentialBlock type.
*/
const residentialBlock = (values: GuarantorRegistrationFormValues) => ({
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
const residentialToCorrespond = (values: GuarantorRegistrationFormValues) => ({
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
const officeToCorrespond = (values: GuarantorRegistrationFormValues) => ({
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
 * This function is used to define the AddressColumnFields type.
*/
const AddressColumnFields = ({
  prefix,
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
  showEmail,
  emailValue,
  required = false,
}: {
  required?: boolean;
  prefix: string;
  doorField: keyof GuarantorRegistrationFormValues;
  streetField: keyof GuarantorRegistrationFormValues;
  addressField: keyof GuarantorRegistrationFormValues;
  areaField: keyof GuarantorRegistrationFormValues;
  districtField: keyof GuarantorRegistrationFormValues;
  stateField: keyof GuarantorRegistrationFormValues;
  countryField: keyof GuarantorRegistrationFormValues;
  pinField: keyof GuarantorRegistrationFormValues;
  phoneField: keyof GuarantorRegistrationFormValues;
  mobileField?: keyof GuarantorRegistrationFormValues;
  faxField?: keyof GuarantorRegistrationFormValues;
  readOnly: boolean;
  showEmail?: boolean;
  emailValue?: string;
}) => (
  <div className="col-12 col-md-4">
    <div className="gr-address-col">
    <h6 className="gr-address-title">{prefix}</h6>
    <div className="row g-2">
      <div className="col-6">
        <FieldLabel>Door No</FieldLabel>
        <Field name={doorField} maxLength={20} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={doorField} />
      </div>
      <div className="col-6">
        <FieldLabel>Street</FieldLabel>
        <Field name={streetField} maxLength={100} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={streetField} />
      </div>
      <div className="col-12">
        <FieldLabel required={required}>Address</FieldLabel>
        <Field name={addressField} maxLength={250} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={addressField} />
      </div>
      <div className="col-6">
        <FieldLabel required={required}>Pin Code</FieldLabel>
        <MaskedField
          name={pinField}
          mode="digits"
          maxLength={6}
          small
          placeholder="6-digit pin"
          disabled={readOnly}
        />
        <FieldError name={pinField} />
        {!readOnly ? (
          <PincodeAutofill
            pinField={pinField}
            areaField={areaField}
            districtField={districtField}
            stateField={stateField}
            countryField={countryField}
          />
        ) : null}
      </div>
      <div className="col-6">
        <FieldLabel required={required}>Area</FieldLabel>
        <Field name={areaField} maxLength={100} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={areaField} />
      </div>
      <div className="col-6">
        <FieldLabel required={required}>District</FieldLabel>
        <Field name={districtField} maxLength={100} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={districtField} />
      </div>
      <div className="col-6">
        <FieldLabel required={required}>State</FieldLabel>
        <Field name={stateField} maxLength={100} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={stateField} />
      </div>
      <div className="col-6">
        <FieldLabel>Country</FieldLabel>
        <Field name={countryField} maxLength={100} className="form-control form-control-sm" disabled={readOnly} />
        <FieldError name={countryField} />
      </div>
      <div className="col-6">
        <FieldLabel>Phone</FieldLabel>
        <MaskedField name={phoneField} mode="digits" maxLength={12} small disabled={readOnly} />
        <FieldError name={phoneField} />
      </div>
      {mobileField && (
        <div className="col-6">
          <FieldLabel required={required && mobileField === 'mobileNumber'}>Mobile</FieldLabel>
          <MaskedField name={mobileField} mode="digits" maxLength={10} small disabled={readOnly} />
          {mobileField !== 'mobileNumber' ? <FieldError name={mobileField} /> : null}
        </div>
      )}
      {faxField && (
        <div className="col-6">
          <FieldLabel>Fax</FieldLabel>
          <MaskedField name={faxField} mode="digits" maxLength={12} small disabled={readOnly} />
          <FieldError name={faxField} />
        </div>
      )}
      {showEmail && (
        <div className="col-6">
          <label className="form-label branch-form-label">Email</label>
          <input className="form-control form-control-sm" value={emailValue ?? ''} readOnly disabled />
        </div>
      )}
    </div>
    </div>
  </div>
);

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
  pinField: keyof GuarantorRegistrationFormValues;
  areaField: keyof GuarantorRegistrationFormValues;
  districtField: keyof GuarantorRegistrationFormValues;
  stateField: keyof GuarantorRegistrationFormValues;
  countryField: keyof GuarantorRegistrationFormValues;
}) {
  const { values, setFieldValue } = useFormikContext<GuarantorRegistrationFormValues>();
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
          await setFieldValue(areaField, result.area || result.city || '', false);
          await setFieldValue(districtField, result.district || '', false);
          await setFieldValue(stateField, result.state || '', false);
          await setFieldValue(countryField, result.country || 'India', true);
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
 * This function is used to define the GuarantorCodeAutofill type.
*/
function GuarantorCodeAutofill({ enabled }: { enabled: boolean }) {
  const { values, setFieldValue } = useFormikContext<GuarantorRegistrationFormValues>();
  const branchId = values.branchId;

  useEffect(() => {
    if (!enabled) return;
    if (!branchId) {
      void setFieldValue('guarantorCode', '');
      return;
    }
    let cancelled = false;
    guarantorApi
      .nextCode(Number(branchId))
      .then((result) => {
        if (!cancelled) void setFieldValue('guarantorCode', result.guarantorCode);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, branchId, setFieldValue]);

  return null;
}

const MEDIA_MAX_SIDE = 600;

/*
 * This function is used to define the downscaleImage type.
*/
const downscaleImage = (file: File, outputType: 'image/jpeg' | 'image/png') =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const source = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, MEDIA_MAX_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(source);
          return;
        }
        if (outputType === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const result = canvas.toDataURL(outputType, 0.85);
        resolve(result.length < source.length ? result : source);
      };
      img.src = source;
    };
    reader.readAsDataURL(file);
  });

/*
 * This function is used to define the MediaPreview type.
*/
type MediaPreview = { src: string; title: string };

/*
 * This function is used to define the MediaUpload type.
*/
function MediaUpload({
  label,
  kind,
  src,
  fileName,
  readOnly,
  onPick,
  onClear,
  onPreview,
}: {
  label: string;
  kind: 'photo' | 'signature';
  src: string;
  fileName: string;
  readOnly: boolean;
  onPick: (event: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  onPreview: (preview: MediaPreview) => void;
}) {
  const inputId = `guarantor-${kind}-input`;
  const Placeholder = kind === 'photo' ? ImageIcon : PenLine;
  return (
    <div className="gr-media">
      <label className="form-label branch-form-label">{label}</label>
      <div className={`gr-media-box is-${kind}`}>
        <button
          type="button"
          className="gr-media-thumb"
          disabled={!src}
          title={src ? `Preview ${label.toLowerCase()}` : `No ${label.toLowerCase()} uploaded`}
          onClick={() => src && onPreview({ src, title: label })}
        >
          {src ? <img src={src} alt={label} /> : <Placeholder size={20} />}
          {src ? (
            <span className="gr-media-zoom" aria-hidden="true">
              <Eye size={14} />
            </span>
          ) : null}
        </button>
        <div className="gr-media-meta">
          <span className="gr-media-name" title={fileName || undefined}>
            {src ? fileName || `${label} attached` : `No ${label.toLowerCase()}`}
          </span>
          {!readOnly ? (
            <div className="gr-media-actions">
              <label htmlFor={inputId} className="gr-media-btn">
                <Upload size={12} />
                {src ? 'Change' : 'Upload'}
              </label>
              {src ? (
                <button type="button" className="gr-media-btn is-danger" onClick={onClear}>
                  <Trash2 size={12} />
                  Remove
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="d-none"
          disabled={readOnly}
          onChange={(event) => {
            onPick(event);
            event.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

/*
 * This function is used to define the GuarantorFormPage type.
*/
export default function GuarantorFormPage({ mode, guarantorId }: GuarantorFormPageProps) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<MediaPreview | null>(null);
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [detail, setDetail] = useState<GuarantorDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedGuarantorId, setSavedGuarantorId] = useState<number | null>(guarantorId && Number.isFinite(guarantorId) ? guarantorId : null);

  const title =
    mode === 'view' ? 'View Guarantor' : mode === 'edit' ? 'Edit Guarantor Registration' : 'Guarantor Registration';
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
    if (!guarantorId || !isEdit) return;
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await guarantorApi.get(guarantorId);
        if (cancelled) return;
        setDetail(data);
        setSavedGuarantorId(data.guarantorId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(apiErrorMessage(err, 'Unable to load guarantor.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [guarantorId, isEdit]);

  const initialValues = useMemo(() => {
    if (detail) return detailToRegistrationForm(detail);
    const base = emptyGuarantorRegistrationForm();
    base.guarantorCode = '';
    return base;
  }, [detail, mode]);

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading guarantor...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <div className="emp-page-header mb-3">
          <Link to={LIST_PATH} className="text-decoration-none small text-muted">
            ← Back to guarantors
          </Link>
          <h2 className="h4 mb-0 mt-1">{title}</h2>
        </div>
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  const autoCode = mode === 'create' && !savedGuarantorId;

  return (
    <div className="sc-page">
      <section className="sc-card">
      <header className="sc-head">
        <span className="lv-head-icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </span>
        <div className="sc-head-text">
          <h1 className="sc-title">{title}</h1>
          <p className="sc-subtitle">Personal, address, employment and business details of the guarantor.</p>
        </div>
        <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
          <List size={15} />
          <span>Go To List</span>
        </Link>
      </header>

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={submitSchema}
        validateOnBlur
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          setFieldValue,
          setValues,
          validateForm,
          setTouched,
          setStatus,
          isSubmitting,
          status,
          setSubmitting,
        }) => {
          const onDobChange = async (event: ChangeEvent<HTMLInputElement>) => {
            const dob = event.target.value;
            await setFieldValue('dateOfBirth', dob);
            await setFieldValue('age', computeAgeFromDob(dob));
          };

          const onSalaryFieldChange = async (
            field: keyof GuarantorRegistrationFormValues,
            event: ChangeEvent<HTMLInputElement>
          ) => {
            const next = { ...values, [field]: event.target.value };
            await setFieldValue(field, event.target.value);
            await setFieldValue('netSalary', computeNetSalary(next));
          };

          const onMediaPick = async (
            field: 'photoDataUrl' | 'signatureDataUrl',
            fileNameField: 'photoFileName' | 'signatureFileName',
            event: ChangeEvent<HTMLInputElement>
          ) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (!file.type.startsWith('image/')) {
              setStatus('Only image files can be uploaded for photo and signature.');
              return;
            }
            try {
              const dataUrl = await downscaleImage(file, field === 'photoDataUrl' ? 'image/jpeg' : 'image/png');
              await setFieldValue(field, dataUrl);
              await setFieldValue(fileNameField, file.name);
            } catch {
              setStatus('Unable to read the selected image.');
            }
          };

          const onCopyToggle = async (
            field: 'copyResToOffice' | 'copyResToCorrespond' | 'copyOffToCorrespond',
            checked: boolean
          ) => {
            await setFieldValue(field, checked);
            if (!checked) return;
            if (field === 'copyResToOffice') {
              await setValues({
                ...values,
                copyResToOffice: true,
                ...residentialBlock(values),
              });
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

          const saveGuarantor = async () => {
            if (readOnly) return;
            setStatus(null);
            setSuccessMessage(null);
            const formErrors = await validateForm();
            const errorFields = Object.keys(formErrors);
            if (errorFields.length > 0) {
              await setTouched(
                Object.fromEntries(errorFields.map((field) => [field, true])),
                false
              );
              setStatus(
                `Please fix ${errorFields.length} highlighted field${errorFields.length > 1 ? 's' : ''} before saving.`
              );
              window.setTimeout(() => {
                document
                  .querySelector('.gr-field-error')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }, 0);
              return;
            }

            setSubmitting(true);
            try {
              const payload = buildGuarantorRegistrationPayload({
                ...values,
                introducedAsGuarantor: true,
                netSalary: computeNetSalary(values) || values.netSalary,
              });
              const id = savedGuarantorId;
              if (id) {
                await guarantorApi.update(id, payload);
                navigate(LIST_PATH, { state: { flash: 'Guarantor updated successfully.' } });
              } else {
                const created = await guarantorApi.create(payload);
                setSavedGuarantorId(created.guarantorId);
                navigate(LIST_PATH, {
                  state: {
                    flash: created.guarantorCode
                      ? `Guarantor ${created.guarantorCode} registered successfully.`
                      : 'Guarantor registered successfully.',
                  },
                });
              }
            } catch (err: unknown) {
              setSuccessMessage(null);
              setStatus(apiErrorMessage(err, 'Unable to save guarantor.'));
            } finally {
              setSubmitting(false);
            }
          };

          return (
            <Form>
                  {successMessage && (
                    <div className="alert alert-success py-2 mx-3 mt-3 mb-0">{successMessage}</div>
                  )}
                  {status && <div className="alert alert-danger py-2 mx-3 mt-3 mb-0">{status}</div>}

                  <div>
                    <section className="sc-section">
                      <h6 className="sc-section-title">
                        <UserRound size={14} />
                        Person / Contact Information
                      </h6>
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required>Branch Name</FieldLabel>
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
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Guarantor Code</FieldLabel>
                          <Field
                            name="guarantorCode"
                            className="form-control"
                            placeholder="Select branch to generate"
                            disabled
                            readOnly
                          />
                          <GuarantorCodeAutofill enabled={autoCode} />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Password</FieldLabel>
                          <Field
                            name="password"
                            maxLength={50}
                            type="password"
                            className="form-control"
                            autoComplete="new-password"
                            disabled={readOnly}
                            placeholder={values.passwordSet ? 'Password is set (enter to change)' : ''}
                          />
                          <FieldError name="password" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required={Boolean(values.password)}>Confirm Password</FieldLabel>
                          <Field
                            name="confirmPassword"
                            maxLength={50}
                            type="password"
                            className="form-control"
                            autoComplete="new-password"
                            disabled={readOnly}
                          />
                          <FieldError name="confirmPassword" />
                        </div>
                        <div className="col-6 col-sm-3 col-lg-2">
                          <FieldLabel>Prefix</FieldLabel>
                          <Field as="select" name="namePrefix" className="form-select" disabled={readOnly}>
                            <option value="">—</option>
                            <option value="Mr.">Mr.</option>
                            <option value="Mrs.">Mrs.</option>
                            <option value="Ms.">Ms.</option>
                            <option value="Dr.">Dr.</option>
                          </Field>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required>First Name</FieldLabel>
                          <Field name="guarantorName" maxLength={100} className="form-control" disabled={readOnly} />
                          <FieldError name="guarantorName" />
                        </div>
                        <div className="col-6 col-sm-3 col-lg-2">
                          <FieldLabel>Relation</FieldLabel>
                          <Field as="select" name="relationType" className="form-select" disabled={readOnly}>
                            <option value="">—</option>
                            <option value="S/o">S/o</option>
                            <option value="D/o">D/o</option>
                            <option value="W/o">W/o</option>
                          </Field>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required>Father / Husband Name</FieldLabel>
                          <Field
                            name="fatherHusbandName"
                            maxLength={100}
                            className="form-control"
                            disabled={readOnly}
                          />
                          <FieldError name="fatherHusbandName" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Occupation</FieldLabel>
                          <Field as="select" name="occupation" className="form-select" disabled={readOnly}>
                            <option value="">Select</option>
                            {MEMBER_OCCUPATION_OPTIONS.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
                        </div>
                        {values.occupation === 'Other' && (
                          <div className="col-12 col-sm-6 col-lg-3">
                            <FieldLabel required>Occupation (Other)</FieldLabel>
                            <Field
                              name="occupationOther"
                              maxLength={100}
                              className="form-control"
                              disabled={readOnly}
                            />
                            <FieldError name="occupationOther" />
                          </div>
                        )}
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required className="d-block">Gender</FieldLabel>
                          <div className="d-flex gap-3 pt-1">
                            <label className="form-check">
                              <Field
                                type="radio"
                                name="gender"
                                value="Male"
                                className="form-check-input"
                                disabled={readOnly}
                              />
                              <span className="form-check-label">Male</span>
                            </label>
                            <label className="form-check">
                              <Field
                                type="radio"
                                name="gender"
                                value="Female"
                                className="form-check-input"
                                disabled={readOnly}
                              />
                              <span className="form-check-label">Female</span>
                            </label>
                          </div>
                          <FieldError name="gender" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required>Date of Birth</FieldLabel>
                          <Field
                            name="dateOfBirth"
                            type="date"
                            max={todayIso()}
                            className="form-control"
                            disabled={readOnly}
                            onChange={onDobChange}
                          />
                          <FieldError name="dateOfBirth" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required>Entry Date</FieldLabel>
                          <Field
                            name="registrationDate"
                            type="date"
                            max={todayIso()}
                            className="form-control"
                            disabled={readOnly}
                          />
                          <FieldError name="registrationDate" />
                        </div>
                        <div className="col-6 col-sm-3 col-lg-2">
                          <FieldLabel>Age</FieldLabel>
                          <Field name="age" className="form-control" readOnly disabled />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel required>Mobile</FieldLabel>
                          <MaskedField
                            name="mobileNumber"
                            mode="digits"
                            maxLength={10}
                            placeholder="10-digit mobile"
                            disabled={readOnly}
                          />
                          <FieldError name="mobileNumber" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Alternate Mobile</FieldLabel>
                          <MaskedField name="alternateMobile" mode="digits" maxLength={10} disabled={readOnly} />
                          <FieldError name="alternateMobile" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Email</FieldLabel>
                          <Field name="email" type="email" maxLength={150} className="form-control" disabled={readOnly} />
                          <FieldError name="email" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <MediaUpload
                            label="Photo"
                            kind="photo"
                            src={values.photoDataUrl}
                            fileName={values.photoFileName}
                            readOnly={readOnly}
                            onPick={(event) => {
                              void onMediaPick('photoDataUrl', 'photoFileName', event);
                            }}
                            onClear={() => {
                              void setFieldValue('photoDataUrl', '');
                              void setFieldValue('photoFileName', '');
                            }}
                            onPreview={setPreview}
                          />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <MediaUpload
                            label="Signature"
                            kind="signature"
                            src={values.signatureDataUrl}
                            fileName={values.signatureFileName}
                            readOnly={readOnly}
                            onPick={(event) => {
                              void onMediaPick('signatureDataUrl', 'signatureFileName', event);
                            }}
                            onClear={() => {
                              void setFieldValue('signatureDataUrl', '');
                              void setFieldValue('signatureFileName', '');
                            }}
                            onPreview={setPreview}
                          />
                        </div>
                      </div>
                    </section>

                    <section className="sc-section">
                      <h6 className="sc-section-title">
                        <MapPin size={14} />
                        Address Information
                      </h6>
                      <div className="row g-2 g-md-3">
                        <AddressColumnFields
                          prefix="Residential"
                          doorField="resDoorNo"
                          streetField="resStreetName"
                          addressField="currentAddressLine1"
                          areaField="currentCity"
                          districtField="currentDistrict"
                          stateField="currentState"
                          countryField="currentCountry"
                          pinField="currentPincode"
                          phoneField="resPhone"
                          mobileField="mobileNumber"
                          readOnly={readOnly}
                          required
                          showEmail
                          emailValue={values.email}
                        />
                        <AddressColumnFields
                          prefix="Office"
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
                        <AddressColumnFields
                          prefix="Corresponding"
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
                        <div className="col-12 mt-2 d-flex flex-wrap gap-3">
                          <label className="form-check">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={values.copyResToOffice}
                              disabled={readOnly}
                              onChange={(event) => {
                                void onCopyToggle('copyResToOffice', event.target.checked);
                              }}
                            />
                            <span className="form-check-label">Copy Residential → Office</span>
                          </label>
                          <label className="form-check">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={values.copyResToCorrespond}
                              disabled={readOnly}
                              onChange={(event) => {
                                void onCopyToggle('copyResToCorrespond', event.target.checked);
                              }}
                            />
                            <span className="form-check-label">Copy Residential → Corresponding</span>
                          </label>
                          <label className="form-check">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={values.copyOffToCorrespond}
                              disabled={readOnly}
                              onChange={(event) => {
                                void onCopyToggle('copyOffToCorrespond', event.target.checked);
                              }}
                            />
                            <span className="form-check-label">Copy Office → Corresponding</span>
                          </label>
                        </div>
                      </div>
                    </section>

                    <section className="sc-section">
                      <h6 className="sc-section-title">
                        <Briefcase size={14} />
                        Employee Details
                      </h6>
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Organization</FieldLabel>
                          <Field name="organization" maxLength={150} className="form-control" disabled={readOnly} />
                          <FieldError name="organization" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Department</FieldLabel>
                          <Field name="department" maxLength={100} className="form-control" disabled={readOnly} />
                          <FieldError name="department" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Designation</FieldLabel>
                          <Field name="designation" maxLength={100} className="form-control" disabled={readOnly} />
                          <FieldError name="designation" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>PF Number</FieldLabel>
                          <Field name="pfNumber" maxLength={30} className="form-control" disabled={readOnly} />
                          <FieldError name="pfNumber" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Date of Joining</FieldLabel>
                          <Field
                            name="dateOfJoining"
                            type="date"
                            max={todayIso()}
                            className="form-control"
                            disabled={readOnly}
                          />
                          <FieldError name="dateOfJoining" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Retirement Date</FieldLabel>
                          <Field
                            name="retirementDate"
                            type="date"
                            min={values.dateOfJoining || undefined}
                            className="form-control"
                            disabled={readOnly}
                          />
                          <FieldError name="retirementDate" />
                        </div>
                        {SALARY_FIELDS.map(([field, label]) => (
                          <div key={field} className="col-12 col-sm-6 col-lg-3">
                            <FieldLabel>{label}</FieldLabel>
                            <Field name={field}>
                              {({ field: input }: { field: { name: string; value: string } }) => (
                                <input
                                  {...input}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  inputMode="decimal"
                                  className="form-control"
                                  disabled={readOnly}
                                  onChange={(event) => {
                                    void onSalaryFieldChange(field, event);
                                  }}
                                />
                              )}
                            </Field>
                            <FieldError name={field} />
                          </div>
                        ))}
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Net Salary</FieldLabel>
                          <Field
                            name="netSalary"
                            className="form-control"
                            readOnly
                            disabled
                            value={computeNetSalary(values) || values.netSalary}
                          />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>IT PAN</FieldLabel>
                          <MaskedField
                            name="itPan"
                            mode="alnum-upper"
                            maxLength={10}
                            placeholder="ABCDE1234F"
                            disabled={readOnly}
                          />
                          <FieldError name="itPan" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>TAN Number</FieldLabel>
                          <MaskedField
                            name="tanNumber"
                            mode="alnum-upper"
                            maxLength={10}
                            placeholder="ABCD12345E"
                            disabled={readOnly}
                          />
                          <FieldError name="tanNumber" />
                        </div>
                      </div>
                    </section>

                    <section className="sc-section">
                      <h6 className="sc-section-title">
                        <Building2 size={14} />
                        Business Details
                      </h6>
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Firm Name</FieldLabel>
                          <Field name="firmName" maxLength={150} className="form-control" disabled={readOnly} />
                          <FieldError name="firmName" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Nature of Business</FieldLabel>
                          <Field name="businessNature" maxLength={150} className="form-control" disabled={readOnly} />
                          <FieldError name="businessNature" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Business Capital</FieldLabel>
                          <Field
                            name="businessCapital"
                            type="number"
                            min={0}
                            step="0.01"
                            inputMode="decimal"
                            className="form-control"
                            disabled={readOnly}
                          />
                          <FieldError name="businessCapital" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>Business Income</FieldLabel>
                          <Field
                            name="businessIncome"
                            type="number"
                            min={0}
                            step="0.01"
                            inputMode="decimal"
                            className="form-control"
                            disabled={readOnly}
                          />
                          <FieldError name="businessIncome" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <FieldLabel>IT PAN</FieldLabel>
                          <MaskedField
                            name="businessItPan"
                            mode="alnum-upper"
                            maxLength={10}
                            placeholder="ABCDE1234F"
                            disabled={readOnly}
                          />
                          <FieldError name="businessItPan" />
                        </div>
                      </div>
                    </section>
                  </div>

                  <footer className="sc-actions">
                    <button
                      type="button"
                      className="sc-btn sc-btn--ghost"
                      onClick={() => navigate(LIST_PATH)}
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
                          void saveGuarantor();
                        }}
                      >
                        <Save size={15} />
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </button>
                    )}
                  </footer>
            </Form>
          );
        }}
      </Formik>
      </section>

      {preview ? (
        <div
          className="gr-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${preview.title} preview`}
          onClick={() => setPreview(null)}
        >
          <div className="gr-lightbox-card" onClick={(event) => event.stopPropagation()}>
            <header className="gr-lightbox-head">
              <strong>{preview.title} Preview</strong>
              <button
                type="button"
                className="gr-media-btn"
                onClick={() => setPreview(null)}
                aria-label="Close preview"
              >
                <X size={14} />
              </button>
            </header>
            <img src={preview.src} alt={preview.title} />
          </div>
        </div>
      ) : null}
    </div>
  );
}


