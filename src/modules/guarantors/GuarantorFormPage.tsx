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
  Calendar,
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
import { useEntryPermission } from '../../permissions/useEntryPermission';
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
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import '../../styles/chit-group-entry.css';
import '../../styles/guarantor-entry.css';
import '../../styles/list-views.css';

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

const toDisplayDate = (iso: string) => {
  const match = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
};

const fromDisplayDate = (textValue: string) => {
  const match = textValue.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return '';
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

/*
 * This function is used to define the DateBox type.
*/
function DateBox({
  value,
  disabled,
  max,
  min,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  max?: string;
  min?: string;
  onChange: (iso: string) => void;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const isoValue = String(value || '').slice(0, 10);
  const [textValue, setTextValue] = useState(toDisplayDate(isoValue));

  useEffect(() => {
    setTextValue(toDisplayDate(isoValue));
  }, [isoValue]);

  const commit = (next: string) => {
    setTextValue(next);
    const iso = fromDisplayDate(next);
    if (iso || next.trim() === '') onChange(iso);
  };

  return (
    <span className="cg-entry-date">
      <input
        type="text"
        value={textValue}
        placeholder="DD/MM/YYYY"
        disabled={disabled}
        onChange={(event) => commit(event.target.value)}
      />
      <button
        type="button"
        className="cg-entry-cal"
        disabled={disabled}
        aria-label="Choose date"
        onClick={() => pickerRef.current?.showPicker?.()}
      >
        <Calendar size={14} />
      </button>
      <input
        ref={pickerRef}
        type="date"
        value={isoValue}
        max={max}
        min={min}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}

/*
 * This function is used to define the EntryRow type.
*/
function EntryRow({
  label,
  required,
  wide,
  asDiv,
  children,
}: {
  label: string;
  required?: boolean;
  wide?: boolean;
  asDiv?: boolean;
  children: ReactNode;
}) {
  const content = (
    <>
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className={`cg-entry-control${wide ? ' is-wide' : ''}`}>{children}</span>
    </>
  );
  if (asDiv) return <div className="cg-entry-row">{content}</div>;
  return <label className="cg-entry-row">{content}</label>;
}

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
 * This function is used to define the MaskedField type.
*/
function MaskedField({
  name,
  maxLength,
  mode,
  disabled,
  placeholder,
}: {
  name: string;
  maxLength: number;
  mode: 'digits' | 'alnum-upper';
  disabled: boolean;
  placeholder?: string;
}) {
  const [field, , helpers] = useField<string>(name);
  return (
    <input
      {...field}
      type="text"
      value={field.value ?? ''}
      inputMode={mode === 'digits' ? 'numeric' : 'text'}
      maxLength={maxLength}
      placeholder={placeholder}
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
  <div className="guarantor-address-col">
    <h4>{prefix}</h4>
    <EntryRow label="Door No">
      <Field name={doorField} maxLength={20} disabled={readOnly} />
      <FieldError name={String(doorField)} />
    </EntryRow>
    <EntryRow label="Street">
      <Field name={streetField} maxLength={100} disabled={readOnly} />
      <FieldError name={String(streetField)} />
    </EntryRow>
    <EntryRow label="Address" required={required}>
      <Field name={addressField} maxLength={250} disabled={readOnly} />
      <FieldError name={String(addressField)} />
    </EntryRow>
    <EntryRow label="Pin Code" required={required}>
      <MaskedField
        name={String(pinField)}
        mode="digits"
        maxLength={6}
        placeholder="6-digit pin"
        disabled={readOnly}
      />
      <FieldError name={String(pinField)} />
      {!readOnly ? (
        <PincodeAutofill
          pinField={pinField}
          areaField={areaField}
          districtField={districtField}
          stateField={stateField}
          countryField={countryField}
        />
      ) : null}
    </EntryRow>
    <EntryRow label="Area" required={required}>
      <Field name={areaField} maxLength={100} disabled={readOnly} />
      <FieldError name={String(areaField)} />
    </EntryRow>
    <EntryRow label="District" required={required}>
      <Field name={districtField} maxLength={100} disabled={readOnly} />
      <FieldError name={String(districtField)} />
    </EntryRow>
    <EntryRow label="State" required={required}>
      <Field name={stateField} maxLength={100} disabled={readOnly} />
      <FieldError name={String(stateField)} />
    </EntryRow>
    <EntryRow label="Country">
      <Field name={countryField} maxLength={100} disabled={readOnly} />
      <FieldError name={String(countryField)} />
    </EntryRow>
    <EntryRow label="Phone">
      <MaskedField name={String(phoneField)} mode="digits" maxLength={12} disabled={readOnly} />
      <FieldError name={String(phoneField)} />
    </EntryRow>
    {mobileField ? (
      <EntryRow label="Mobile" required={required && mobileField === 'mobileNumber'}>
        <MaskedField name={String(mobileField)} mode="digits" maxLength={10} disabled={readOnly} />
        {mobileField !== 'mobileNumber' ? <FieldError name={String(mobileField)} /> : null}
      </EntryRow>
    ) : null}
    {faxField ? (
      <EntryRow label="Fax">
        <MaskedField name={String(faxField)} mode="digits" maxLength={12} disabled={readOnly} />
        <FieldError name={String(faxField)} />
      </EntryRow>
    ) : null}
    {showEmail ? (
      <EntryRow label="Email">
        <input type="text" value={emailValue ?? ''} readOnly disabled />
      </EntryRow>
    ) : null}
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
  const inputRef = useRef<HTMLInputElement>(null);
  const Placeholder = kind === 'photo' ? ImageIcon : PenLine;
  return (
    <div className="gr-media">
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
          <div className="gr-media-actions">
            {!readOnly ? (
              <button
                type="button"
                className="gr-media-btn"
                onClick={() => inputRef.current?.click()}
              >
                <Upload size={12} />
                {src ? 'Change' : 'Upload'}
              </button>
            ) : null}
            {src ? (
              <button
                type="button"
                className="gr-media-btn"
                onClick={() => onPreview({ src, title: label })}
              >
                <Eye size={12} />
                Preview
              </button>
            ) : null}
            {!readOnly && src ? (
              <button type="button" className="gr-media-btn is-danger" onClick={onClear}>
                <Trash2 size={12} />
                Remove
              </button>
            ) : null}
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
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
  const { canSave } = useEntryPermission(mode === 'edit');

  const [detail, setDetail] = useState<GuarantorDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedGuarantorId, setSavedGuarantorId] = useState<number | null>(guarantorId && Number.isFinite(guarantorId) ? guarantorId : null);

  const title =
    mode === 'view'
      ? 'VIEW GUARANTOR'
      : mode === 'edit'
        ? 'EDIT GUARANTOR REGISTRATION'
        : 'GUARANTOR REGISTRATION';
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
      <div className="cg-entry-page guarantor-entry-page">
        <p className="mb-0">Loading guarantor...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page guarantor-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  const autoCode = mode === 'create' && !savedGuarantorId;

  return (
    <div className="cg-entry-page guarantor-entry-page">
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
          const onDobChange = async (iso: string) => {
            await setFieldValue('dateOfBirth', iso);
            await setFieldValue('age', computeAgeFromDob(iso));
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
            <Form className="cg-entry-form">
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ShieldCheck size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity={mode === 'create' ? 'guarantor' : undefined}
                  label="Guarantor Code"
                  value={detail?.guarantorCode || values.guarantorCode}
                />
              </div>

              {successMessage ? <div className="cg-entry-alert cg-entry-alert--ok">{successMessage}</div> : null}
              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <UserRound size={15} aria-hidden="true" />
                  Person / Contact Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Branch Name" required>
                      <Field as="select" name="branchId" disabled={readOnly}>
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="branchId" />
                    </EntryRow>
                    <EntryRow label="Guarantor Code">
                      <Field
                        name="guarantorCode"
                        placeholder="Select branch to generate"
                        disabled
                        readOnly
                      />
                      <GuarantorCodeAutofill enabled={autoCode} />
                    </EntryRow>
                    <EntryRow label="Password">
                      <Field
                        name="password"
                        maxLength={50}
                        type="password"
                        autoComplete="new-password"
                        disabled={readOnly}
                        placeholder={values.passwordSet ? 'Password is set (enter to change)' : ''}
                      />
                      <FieldError name="password" />
                    </EntryRow>
                    <EntryRow label="Confirm Password" required={Boolean(values.password)}>
                      <Field
                        name="confirmPassword"
                        maxLength={50}
                        type="password"
                        autoComplete="new-password"
                        disabled={readOnly}
                      />
                      <FieldError name="confirmPassword" />
                    </EntryRow>
                    <EntryRow label="Prefix">
                      <Field as="select" name="namePrefix" disabled={readOnly}>
                        <option value="">—</option>
                        <option value="Mr.">Mr.</option>
                        <option value="Mrs.">Mrs.</option>
                        <option value="Ms.">Ms.</option>
                        <option value="Dr.">Dr.</option>
                      </Field>
                    </EntryRow>
                    <EntryRow label="First Name" required>
                      <Field name="guarantorName" maxLength={100} disabled={readOnly} />
                      <FieldError name="guarantorName" />
                    </EntryRow>
                    <EntryRow label="Relation">
                      <Field as="select" name="relationType" disabled={readOnly}>
                        <option value="">—</option>
                        <option value="S/o">S/o</option>
                        <option value="D/o">D/o</option>
                        <option value="W/o">W/o</option>
                      </Field>
                    </EntryRow>
                    <EntryRow label="Father / Husband" required>
                      <Field name="fatherHusbandName" maxLength={100} disabled={readOnly} />
                      <FieldError name="fatherHusbandName" />
                    </EntryRow>
                    <EntryRow label="Occupation">
                      <Field as="select" name="occupation" disabled={readOnly}>
                        <option value="">Select</option>
                        {MEMBER_OCCUPATION_OPTIONS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    {values.occupation === 'Other' ? (
                      <EntryRow label="Occupation (Other)" required>
                        <Field name="occupationOther" maxLength={100} disabled={readOnly} />
                        <FieldError name="occupationOther" />
                      </EntryRow>
                    ) : null}
                    <EntryRow label="Mobile" required>
                      <MaskedField
                        name="mobileNumber"
                        mode="digits"
                        maxLength={10}
                        placeholder="10-digit mobile"
                        disabled={readOnly}
                      />
                      <FieldError name="mobileNumber" />
                    </EntryRow>
                    <EntryRow label="Alternate Mobile">
                      <MaskedField name="alternateMobile" mode="digits" maxLength={10} disabled={readOnly} />
                      <FieldError name="alternateMobile" />
                    </EntryRow>
                    <EntryRow label="Email">
                      <Field name="email" type="email" maxLength={150} disabled={readOnly} />
                      <FieldError name="email" />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Gender" required asDiv>
                      <span className="guarantor-entry-radios">
                        <span>
                          <Field type="radio" name="gender" value="Male" disabled={readOnly} />
                          Male
                        </span>
                        <span>
                          <Field type="radio" name="gender" value="Female" disabled={readOnly} />
                          Female
                        </span>
                      </span>
                      <FieldError name="gender" />
                    </EntryRow>
                    <EntryRow label="Date of Birth" required>
                      <DateBox
                        value={values.dateOfBirth}
                        disabled={readOnly}
                        max={todayIso()}
                        onChange={(iso) => {
                          void onDobChange(iso);
                        }}
                      />
                      <FieldError name="dateOfBirth" />
                    </EntryRow>
                    <EntryRow label="Entry Date" required>
                      <DateBox
                        value={values.registrationDate}
                        disabled={readOnly}
                        max={todayIso()}
                        onChange={(iso) => {
                          void setFieldValue('registrationDate', iso);
                        }}
                      />
                      <FieldError name="registrationDate" />
                    </EntryRow>
                    <EntryRow label="Age">
                      <Field name="age" readOnly disabled />
                    </EntryRow>
                    <EntryRow label="Photo" asDiv wide>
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
                    </EntryRow>
                    <EntryRow label="Signature" asDiv wide>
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
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <MapPin size={15} aria-hidden="true" />
                  Address Information
                </h3>
                <div className="guarantor-address-grid">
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
                </div>
                <div className="guarantor-copy-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={values.copyResToOffice}
                      disabled={readOnly}
                      onChange={(event) => {
                        void onCopyToggle('copyResToOffice', event.target.checked);
                      }}
                    />
                    Copy Residential → Office
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={values.copyResToCorrespond}
                      disabled={readOnly}
                      onChange={(event) => {
                        void onCopyToggle('copyResToCorrespond', event.target.checked);
                      }}
                    />
                    Copy Residential → Corresponding
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={values.copyOffToCorrespond}
                      disabled={readOnly}
                      onChange={(event) => {
                        void onCopyToggle('copyOffToCorrespond', event.target.checked);
                      }}
                    />
                    Copy Office → Corresponding
                  </label>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Briefcase size={15} aria-hidden="true" />
                  Employee Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Organization">
                      <Field name="organization" maxLength={150} disabled={readOnly} />
                      <FieldError name="organization" />
                    </EntryRow>
                    <EntryRow label="Department">
                      <Field name="department" maxLength={100} disabled={readOnly} />
                      <FieldError name="department" />
                    </EntryRow>
                    <EntryRow label="Designation">
                      <Field name="designation" maxLength={100} disabled={readOnly} />
                      <FieldError name="designation" />
                    </EntryRow>
                    <EntryRow label="PF Number">
                      <Field name="pfNumber" maxLength={30} disabled={readOnly} />
                      <FieldError name="pfNumber" />
                    </EntryRow>
                    <EntryRow label="Date of Joining">
                      <DateBox
                        value={values.dateOfJoining}
                        disabled={readOnly}
                        max={todayIso()}
                        onChange={(iso) => {
                          void setFieldValue('dateOfJoining', iso);
                        }}
                      />
                      <FieldError name="dateOfJoining" />
                    </EntryRow>
                    <EntryRow label="Retirement Date">
                      <DateBox
                        value={values.retirementDate}
                        disabled={readOnly}
                        min={values.dateOfJoining || undefined}
                        onChange={(iso) => {
                          void setFieldValue('retirementDate', iso);
                        }}
                      />
                      <FieldError name="retirementDate" />
                    </EntryRow>
                    <EntryRow label="IT PAN">
                      <MaskedField
                        name="itPan"
                        mode="alnum-upper"
                        maxLength={10}
                        placeholder="ABCDE1234F"
                        disabled={readOnly}
                      />
                      <FieldError name="itPan" />
                    </EntryRow>
                    <EntryRow label="TAN Number">
                      <MaskedField
                        name="tanNumber"
                        mode="alnum-upper"
                        maxLength={10}
                        placeholder="ABCD12345E"
                        disabled={readOnly}
                      />
                      <FieldError name="tanNumber" />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    {SALARY_FIELDS.map(([field, label]) => (
                      <EntryRow key={field} label={label}>
                        <Field name={field}>
                          {({ field: input }: { field: { name: string; value: string } }) => (
                            <input
                              {...input}
                              type="number"
                              min={0}
                              step="0.01"
                              inputMode="decimal"
                              className="is-amount"
                              disabled={readOnly}
                              onChange={(event) => {
                                void onSalaryFieldChange(field, event);
                              }}
                            />
                          )}
                        </Field>
                        <FieldError name={field} />
                      </EntryRow>
                    ))}
                    <EntryRow label="Net Salary">
                      <Field
                        name="netSalary"
                        readOnly
                        disabled
                        value={computeNetSalary(values) || values.netSalary}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Building2 size={15} aria-hidden="true" />
                  Business Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Firm Name">
                      <Field name="firmName" maxLength={150} disabled={readOnly} />
                      <FieldError name="firmName" />
                    </EntryRow>
                    <EntryRow label="Nature of Business">
                      <Field name="businessNature" maxLength={150} disabled={readOnly} />
                      <FieldError name="businessNature" />
                    </EntryRow>
                    <EntryRow label="Business Capital">
                      <Field
                        name="businessCapital"
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        className="is-amount"
                        disabled={readOnly}
                      />
                      <FieldError name="businessCapital" />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Business Income">
                      <Field
                        name="businessIncome"
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        className="is-amount"
                        disabled={readOnly}
                      />
                      <FieldError name="businessIncome" />
                    </EntryRow>
                    <EntryRow label="IT PAN">
                      <MaskedField
                        name="businessItPan"
                        mode="alnum-upper"
                        maxLength={10}
                        placeholder="ABCDE1234F"
                        disabled={readOnly}
                      />
                      <FieldError name="businessItPan" />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <div className="cg-entry-actions">
                <div className="cg-entry-buttons">
                  {!readOnly && canSave ? (
                    <button
                      type="button"
                      className="cg-entry-save"
                      disabled={isSubmitting}
                      onClick={() => {
                        void saveGuarantor();
                      }}
                    >
                      <Save size={14} />
                      {isSubmitting ? 'Saving' : 'Save'}
                    </button>
                  ) : null}
                  <button type="button" className="cg-entry-cancel" onClick={() => navigate(LIST_PATH)}>
                    <X size={14} />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
                    <List size={14} />
                    Go To List
                  </button>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>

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
