/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member form page for the members.
 */
import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import {
  Briefcase,
  Building2,
  Calendar,
  Eye,
  EyeOff,
  Hash,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { IconField } from '../../components/ui';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFormikContext } from 'formik';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  MEMBER_OCCUPATION_OPTIONS,
  buildMemberPayload,
  computeAgeFromDob,
  createEmergencyContact,
  createEmployeeDocument,
  detailToMemberForm,
  emptyMemberForm,
  generateMemberCode,
  memberApi,
  type MemberDetail,
  type MemberFormValues,
} from '../../services/memberService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/member-management';
const DEFAULT_OTP = '000123';

const EMERGENCY_RELATIONSHIPS = [
  'Father',
  'Mother',
  'Spouse',
  'Brother',
  'Sister',
  'Son',
  'Daughter',
  'Friend',
  'Relative',
  'Guardian',
  'Other',
] as const;

const MEMBER_DOCUMENT_LABELS = [
  'Aadhaar Front Image',
  'Aadhaar Back Image',
  'PAN Card',
  'Passport Photo',
  'Signature',
  'Driving Licence',
  'Voter ID',
  'Other',
] as const;

/*
 * This function is used to define the isValidEmail type.
*/
const isValidEmail = (value: string) =>
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value.trim());

/*
 * This function is used to define the isValidPan type.
*/
const isValidPan = (value: string) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value.trim().toUpperCase());

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the MemberFormPageProps type.
*/
type MemberFormPageProps = {
  mode: FormMode;
  memberId?: number;
};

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
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

/*
 * This function is used to define the AddressBlock type.
*/
const AddressBlock = ({
  title,
  prefix,
  readOnly,
}: {
  title: string;
  prefix: 'current' | 'permanent';
  readOnly: boolean;
}) => {
  const { values, setFieldValue } = useFormikContext<MemberFormValues>();
  const [pinStatus, setPinStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [pinMessage, setPinMessage] = useState<string | null>(null);
  const lastFetched = useRef('');

  const map =
    prefix === 'current'
      ? {
          door: 'resDoorNo',
          street: 'resStreetName',
          area: 'currentAddressLine2',
          city: 'currentCity',
          pin: 'currentPincode',
          district: 'currentDistrict',
          state: 'currentState',
          country: 'currentCountry',
        }
      : {
          door: 'corrDoorNo',
          street: 'corrStreetName',
          area: 'correspondAddressLine2',
          city: 'correspondCity',
          pin: 'correspondPincode',
          district: 'correspondDistrict',
          state: 'correspondState',
          country: 'correspondCountry',
        };

  const pincode = String(values[map.pin as keyof MemberFormValues] ?? '');

  useEffect(() => {
    const pin = pincode.trim();
    if (!/^\d{6}$/.test(pin)) {
      setPinStatus('idle');
      setPinMessage(null);
      return;
    }
    if (lastFetched.current === pin) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        setPinStatus('loading');
        setPinMessage('Fetching location from pincode…');
        try {
          const result = await branchApi.lookupPincode(pin);
          if (cancelled) return;
          lastFetched.current = pin;
          await setFieldValue(map.city, result.city || result.area || '');
          await setFieldValue(map.district, result.district || '');
          await setFieldValue(map.state, result.state || '');
          await setFieldValue(map.country, result.country || 'India');
          setPinStatus('done');
          setPinMessage('City, district, state and country filled from pincode.');
        } catch (err: unknown) {
          if (cancelled) return;
          setPinStatus('error');
          setPinMessage(apiErrorMessage(err, 'Unable to fetch pincode details.'));
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pincode, setFieldValue, map.city, map.district, map.state, map.country]);

  return (
    <div className="member-address-card">
      <div className="member-address-card-head">
        <MapPin size={15} />
        <span>{title}</span>
      </div>
      <div className="member-address-card-body">
        <div className="row g-1">
          <div className="col-12">
            <IconField icon={MapPin} label="Pin Code" required>
              <Field name={map.pin}>
                {({ field }: { field: { name: string; value: string } }) => (
                  <input
                    {...field}
                    className="form-control"
                    disabled={readOnly}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit pincode first"
                    value={field.value ?? ''}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
                      void setFieldValue(map.pin, digits);
                      if (digits.length < 6) lastFetched.current = '';
                    }}
                  />
                )}
              </Field>
            </IconField>
            {pinMessage ? (
              <small
                className={
                  pinStatus === 'error'
                    ? 'text-danger'
                    : pinStatus === 'done'
                      ? 'text-success'
                      : 'text-muted'
                }
              >
                {pinMessage}
              </small>
            ) : null}
          </div>
          <div className="col-12">
            <IconField icon={Hash} label="Door No">
              <Field name={map.door} className="form-control" disabled={readOnly} />
            </IconField>
          </div>
          <div className="col-12">
            <IconField icon={MapPin} label="Street Name">
              <Field name={map.street} className="form-control" disabled={readOnly} />
            </IconField>
          </div>
          <div className="col-12">
            <IconField icon={MapPin} label="Area">
              <Field name={map.area} className="form-control" disabled={readOnly} />
            </IconField>
          </div>
          <div className="col-12">
            <IconField icon={Building2} label="City">
              <Field name={map.city} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-12">
            <IconField icon={MapPin} label="District">
              <Field name={map.district} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-12">
            <IconField icon={MapPin} label="State">
              <Field name={map.state} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-12">
            <IconField icon={MapPin} label="Country">
              <Field name={map.country} className="form-control" disabled />
            </IconField>
          </div>
        </div>
      </div>
    </div>
  );
};

/*
 * This function is used to define the MemberFormPage type.
*/
export default function MemberFormPage({ mode, memberId }: MemberFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedMemberId, setSavedMemberId] = useState<number | null>(
    memberId && Number.isFinite(memberId) ? memberId : null
  );
  const [nextMemberCode, setNextMemberCode] = useState('');
  const [loadingCode, setLoadingCode] = useState(mode === 'create' && !isEdit);
  const [otpSent, setOtpSent] = useState(isEdit);
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(isEdit);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [mobileStatus, setMobileStatus] = useState<'idle' | 'new' | 'exists'>('idle');
  const [mobileCheckMessage, setMobileCheckMessage] = useState<string | null>(null);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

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
    if (!memberId || !isEdit) return;
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await memberApi.get(memberId);
        if (cancelled) return;
        setDetail(data);
        setSavedMemberId(data.memberId);
        setOtpVerified(true);
        setOtpSent(true);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(apiErrorMessage(err, 'Unable to load member.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [memberId, isEdit]);

  useEffect(() => {
    if (mode !== 'create' || isEdit) {
      setLoadingCode(false);
      return;
    }
    let cancelled = false;
    setLoadingCode(true);
    void (async () => {
      try {
        const next = await memberApi.nextCode();
        if (cancelled) return;
        setNextMemberCode(next.memberCode || generateMemberCode(next.nextMemberId));
      } catch {
        if (!cancelled) setNextMemberCode('');
      } finally {
        if (!cancelled) setLoadingCode(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, isEdit]);

  const initialValues = useMemo(() => {
    if (detail) return detailToMemberForm(detail);
    const base = emptyMemberForm();
    if (mode === 'create') base.memberCode = nextMemberCode;
    if (!base.branchId && branches[0]) base.branchId = String(branches[0].branchID);
    return base;
  }, [detail, mode, nextMemberCode, branches]);

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <div className="ui-inline-loader" role="status" aria-label="Loading">
          <span className="ui-loading-spinner-ring" aria-hidden="true" />
          <span>Loading member…</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          setFieldValue,
          setFieldError,
          setValues,
          setStatus,
          setSubmitting,
          isSubmitting,
          status,
        }) => {
          const validatePersonName = (label: string, value: string) => {
            const trimmed = value.trim().replace(/\s+/g, ' ');
            if (!trimmed) return `${label} is required.`;
            if (trimmed.length < 2) return `${label} must be at least 2 characters.`;
            if (trimmed.length > 100) return `${label} must be at most 100 characters.`;
            if (!/^[A-Za-z][A-Za-z .'-]{0,98}[A-Za-z.]$/.test(trimmed)) {
              return `${label} allows letters, spaces, and . ' - only.`;
            }
            return null;
          };

          const onDobChange = async (event: ChangeEvent<HTMLInputElement>) => {
            const dob = event.target.value;
            await setFieldValue('dateOfBirth', dob);
            await setFieldValue('age', computeAgeFromDob(dob));
          };

          const onPhotoPick = async (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              void setFieldValue('photoDataUrl', String(reader.result ?? ''));
              void setFieldValue('photoFileName', file.name);
            };
            reader.readAsDataURL(file);
          };

          const sendOtp = async () => {
            const mobile = values.mobileNumber.replace(/\D/g, '').slice(0, 10);
            await setFieldValue('mobileNumber', mobile);
            if (!/^\d{10}$/.test(mobile)) {
              setStatus('Enter a valid 10-digit mobile number.');
              return;
            }
            setCheckingMobile(true);
            setStatus(null);
            setMobileCheckMessage(null);
            try {
              const result = await memberApi.checkMobile(mobile, savedMemberId ?? undefined);
              if (result.exists) {
                setMobileStatus('exists');
                setMobileCheckMessage(
                  `This number already exists${
                    result.memberName ? ` (${result.memberName}${result.memberCode ? ` · ${result.memberCode}` : ''})` : ''
                  }. Use another number or open that member.`
                );
                setOtpSent(false);
                setOtpVerified(false);
                return;
              }
              setMobileStatus('new');
              setMobileCheckMessage('OTP sent to this mobile number.');
              setOtpSent(true);
              setOtpInput('');
              setOtpError(null);
              setOtpVerified(false);
              setOtpModalOpen(true);
            } catch (err: unknown) {
              setStatus(apiErrorMessage(err, 'Unable to verify mobile number.'));
            } finally {
              setCheckingMobile(false);
            }
          };

          const closeOtpModal = () => {
            setOtpModalOpen(false);
            setOtpError(null);
          };

          const verifyOtp = () => {
            if (!otpSent) {
              setOtpError('Send OTP first.');
              return;
            }
            if (!otpInput.trim()) {
              setOtpError('Enter the OTP.');
              return;
            }
            if (otpInput.trim() !== DEFAULT_OTP) {
              setOtpError('Invalid OTP. Please try again.');
              setOtpVerified(false);
              return;
            }
            setOtpError(null);
            setStatus(null);
            setOtpVerified(true);
            setOtpModalOpen(false);
            setSuccessMessage('Mobile verified. You can continue filling the form.');
          };

          const copyCurrentToPermanent = async (checked: boolean) => {
            await setFieldValue('sameAsCurrentAddress', checked);
            if (!checked) return;
            await setValues({
              ...values,
              sameAsCurrentAddress: true,
              corrDoorNo: values.resDoorNo,
              corrStreetName: values.resStreetName,
              correspondAddressLine2: values.currentAddressLine2,
              correspondCity: values.currentCity,
              correspondPincode: values.currentPincode,
              correspondDistrict: values.currentDistrict,
              correspondState: values.currentState,
              correspondCountry: values.currentCountry || 'India',
              correspondAddressLine1: values.currentAddressLine1,
            });
          };

          const saveMember = async () => {
            if (!otpVerified && mode === 'create') {
              setStatus('Verify mobile number with OTP before saving.');
              return;
            }
            if (!values.branchId) {
              setFieldError('branchId', 'Branch is required.');
              setStatus('Branch is required.');
              return;
            }
            if (!values.namePrefix.trim()) {
              setFieldError('namePrefix', 'Prefix is required.');
              setStatus('Select a prefix.');
              return;
            }
            const fullNameError = validatePersonName('Full name', values.memberName);
            if (fullNameError) {
              setFieldError('memberName', fullNameError);
              setStatus(fullNameError);
              return;
            }
            const fatherNameError = validatePersonName('Father name', values.fatherHusbandName);
            if (fatherNameError) {
              setFieldError('fatherHusbandName', fatherNameError);
              setStatus(fatherNameError);
              return;
            }
            if (!/^\d{10}$/.test(values.mobileNumber.replace(/\D/g, ''))) {
              setStatus('Mobile number must be 10 digits.');
              return;
            }
            if (
              values.alternateMobile.trim() &&
              !/^\d{10}$/.test(values.alternateMobile.replace(/\D/g, ''))
            ) {
              setStatus('Alternative number must be exactly 10 digits.');
              return;
            }
            if (values.email.trim() && !isValidEmail(values.email)) {
              setStatus('Enter a valid email address.');
              return;
            }
            for (const [index, contact] of values.emergencyContacts.entries()) {
              if (!contact.personName.trim() && !contact.mobile.trim()) continue;
              const nameError = validatePersonName(
                `Emergency contact ${index + 1} name`,
                contact.personName
              );
              if (nameError) {
                setStatus(nameError);
                return;
              }
              if (contact.mobile.trim() && !/^\d{10}$/.test(contact.mobile.replace(/\D/g, ''))) {
                setStatus(`Emergency contact ${index + 1} number must be exactly 10 digits.`);
                return;
              }
              if (contact.personName.trim() && !contact.relationship.trim()) {
                setStatus(`Select relationship for emergency contact ${index + 1}.`);
                return;
              }
            }
            if (
              values.aadhaarNumber.trim() &&
              !/^\d{12}$/.test(values.aadhaarNumber.replace(/\D/g, ''))
            ) {
              setStatus('Aadhaar number must be exactly 12 digits.');
              return;
            }
            if (values.panNumber.trim() && !isValidPan(values.panNumber)) {
              setStatus('Enter a valid PAN (e.g. ABCDE1234F).');
              return;
            }
            const pwd = values.newPassword.trim() || values.password.trim();

            setSubmitting(true);
            setStatus(null);
            setSuccessMessage(null);
            try {
              const payload = buildMemberPayload({
                ...values,
                memberName: values.memberName.trim().replace(/\s+/g, ' '),
                fatherHusbandName: values.fatherHusbandName.trim().replace(/\s+/g, ' '),
                mobileNumber: values.mobileNumber.replace(/\D/g, '').slice(0, 10),
                password: pwd,
                confirmPassword: pwd,
                itPan: values.panNumber || values.itPan,
              });
              const id = savedMemberId;
              if (id) {
                await memberApi.update(id, payload);
              } else {
                const created = await memberApi.create(payload);
                setSavedMemberId(created.memberId);
                if (created.memberCode) {
                  await setFieldValue('memberCode', created.memberCode);
                  setNextMemberCode(created.memberCode);
                }
              }
              setSuccessMessage('Member saved successfully.');
              navigate(LIST_PATH, { replace: true });
            } catch (err: unknown) {
              setSuccessMessage(null);
              setStatus(apiErrorMessage(err, 'Unable to save member.'));
            } finally {
              setSubmitting(false);
            }
          };

          return (
            <Form>
              <div className="emp-form-shell emp-form-shell--single member-form--dense">
                <section className="emp-form-main">
                  <div className="emp-form-header emp-form-header--inline">
                    <UserRound size={16} className="text-primary" />
                    <div className="emp-form-header-copy">
                      <h2>
                        {mode === 'create'
                          ? 'New Member Entry'
                          : mode === 'view'
                            ? 'View Member'
                            : 'Edit Member'}
                      </h2>
                      <p>Person, address &amp; employment in one compact screen.</p>
                    </div>
                    <div className="emp-form-header-aside">
                      <label className="emp-form-header-code-label" htmlFor="member-unique-code">
                        Member Code
                      </label>
                      <input
                        id="member-unique-code"
                        className="form-control emp-form-header-code-input"
                        value={
                          loadingCode
                            ? 'Generating…'
                            : values.memberCode || nextMemberCode || ''
                        }
                        placeholder="Auto on create"
                        disabled
                        readOnly
                      />
                      <Field type="hidden" name="memberCode" />
                    </div>
                  </div>

                  {successMessage ? (
                    <div className="alert alert-success py-2">{successMessage}</div>
                  ) : null}
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="emp-form-body emp-form-body--stacked">
                    {true ? (
                      <div className="row g-1">
                        <div className="col-12">
                          <div className="member-panel">
                            <h6 className="member-panel-title">Person / contact information</h6>
                            <div className="row g-1 align-items-end">
                              <div className="col-auto">
                                <div className="member-photo-preview member-photo-preview--sm">
                                  {values.photoDataUrl ? (
                                    <img src={values.photoDataUrl} alt="Profile preview" />
                                  ) : (
                                    <UserRound size={22} />
                                  )}
                                </div>
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <label className="form-label branch-form-label">Photo</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="form-control"
                                  disabled={readOnly}
                                  onChange={(event) => void onPhotoPick(event)}
                                />
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={Building2} label="Branch" required>
                                  <Field
                                    as="select"
                                    name="branchId"
                                    className="form-select"
                                    disabled={readOnly}
                                  >
                                    <option value="">Select branch</option>
                                    {branches.map((branch) => (
                                      <option key={branch.branchID} value={String(branch.branchID)}>
                                        {branch.branchName}
                                      </option>
                                    ))}
                                  </Field>
                                </IconField>
                                <FieldError name="branchId" />
                              </div>
                              <div className="col-6 col-lg-2">
                                <IconField icon={UserRound} label="Prefix" required>
                                  <Field
                                    as="select"
                                    name="namePrefix"
                                    className="form-select"
                                    disabled={readOnly}
                                  >
                                    <option value="">Select</option>
                                    <option value="Mr.">Mr.</option>
                                    <option value="Mrs.">Mrs.</option>
                                    <option value="Ms.">Ms.</option>
                                    <option value="Dr.">Dr.</option>
                                  </Field>
                                </IconField>
                                <FieldError name="namePrefix" />
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={UserRound} label="Full name" required>
                                  <Field
                                    name="memberName"
                                    className="form-control"
                                    disabled={readOnly}
                                    placeholder="Enter full name"
                                    maxLength={100}
                                  />
                                </IconField>
                                <FieldError name="memberName" />
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={UserRound} label="Father name" required>
                                  <Field
                                    name="fatherHusbandName"
                                    className="form-control"
                                    disabled={readOnly}
                                    placeholder="Enter father name"
                                    maxLength={100}
                                  />
                                </IconField>
                                <FieldError name="fatherHusbandName" />
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={UserRound} label="Gender">
                                  <Field
                                    as="select"
                                    name="gender"
                                    className="form-select"
                                    disabled={readOnly}
                                  >
                                    <option value="">Select</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Transgender">Transgender</option>
                                  </Field>
                                </IconField>
                              </div>
                              <div className="col-6 col-lg-2">
                                <IconField icon={Calendar} label="Date of birth">
                                  <Field
                                    name="dateOfBirth"
                                    type="date"
                                    className="form-control"
                                    disabled={readOnly}
                                    onChange={onDobChange}
                                  />
                                </IconField>
                              </div>
                              <div className="col-6 col-lg-1">
                                <IconField icon={Hash} label="Age">
                                  <Field
                                    name="age"
                                    className="form-control member-readonly-field"
                                    readOnly
                                    disabled
                                  />
                                </IconField>
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={Briefcase} label="Occupation">
                                  <Field
                                    as="select"
                                    name="occupation"
                                    className="form-select"
                                    disabled={readOnly}
                                  >
                                    <option value="">Select</option>
                                    {MEMBER_OCCUPATION_OPTIONS.map((item) => (
                                      <option key={item} value={item}>
                                        {item}
                                      </option>
                                    ))}
                                  </Field>
                                </IconField>
                              </div>
                              {values.occupation === 'Other' ? (
                                <div className="col-12 col-sm-6 col-lg-2">
                                  <IconField icon={Briefcase} label="Occupation (other)">
                                    <Field
                                      name="occupationOther"
                                      className="form-control"
                                      disabled={readOnly}
                                    />
                                  </IconField>
                                </div>
                              ) : null}
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={UserRound} label="Marital status">
                                  <Field
                                    as="select"
                                    name="maritalStatus"
                                    className="form-select"
                                    disabled={readOnly}
                                  >
                                    <option value="">Select</option>
                                    <option value="Single">Single</option>
                                    <option value="Married">Married</option>
                                    <option value="Divorced">Divorced</option>
                                  </Field>
                                </IconField>
                              </div>
                              {values.maritalStatus === 'Married' ? (
                                <>
                                  <div className="col-12 col-sm-6 col-lg-2">
                                    <IconField icon={Calendar} label="Married date">
                                      <Field
                                        name="marriedDate"
                                        type="date"
                                        className="form-control"
                                        disabled={readOnly}
                                      />
                                    </IconField>
                                  </div>
                                  <div className="col-12 col-sm-6 col-lg-2">
                                    <IconField icon={UserRound} label="Spouse name">
                                      <Field
                                        name="spouseName"
                                        className="form-control"
                                        disabled={readOnly}
                                      />
                                    </IconField>
                                  </div>
                                </>
                              ) : null}
                              {isEdit ? (
                                <div className="col-12 col-sm-6 col-lg-2">
                                  <label className="form-label branch-form-label">
                                    Current password
                                  </label>
                                  <div className="member-password-field">
                                    <Field
                                      name="currentPassword"
                                      type={showCurrentPassword ? 'text' : 'password'}
                                      className="form-control"
                                      disabled={readOnly}
                                      autoComplete="current-password"
                                    />
                                    <button
                                      type="button"
                                      className="member-password-toggle"
                                      disabled={readOnly}
                                      onClick={() => setShowCurrentPassword((open) => !open)}
                                      aria-label={
                                        showCurrentPassword ? 'Hide password' : 'Show password'
                                      }
                                    >
                                      {showCurrentPassword ? (
                                        <EyeOff size={16} />
                                      ) : (
                                        <Eye size={16} />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              ) : null}
                              <div className="col-12 col-sm-6 col-lg-2">
                                <label className="form-label branch-form-label">
                                  {isEdit ? 'New password' : 'Password'}
                                </label>
                                <div className="member-password-field">
                                  <Field
                                    name={isEdit ? 'newPassword' : 'password'}
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-control"
                                    disabled={readOnly}
                                    autoComplete="new-password"
                                  />
                                  <button
                                    type="button"
                                    className="member-password-toggle"
                                    disabled={readOnly}
                                    onClick={() => setShowPassword((open) => !open)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                  >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                  </button>
                                </div>
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField
                                  icon={Phone}
                                  label="Mobile number"
                                  required={mode === 'create'}
                                >
                                  {mode === 'create' ? (
                                    <Field name="mobileNumber">
                                      {({
                                        field,
                                      }: {
                                        field: { name: string; value: string };
                                      }) => (
                                        <input
                                          {...field}
                                          className="form-control"
                                          inputMode="numeric"
                                          maxLength={10}
                                          placeholder="10-digit mobile"
                                          value={field.value ?? ''}
                                          disabled={otpVerified || readOnly}
                                          onChange={(event) => {
                                            const digits = event.target.value
                                              .replace(/\D/g, '')
                                              .slice(0, 10);
                                            void setFieldValue('mobileNumber', digits);
                                            setOtpSent(false);
                                            setOtpVerified(false);
                                            setOtpModalOpen(false);
                                            setMobileStatus('idle');
                                            setMobileCheckMessage(null);
                                          }}
                                        />
                                      )}
                                    </Field>
                                  ) : (
                                    <Field
                                      name="mobileNumber"
                                      className="form-control member-readonly-field"
                                      readOnly
                                      disabled
                                    />
                                  )}
                                </IconField>
                              </div>
                              {mode === 'create' ? (
                                <div className="col-auto">
                                  <button
                                    type="button"
                                    className="btn btn-outline-primary"
                                    disabled={checkingMobile || readOnly || otpVerified}
                                    onClick={() => void sendOtp()}
                                  >
                                    {checkingMobile
                                      ? 'Checking…'
                                      : otpVerified
                                        ? 'Verified'
                                        : 'Get OTP'}
                                  </button>
                                </div>
                              ) : null}
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={Phone} label="Alternative number">
                                  <Field name="alternateMobile">
                                    {({ field }: { field: { name: string; value: string } }) => (
                                      <input
                                        {...field}
                                        className="form-control"
                                        disabled={readOnly}
                                        inputMode="numeric"
                                        maxLength={10}
                                        placeholder="10-digit mobile"
                                        value={field.value ?? ''}
                                        onChange={(event) => {
                                          const digits = event.target.value
                                            .replace(/\D/g, '')
                                            .slice(0, 10);
                                          void setFieldValue('alternateMobile', digits);
                                        }}
                                      />
                                    )}
                                  </Field>
                                </IconField>
                              </div>
                              <div className="col-12 col-sm-6 col-lg-2">
                                <IconField icon={Mail} label="Mail ID">
                                  <Field
                                    name="email"
                                    type="email"
                                    className="form-control"
                                    disabled={readOnly}
                                    placeholder="name@example.com"
                                    onBlur={(event: ChangeEvent<HTMLInputElement>) => {
                                      const value = event.target.value.trim();
                                      void setFieldValue('email', value);
                                      if (value && !isValidEmail(value)) {
                                        setFieldError('email', 'Enter a valid email address.');
                                      }
                                    }}
                                  />
                                </IconField>
                                <FieldError name="email" />
                              </div>
                            </div>
                            {mode === 'create' && mobileCheckMessage ? (
                              <div
                                className={`alert mt-2 mb-0 ${
                                  mobileStatus === 'exists' ? 'alert-warning' : 'alert-info'
                                }`}
                              >
                                {mobileCheckMessage}
                              </div>
                            ) : null}
                            {mode === 'create' && otpVerified ? (
                              <div className="alert alert-success mt-2 mb-0">
                                Mobile verified successfully.
                              </div>
                            ) : null}
                          </div>
                        </div>
                        <div className="col-12">
                          <div className="member-panel">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <h6 className="member-panel-title mb-0">Emergency contacts</h6>
                              {!readOnly ? (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => {
                                    void setFieldValue('emergencyContacts', [
                                      ...values.emergencyContacts,
                                      createEmergencyContact(),
                                    ]);
                                  }}
                                >
                                  <Plus size={14} className="me-1" />
                                  Add
                                </button>
                              ) : null}
                            </div>
                            <FieldArray name="emergencyContacts">
                              {({ remove }) => (
                                <div className="row g-1">
                                  {values.emergencyContacts.map((item, index) => (
                                    <div className="col-12" key={item.id}>
                                      <div className="member-array-row">
                                        <div className="row g-2">
                                          <div className="col-12 col-sm-6 col-lg-2">
                                            <label className="form-label branch-form-label">
                                              Person name
                                            </label>
                                            <Field name={`emergencyContacts.${index}.personName`}>
                                              {({
                                                field,
                                              }: {
                                                field: { name: string; value: string };
                                              }) => (
                                                <input
                                                  {...field}
                                                  className="form-control"
                                                  disabled={readOnly}
                                                  placeholder="Letters only"
                                                  value={field.value ?? ''}
                                                  onChange={(event) => {
                                                    const next = event.target.value.replace(
                                                      /[^A-Za-z .'-]/g,
                                                      ''
                                                    );
                                                    void setFieldValue(
                                                      `emergencyContacts.${index}.personName`,
                                                      next
                                                    );
                                                  }}
                                                />
                                              )}
                                            </Field>
                                          </div>
                                          <div className="col-md-3">
                                            <label className="form-label branch-form-label">
                                              Contact number
                                            </label>
                                            <Field name={`emergencyContacts.${index}.mobile`}>
                                              {({
                                                field,
                                              }: {
                                                field: { name: string; value: string };
                                              }) => (
                                                <input
                                                  {...field}
                                                  className="form-control"
                                                  disabled={readOnly}
                                                  inputMode="numeric"
                                                  maxLength={10}
                                                  placeholder="10 digits"
                                                  value={field.value ?? ''}
                                                  onChange={(event) => {
                                                    const digits = event.target.value
                                                      .replace(/\D/g, '')
                                                      .slice(0, 10);
                                                    void setFieldValue(
                                                      `emergencyContacts.${index}.mobile`,
                                                      digits
                                                    );
                                                  }}
                                                />
                                              )}
                                            </Field>
                                          </div>
                                          <div className="col-md-3">
                                            <label className="form-label branch-form-label">
                                              Relationship
                                            </label>
                                            <Field
                                              as="select"
                                              name={`emergencyContacts.${index}.relationship`}
                                              className="form-select"
                                              disabled={readOnly}
                                            >
                                              <option value="">Select</option>
                                              {EMERGENCY_RELATIONSHIPS.map((item) => (
                                                <option key={item} value={item}>
                                                  {item}
                                                </option>
                                              ))}
                                            </Field>
                                          </div>
                                          <div className="col-md-2 d-flex align-items-end">
                                            {!readOnly && values.emergencyContacts.length > 1 ? (
                                              <button
                                                type="button"
                                                className="btn btn-outline-danger w-100"
                                                onClick={() => remove(index)}
                                              >
                                                <Trash2 size={14} />
                                              </button>
                                            ) : null}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </FieldArray>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {true ? (
                      <div className="member-panel member-panel--addresses">
                        <h6 className="member-panel-title">Address details</h6>
                        <div className="member-address-grid">
                          <AddressBlock
                            title="Residential address"
                            prefix="current"
                            readOnly={readOnly}
                          />
                          <AddressBlock
                            title="Corresponding address"
                            prefix="permanent"
                            readOnly={readOnly || values.sameAsCurrentAddress}
                          />
                        </div>
                        <label className="member-chip member-chip--compact">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={values.sameAsCurrentAddress}
                            disabled={readOnly}
                            onChange={(event) => {
                              void copyCurrentToPermanent(event.target.checked);
                            }}
                          />
                          <span>Fill residential as corresponding</span>
                        </label>
                      </div>
                    ) : null}

                    {true ? (
                      <div className="member-panel">
                        <h6 className="member-panel-title">KYC details</h6>
                        <div className="row g-1">
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Aadhaar number</label>
                            <Field name="aadhaarNumber">
                              {({ field }: { field: { name: string; value: string } }) => (
                                <input
                                  {...field}
                                  className="form-control"
                                  disabled={readOnly}
                                  inputMode="numeric"
                                  maxLength={12}
                                  value={field.value ?? ''}
                                  onChange={(event) => {
                                    const digits = event.target.value
                                      .replace(/\D/g, '')
                                      .slice(0, 12);
                                    void setFieldValue('aadhaarNumber', digits);
                                  }}
                                />
                              )}
                            </Field>
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">PAN card no</label>
                            <Field name="panNumber">
                              {({ field }: { field: { name: string; value: string } }) => (
                                <input
                                  {...field}
                                  className="form-control text-uppercase"
                                  disabled={readOnly}
                                  maxLength={10}
                                  title="Format: 5 letters + 4 digits + 1 letter"
                                  value={field.value ?? ''}
                                  onChange={(event) => {
                                    const next = event.target.value
                                      .toUpperCase()
                                      .replace(/[^A-Z0-9]/g, '')
                                      .slice(0, 10);
                                    void setFieldValue('panNumber', next);
                                    if (next.length === 10 && !isValidPan(next)) {
                                      setFieldError('panNumber', 'Invalid PAN format.');
                                    } else {
                                      setFieldError('panNumber', '');
                                    }
                                  }}
                                />
                              )}
                            </Field>
                            <FieldError name="panNumber" />
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Driving licence no</label>
                            <Field
                              name="drivingLicenseNumber"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Voter ID no</label>
                            <Field name="voterIdNumber" className="form-control" disabled={readOnly} />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {true ? (
                      <div className="member-panel">
                        <h6 className="member-panel-title">Employee details</h6>
                        <div className="row g-1 align-items-end">
                          <div className="col-12 col-sm-6 col-lg-2">
                            <IconField icon={Briefcase} label="Employee type">
                              <Field
                                as="select"
                                name="employeeType"
                                className="form-select"
                                disabled={readOnly}
                              >
                                <option value="">Select</option>
                                <option value="employee">Employee</option>
                                <option value="self-employee">Self-employee</option>
                              </Field>
                            </IconField>
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Company name</label>
                            <Field
                              name="organization"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Department</label>
                            <Field name="department" className="form-control" disabled={readOnly} />
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Date of joining</label>
                            <Field
                              name="dateOfJoining"
                              type="date"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-12 col-sm-6 col-lg-2">
                            <label className="form-label branch-form-label">Remarks</label>
                            <Field
                              name="employeeDetails"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {true ? (
                      <div className="member-panel">
                        <div className="member-panel-head">
                          <h6 className="member-panel-title mb-0">Member documents</h6>
                          {!readOnly ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {
                                void setFieldValue('employeeDocuments', [
                                  ...values.employeeDocuments,
                                  createEmployeeDocument('Aadhaar Front Image'),
                                ]);
                              }}
                            >
                              <Plus size={14} className="me-1" />
                              Add document
                            </button>
                          ) : null}
                        </div>
                        {values.employeeDocuments.length === 0 ? (
                          <div className="text-muted small">No documents added yet.</div>
                        ) : (
                          <div className="member-doc-list">
                            {values.employeeDocuments.map((doc, index) => {
                              const previewOpen = previewDocId === doc.id;
                              const isCustomLabel =
                                doc.documentLabel === 'Other' ||
                                (Boolean(doc.documentLabel) &&
                                  !MEMBER_DOCUMENT_LABELS.includes(
                                    doc.documentLabel as (typeof MEMBER_DOCUMENT_LABELS)[number]
                                  ));
                              return (
                                <div className="member-doc-row" key={doc.id}>
                                  <div className="member-doc-grid">
                                    <div>
                                      <label className="form-label branch-form-label">
                                        Document name
                                      </label>
                                      <select
                                        className="form-select"
                                        disabled={readOnly}
                                        value={
                                          MEMBER_DOCUMENT_LABELS.includes(
                                            doc.documentLabel as (typeof MEMBER_DOCUMENT_LABELS)[number]
                                          )
                                            ? doc.documentLabel
                                            : doc.documentLabel
                                              ? 'Other'
                                              : ''
                                        }
                                        onChange={(event) => {
                                          const next = [...values.employeeDocuments];
                                          next[index] = {
                                            ...next[index],
                                            documentLabel: event.target.value,
                                          };
                                          void setFieldValue('employeeDocuments', next);
                                        }}
                                      >
                                        <option value="">Select</option>
                                        {MEMBER_DOCUMENT_LABELS.map((label) => (
                                          <option key={label} value={label}>
                                            {label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    {isCustomLabel ? (
                                      <div>
                                        <label className="form-label branch-form-label">
                                          Custom name
                                        </label>
                                        <input
                                          className="form-control"
                                          disabled={readOnly}
                                          value={
                                            doc.documentLabel === 'Other' ? '' : doc.documentLabel
                                          }
                                          onChange={(event) => {
                                            const next = [...values.employeeDocuments];
                                            next[index] = {
                                              ...next[index],
                                              documentLabel: event.target.value || 'Other',
                                            };
                                            void setFieldValue('employeeDocuments', next);
                                          }}
                                        />
                                      </div>
                                    ) : null}
                                    <div>
                                      <label className="form-label branch-form-label">File</label>
                                      {!readOnly ? (
                                        <input
                                          type="file"
                                          className="form-control"
                                          accept="image/*,.pdf"
                                          onChange={(event) => {
                                            const file = event.target.files?.[0];
                                            if (!file) return;
                                            const reader = new FileReader();
                                            reader.onload = () => {
                                              const next = [...values.employeeDocuments];
                                              next[index] = {
                                                ...next[index],
                                                fileName: file.name,
                                                dataUrl: String(reader.result ?? ''),
                                              };
                                              void setFieldValue('employeeDocuments', next);
                                            };
                                            reader.readAsDataURL(file);
                                            event.target.value = '';
                                          }}
                                        />
                                      ) : (
                                        <div className="form-control member-readonly-field">
                                          {doc.fileName || '—'}
                                        </div>
                                      )}
                                      <small className="text-muted d-block">
                                        {doc.fileName || 'No file selected'}
                                      </small>
                                    </div>
                                    <div className="member-doc-actions">
                                      <button
                                        type="button"
                                        className="btn btn-outline-secondary btn-sm"
                                        disabled={!doc.dataUrl}
                                        onClick={() =>
                                          setPreviewDocId((current) =>
                                            current === doc.id ? null : doc.id
                                          )
                                        }
                                      >
                                        <Eye size={14} className="me-1" />
                                        {previewOpen ? 'Hide' : 'Preview'}
                                      </button>
                                      {!readOnly ? (
                                        <button
                                          type="button"
                                          className="btn btn-outline-danger btn-sm"
                                          title="Remove"
                                          onClick={() => {
                                            void setFieldValue(
                                              'employeeDocuments',
                                              values.employeeDocuments.filter(
                                                (item) => item.id !== doc.id
                                              )
                                            );
                                            if (previewDocId === doc.id) setPreviewDocId(null);
                                          }}
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      ) : null}
                                    </div>
                                  </div>
                                  {previewOpen && doc.dataUrl ? (
                                    <div className="member-doc-preview">
                                      {doc.dataUrl.startsWith('data:application/pdf') ||
                                      doc.fileName.toLowerCase().endsWith('.pdf') ? (
                                        <iframe
                                          title={doc.documentLabel || doc.fileName}
                                          src={doc.dataUrl}
                                          className="member-doc-preview-frame"
                                        />
                                      ) : (
                                        <img
                                          src={doc.dataUrl}
                                          alt={doc.documentLabel || doc.fileName}
                                          className="member-doc-preview-image"
                                        />
                                      )}
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>

                  <div className="emp-form-footer">
                    <div className="emp-form-footer-col emp-form-footer-col--start">
                      <Link
                        to={LIST_PATH}
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                      >
                        Go List
                      </Link>
                    </div>

                    <div className="emp-form-footer-col emp-form-footer-col--center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                        onClick={() => navigate(LIST_PATH)}
                      >
                        <X size={13} />
                        {readOnly ? 'Close' : 'Cancel'}
                      </button>
                    </div>

                    <div className="emp-form-footer-col emp-form-footer-col--end">
                      {readOnly ? null : (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                          disabled={isSubmitting || (mode === 'create' && !otpVerified)}
                          onClick={() => void saveMember()}
                        >
                          <Save size={13} />
                          {isSubmitting ? 'Saving…' : 'Save'}
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              {otpModalOpen ? (
                <div
                  className="ui-dialog-backdrop"
                  role="presentation"
                  onClick={closeOtpModal}
                >
                  <div
                    className="ui-dialog member-otp-dialog"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="member-otp-title"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <h3 id="member-otp-title" className="ui-dialog-title">
                      Enter OTP
                    </h3>
                    <p className="ui-dialog-message">
                      OTP sent to{' '}
                      <strong>
                        {values.mobileNumber.replace(/\D/g, '').slice(0, 10) || '—'}
                      </strong>
                      . Enter the code to verify.
                    </p>
                    <div className="member-otp-dialog-field">
                      <label className="form-label branch-form-label" htmlFor="member-otp-input">
                        OTP
                      </label>
                      <input
                        id="member-otp-input"
                        className="form-control"
                        value={otpInput}
                        inputMode="numeric"
                        autoFocus
                        maxLength={8}
                        placeholder="Enter OTP"
                        onChange={(event) => {
                          setOtpInput(event.target.value.replace(/\D/g, '').slice(0, 8));
                          setOtpError(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            verifyOtp();
                          }
                        }}
                      />
                      {otpError ? (
                        <div className="text-danger small mt-1">{otpError}</div>
                      ) : null}
                    </div>
                    <div className="ui-dialog-actions">
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={closeOtpModal}
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={verifyOtp}
                      >
                        Verify OTP
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
