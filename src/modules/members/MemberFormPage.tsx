/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member form page for the members.
 */
import { Formik, Form, Field } from 'formik';
import {
  Briefcase,
  Building2,
  Calendar,
  List,
  MapPin,
  Save,
  UserRound,
  X,
} from 'lucide-react';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { notifyError, notifyInfo, notifySuccess, notifyWarning } from '../../components/ui';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import { useFormikContext } from 'formik';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  MEMBER_OCCUPATION_OPTIONS,
  buildMemberPayload,
  computeAgeFromDob,
  computeNetSalary,
  detailToMemberForm,
  emptyMemberForm,
  generateMemberCode,
  memberApi,
  type MemberDetail,
  type MemberFormValues,
} from '../../services/memberService';
import '../../styles/employee-form.css';
import '../../styles/member-entry.css';

const LIST_PATH = '/masters/member-management';
const DEFAULT_OTP = '000123';

const showMemberError = (message: string) => {
  notifyError('Member', message);
};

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
function LegacyRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="me-row">
      <span className="me-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="me-colon">:</span>
      <span className="me-control">{children}</span>
    </label>
  );
}

const ADDRESS_MAP = {
  res: {
    door: 'resDoorNo',
    street: 'resStreetName',
    address: 'currentAddressLine1',
    area: 'currentAddressLine2',
    city: 'currentCity',
    pin: 'currentPincode',
    district: 'currentDistrict',
    state: 'currentState',
    country: 'currentCountry',
    phone: 'resPhone',
    mobile: 'mobileNumber',
    extra: 'email',
  },
  off: {
    door: 'offDoorNo',
    street: 'offStreetName',
    address: 'officeAddressLine1',
    area: 'officeAddressLine2',
    city: 'officeCity',
    pin: 'officePincode',
    district: 'officeDistrict',
    state: 'officeState',
    country: 'officeCountry',
    phone: 'officePhone',
    mobile: 'officeMobile',
    extra: 'officeFax',
  },
  corr: {
    door: 'corrDoorNo',
    street: 'corrStreetName',
    address: 'correspondAddressLine1',
    area: 'correspondAddressLine2',
    city: 'correspondCity',
    pin: 'correspondPincode',
    district: 'correspondDistrict',
    state: 'correspondState',
    country: 'correspondCountry',
    phone: 'correspondPhone',
    mobile: 'correspondMobile',
    extra: '',
  },
} as const;

function LegacyAddressColumn({
  title,
  kind,
  readOnly,
  mobileAction,
  mobileLocked,
}: {
  title: string;
  kind: 'res' | 'off' | 'corr';
  readOnly: boolean;
  mobileAction?: ReactNode;
  mobileLocked?: boolean;
}) {
  const { values, setFieldValue } = useFormikContext<MemberFormValues>();
  const lastFetched = useRef('');
  const map = ADDRESS_MAP[kind];
  const pincode = String(values[map.pin] ?? '');
  const doorLabel = kind === 'res' ? 'Res.Door No.' : kind === 'off' ? 'Off.Door No.' : 'Nat.Door No.';
  const streetLabel = kind === 'res' ? 'Res.Street Name' : 'Street Name';
  const addressLabel = kind === 'res' ? 'Res.Address' : kind === 'off' ? 'Off. Address' : 'Address';
  const extraLabel = kind === 'res' ? 'Email-Id' : 'Fax';

  useEffect(() => {
    const pin = pincode.trim();
    if (readOnly || !/^\d{6}$/.test(pin) || lastFetched.current === pin) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await branchApi.lookupPincode(pin);
          if (cancelled) return;
          lastFetched.current = pin;
          await setFieldValue(map.city, result.city || result.area || '');
          await setFieldValue(map.district, result.district || '');
          await setFieldValue(map.state, result.state || '');
          await setFieldValue(map.country, result.country || 'India');
        } catch {
          if (!cancelled) lastFetched.current = '';
        }
      })();
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [map.city, map.country, map.district, map.state, pincode, readOnly, setFieldValue]);

  const textValue = (name: keyof MemberFormValues) => String(values[name] ?? '');

  return (
    <div className="me-address-col">
      <h6 className="me-address-title">{title}</h6>
      <div className="me-col">
        <LegacyRow label={doorLabel}>
          <Field name={map.door} className="form-control" disabled={readOnly} />
        </LegacyRow>
        <LegacyRow label={streetLabel}>
          <Field name={map.street} className="form-control" disabled={readOnly} />
        </LegacyRow>
        <LegacyRow label={addressLabel}>
          <Field name={map.address} className="form-control" disabled={readOnly} />
        </LegacyRow>
        <LegacyRow label="Area">
          <Field name={map.area} className="form-control" disabled={readOnly} />
        </LegacyRow>
        <div className="me-row">
          <span className="me-label">District</span>
          <span className="me-colon">:</span>
          <span className="me-plain">{textValue(map.district)}</span>
        </div>
        <div className="me-row">
          <span className="me-label">State</span>
          <span className="me-colon">:</span>
          <span className="me-plain">{textValue(map.state)}</span>
        </div>
        <div className="me-row">
          <span className="me-label">Country</span>
          <span className="me-colon">:</span>
          <span className="me-plain">{textValue(map.country)}</span>
        </div>
        <LegacyRow label="PinCode">
          <Field name={map.pin}>
            {({ field }: { field: { name: string; value: string } }) => (
              <input
                {...field}
                className="form-control"
                disabled={readOnly}
                inputMode="numeric"
                maxLength={6}
                value={field.value ?? ''}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
                  void setFieldValue(map.pin, digits);
                  if (digits.length < 6) lastFetched.current = '';
                }}
              />
            )}
          </Field>
        </LegacyRow>
        <LegacyRow label="Phone">
          <Field name={map.phone} className="form-control" disabled={readOnly} />
        </LegacyRow>
        <LegacyRow label="Mobile" required={kind === 'res'}>
          <span className="me-mobile">
            <Field name={map.mobile}>
              {({ field }: { field: { name: string; value: string } }) => (
                <input
                  {...field}
                  className="form-control"
                  disabled={readOnly || Boolean(mobileLocked)}
                      inputMode="numeric"
                  maxLength={10}
                  value={field.value ?? ''}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
                    void setFieldValue(map.mobile, digits);
                  }}
                />
              )}
            </Field>
            {mobileAction}
          </span>
        </LegacyRow>
        {kind === 'corr' ? null : (
          <LegacyRow label={extraLabel}>
            <Field
              name={map.extra}
              type={kind === 'res' ? 'email' : 'text'}
              className="form-control"
              disabled={readOnly}
            />
          </LegacyRow>
        )}
      </div>
    </div>
  );
}

/**
 * @description A address block in the form
 * @param title - The title
 * @param prefix - The prefix
 * @param readOnly - Whether the address block is read only
 * @returns The address block
 */
/*
 * This function is used to define the MemberFormPage type.
*/
export default function MemberFormPage({ mode, memberId }: MemberFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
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
  const [, setMobileStatus] = useState<'idle' | 'new' | 'exists'>('idle');
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [imagePreview, setImagePreview] = useState<{ title: string; src: string } | null>(null);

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
        if (!cancelled) {
          const message = apiErrorMessage(err, 'Unable to load member.');
          setLoadError(message);
          showMemberError(message);
        }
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
      <div className="emp-page member-entry-page">
        <div className="ui-inline-loader" role="status" aria-label="Loading">
          <span className="ui-loading-spinner-ring" aria-hidden="true" />
          <span>Loading member…</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page member-entry-page">
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-entry-page">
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

          const onSignaturePick = async (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              void setFieldValue('signatureDataUrl', String(reader.result ?? ''));
              void setFieldValue('signatureFileName', file.name);
            };
            reader.readAsDataURL(file);
          };

          const sendOtp = async () => {
            const mobile = values.mobileNumber.replace(/\D/g, '').slice(0, 10);
            await setFieldValue('mobileNumber', mobile);
            if (!/^\d{10}$/.test(mobile)) {
              showMemberError('Enter a valid 10-digit mobile number.');
              return;
            }
            setCheckingMobile(true);
            setStatus(null);
            try {
              const result = await memberApi.checkMobile(mobile, savedMemberId ?? undefined);
              if (result.exists) {
                setMobileStatus('exists');
                notifyWarning(
                  'Mobile number',
                  `This number already exists${
                    result.memberName ? ` (${result.memberName}${result.memberCode ? ` · ${result.memberCode}` : ''})` : ''
                  }. Use another number or open that member.`
                );
                setOtpSent(false);
                setOtpVerified(false);
                return;
              }
              setMobileStatus('new');
              notifyInfo('OTP sent', 'OTP sent to this mobile number.');
              setOtpSent(true);
              setOtpInput('');
              setOtpError(null);
              setOtpVerified(false);
              setOtpModalOpen(true);
            } catch (err: unknown) {
              showMemberError(apiErrorMessage(err, 'Unable to verify mobile number.'));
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
            notifySuccess('Mobile verified', 'You can continue filling the form.');
          };

          const copyCurrentToPermanent = async (checked: boolean) => {
            await setFieldValue('sameAsCurrentAddress', checked);
            await setFieldValue('copyResToCorrespond', checked);
            if (!checked) return;
            await setValues({
              ...values,
              sameAsCurrentAddress: true,
              copyResToCorrespond: true,
              corrDoorNo: values.resDoorNo,
              corrStreetName: values.resStreetName,
              correspondAddressLine1: values.currentAddressLine1,
              correspondAddressLine2: values.currentAddressLine2,
              correspondCity: values.currentCity,
              correspondPincode: values.currentPincode,
              correspondDistrict: values.currentDistrict,
              correspondState: values.currentState,
              correspondCountry: values.currentCountry || 'India',
              correspondPhone: values.resPhone,
              correspondMobile: values.mobileNumber,
            });
          };

          const copyResToOffice = async (checked: boolean) => {
            await setFieldValue('copyResToOffice', checked);
            if (!checked) return;
            await setValues({
              ...values,
              copyResToOffice: true,
              offDoorNo: values.resDoorNo,
              offStreetName: values.resStreetName,
              officeAddressLine1: values.currentAddressLine1,
              officeAddressLine2: values.currentAddressLine2,
              officeCity: values.currentCity,
              officePincode: values.currentPincode,
              officeDistrict: values.currentDistrict,
              officeState: values.currentState,
              officeCountry: values.currentCountry || 'India',
              officePhone: values.resPhone,
              officeMobile: values.mobileNumber,
            });
          };

          const copyOffToCorrespond = async (checked: boolean) => {
            await setFieldValue('copyOffToCorrespond', checked);
            if (!checked) return;
            await setValues({
              ...values,
              copyOffToCorrespond: true,
              sameAsCurrentAddress: false,
              corrDoorNo: values.offDoorNo,
              corrStreetName: values.offStreetName,
              correspondAddressLine1: values.officeAddressLine1,
              correspondAddressLine2: values.officeAddressLine2,
              correspondCity: values.officeCity,
              correspondPincode: values.officePincode,
              correspondDistrict: values.officeDistrict,
              correspondState: values.officeState,
              correspondCountry: values.officeCountry || 'India',
              correspondPhone: values.officePhone,
              correspondMobile: values.officeMobile,
            });
          };

          const saveMember = async () => {
            if (!otpVerified && mode === 'create') {
              showMemberError('Verify mobile number with OTP before saving.');
              return;
            }
            if (!values.branchId) {
              setFieldError('branchId', 'Branch is required.');
              showMemberError('Branch is required.');
              return;
            }
            if (!values.namePrefix.trim()) {
              setFieldError('namePrefix', 'Prefix is required.');
              showMemberError('Select a prefix.');
              return;
            }
            if (!values.relationType) {
              showMemberError('Select S/o, D/o or W/o.');
              return;
            }
            if (mode === 'create') {
              if (!values.password.trim()) {
                showMemberError('Password is required.');
                return;
              }
              if (values.password !== values.confirmPassword) {
                showMemberError('Password and confirm password must match.');
                return;
              }
            }
            if (
              mode === 'edit' &&
              (values.newPassword.trim() || values.confirmPassword.trim()) &&
              values.newPassword !== values.confirmPassword
            ) {
              showMemberError('Password and confirm password must match.');
              return;
            }
            const fullNameError = validatePersonName('Full name', values.memberName);
            if (fullNameError) {
              setFieldError('memberName', fullNameError);
              showMemberError(fullNameError);
              return;
            }
            const fatherNameError = validatePersonName('Father name', values.fatherHusbandName);
            if (fatherNameError) {
              setFieldError('fatherHusbandName', fatherNameError);
              showMemberError(fatherNameError);
              return;
            }
            if (!/^\d{10}$/.test(values.mobileNumber.replace(/\D/g, ''))) {
              showMemberError('Mobile number must be 10 digits.');
              return;
            }
            if (
              values.alternateMobile.trim() &&
              !/^\d{10}$/.test(values.alternateMobile.replace(/\D/g, ''))
            ) {
              showMemberError('Alternative number must be exactly 10 digits.');
              return;
            }
            if (values.email.trim() && !isValidEmail(values.email)) {
              showMemberError('Enter a valid email address.');
              return;
            }
            for (const [index, contact] of values.emergencyContacts.entries()) {
              if (!contact.personName.trim() && !contact.mobile.trim()) continue;
              const nameError = validatePersonName(
                `Emergency contact ${index + 1} name`,
                contact.personName
              );
              if (nameError) {
                showMemberError(nameError);
                return;
              }
              if (contact.mobile.trim() && !/^\d{10}$/.test(contact.mobile.replace(/\D/g, ''))) {
                showMemberError(`Emergency contact ${index + 1} number must be exactly 10 digits.`);
                return;
              }
              if (contact.personName.trim() && !contact.relationship.trim()) {
                showMemberError(`Select relationship for emergency contact ${index + 1}.`);
                return;
              }
            }
            if (
              values.aadhaarNumber.trim() &&
              !/^\d{12}$/.test(values.aadhaarNumber.replace(/\D/g, ''))
            ) {
              showMemberError('Aadhaar number must be exactly 12 digits.');
              return;
            }
            if (values.panNumber.trim() && !isValidPan(values.panNumber)) {
              showMemberError('Enter a valid PAN (e.g. ABCDE1234F).');
              return;
            }
            const pwd = values.newPassword.trim() || values.password.trim();

            setSubmitting(true);
            setStatus(null);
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
              notifySuccess('Member saved', 'Member saved successfully.');
              navigate(LIST_PATH, { replace: true });
            } catch (err: unknown) {
              showMemberError(apiErrorMessage(err, 'Unable to save member.'));
            } finally {
              setSubmitting(false);
            }
          };

          return (
            <Form>
              <div className="emp-form-shell emp-form-shell--single member-form--dense">
                <section className="emp-form-main">
                  <div className="entry-titlebar">
                    <h2 className="member-entry-title">
                      <span className="member-entry-title-line" aria-hidden="true" />
                      <UserRound size={18} aria-hidden="true" />
                      <span>
                        {mode === 'create' ? 'NEW MEMBER ENTRY' : mode === 'view' ? 'VIEW MEMBER' : 'EDIT MEMBER'}
                      </span>
                      <span className="member-entry-title-line member-entry-title-line--right" aria-hidden="true" />
                    </h2>
                    <EntryUniqueCode
                      label="Member Code"
                      value={values.memberCode || nextMemberCode}
                    />
                  </div>

                  <div className="me-section">
                    <h6 className="me-section-title">
                      <UserRound size={15} aria-hidden="true" />
                      Person / Contact Information
                    </h6>
                    <div className="me-person">
                      <div className="me-col">
                        <LegacyRow label="Branch Name" required>
                          <Field as="select" name="branchId" disabled={readOnly}>
                            <option value="">Select</option>
                            {branches.map((branch) => (
                              <option key={branch.branchID} value={String(branch.branchID)}>
                                {branch.branchName}
                              </option>
                            ))}
                          </Field>
                        </LegacyRow>
                        <LegacyRow label={isEdit ? 'Password' : 'Password'} required={mode === 'create'}>
                          <Field
                            name={isEdit ? 'newPassword' : 'password'}
                            type="password"
                            disabled={readOnly}
                            autoComplete="new-password"
                          />
                        </LegacyRow>
                        <LegacyRow label="First Name" required>
                          <span className="me-split">
                            <Field as="select" name="namePrefix" disabled={readOnly}>
                              <option value=""> </option>
                              <option value="Mr.">Mr.</option>
                              <option value="Mrs.">Mrs.</option>
                              <option value="Ms.">Ms.</option>
                              <option value="Dr.">Dr.</option>
                            </Field>
                            <Field name="memberName" disabled={readOnly} maxLength={100} />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="S/o,D/o" required>
                          <span className="me-split">
                            <Field as="select" name="relationType" disabled={readOnly}>
                              <option value=""> </option>
                              <option value="S/o">S/O</option>
                              <option value="D/o">D/O</option>
                              <option value="W/o">W/O</option>
                            </Field>
                            <Field name="fatherHusbandName" disabled={readOnly} maxLength={100} />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="Occupation">
                          <Field as="select" name="occupation" disabled={readOnly}>
                            <option value="">Select</option>
                            {MEMBER_OCCUPATION_OPTIONS.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
                        </LegacyRow>
                        {values.occupation === 'Other' ? (
                          <LegacyRow label="Occupation">
                            <Field name="occupationOther" disabled={readOnly} />
                          </LegacyRow>
                        ) : null}
                        <LegacyRow label="DOB">
                          <span className="me-date">
                            <Field name="dateOfBirth" type="date" disabled={readOnly} onChange={onDobChange} />
                            <Calendar size={14} aria-hidden="true" />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="Photo">
                          <span className="me-file">
                            <input type="text" readOnly value={values.photoFileName} />
                            <button
                              type="button"
                              className="me-browse"
                              disabled={readOnly}
                              onClick={() => document.getElementById('member-photo-file')?.click()}
                            >
                              Upload
                            </button>
                            <button
                              type="button"
                              className="me-browse"
                              onClick={() => {
                                const src = values.photoDataUrl.trim();
                                if (!src) {
                                  notifyWarning('Photo', 'No photo is available to view.');
                                  return;
                                }
                                setImagePreview({ title: 'Photo', src });
                              }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              className="me-browse"
                              disabled={readOnly || !values.photoDataUrl.trim()}
                              onClick={() => {
                                void setFieldValue('photoDataUrl', '');
                                void setFieldValue('photoFileName', '');
                              }}
                            >
                              Remove
                            </button>
                            <input
                              id="member-photo-file"
                              type="file"
                              accept="image/*"
                              disabled={readOnly}
                              onChange={(event) => void onPhotoPick(event)}
                            />
                          </span>
                        </LegacyRow>
                      </div>

                      <div className="me-col">
                        <LegacyRow label="Member Code" required>
                          <input
                            value={loadingCode ? 'Generating…' : values.memberCode || nextMemberCode || ''}
                            disabled
                            readOnly
                          />
                          <Field type="hidden" name="memberCode" />
                        </LegacyRow>
                        <LegacyRow label="Confirm Password" required={mode === 'create'}>
                          <Field name="confirmPassword" type="password" disabled={readOnly} autoComplete="new-password" />
                        </LegacyRow>
                        <LegacyRow label="Gender">
                          <span className="me-radios">
                            <label>
                              <input
                                type="radio"
                                name="gender"
                                checked={values.gender === 'Male'}
                                disabled={readOnly}
                                onChange={() => void setFieldValue('gender', 'Male')}
                              />
                              Male
                            </label>
                            <label>
                              <input
                                type="radio"
                                name="gender"
                                checked={values.gender === 'Female'}
                                disabled={readOnly}
                                onChange={() => void setFieldValue('gender', 'Female')}
                              />
                              Female
                            </label>
                          </span>
                        </LegacyRow>
                        <LegacyRow label="Entry Date">
                          <span className="me-date">
                            <Field name="registrationDate" type="date" disabled={readOnly} />
                            <Calendar size={14} aria-hidden="true" />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="Age">
                          <Field name="age" disabled readOnly />
                        </LegacyRow>
                        <LegacyRow label="Signature">
                          <span className="me-file">
                            <input type="text" readOnly value={values.signatureFileName} />
                            <button
                              type="button"
                              className="me-browse"
                              disabled={readOnly}
                              onClick={() => document.getElementById('member-signature-file')?.click()}
                            >
                              Upload
                            </button>
                            <button
                              type="button"
                              className="me-browse"
                              onClick={() => {
                                const src = values.signatureDataUrl.trim();
                                if (!src) {
                                  notifyWarning('Signature', 'No signature is available to view.');
                                  return;
                                }
                                setImagePreview({ title: 'Signature', src });
                              }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              className="me-browse"
                              disabled={readOnly || !values.signatureDataUrl.trim()}
                              onClick={() => {
                                void setFieldValue('signatureDataUrl', '');
                                void setFieldValue('signatureFileName', '');
                              }}
                            >
                              Remove
                            </button>
                            <input
                              id="member-signature-file"
                              type="file"
                              accept="image/*"
                              disabled={readOnly}
                              onChange={(event) => void onSignaturePick(event)}
                            />
                          </span>
                        </LegacyRow>
                      </div>
                    </div>
                  </div>

                  <div className="me-section">
                    <h6 className="me-section-title">
                      <MapPin size={15} aria-hidden="true" />
                      Address Details
                    </h6>
                    <div className="me-address-grid">
                      <LegacyAddressColumn
                        title="RESIDENCIAL ADDRESS"
                        kind="res"
                        readOnly={readOnly}
                        mobileLocked={mode === 'create' && otpVerified}
                        mobileAction={
                          mode === 'create' ? (
                            <button
                              type="button"
                              className="me-otp"
                              disabled={checkingMobile || readOnly || otpVerified}
                              onClick={() => void sendOtp()}
                            >
                              {checkingMobile ? 'Checking…' : otpVerified ? 'Verified' : 'Get OTP'}
                            </button>
                          ) : null
                        }
                      />
                      <LegacyAddressColumn
                        title="OFFICE ADDRESS"
                        kind="off"
                        readOnly={readOnly || values.copyResToOffice}
                      />
                      <LegacyAddressColumn
                        title="CORRESPONDING ADDRESS"
                        kind="corr"
                        readOnly={readOnly || values.copyResToCorrespond || values.copyOffToCorrespond}
                      />
                    </div>
                    <div className="me-copy">
                      <label className="me-check">
                        <input
                          type="checkbox"
                          checked={values.copyResToOffice}
                          disabled={readOnly}
                          onChange={(event) => void copyResToOffice(event.target.checked)}
                        />
                        <span className="me-switch" aria-hidden="true" />
                        <span className="me-check-text">Fill Res Addr as Office Address</span>
                      </label>
                      <label className="me-check">
                        <input
                          type="checkbox"
                          checked={values.copyResToCorrespond}
                          disabled={readOnly}
                          onChange={(event) => void copyCurrentToPermanent(event.target.checked)}
                        />
                        <span className="me-switch" aria-hidden="true" />
                        <span className="me-check-text">Fill Res Addr as Corresponding Address</span>
                      </label>
                      <label className="me-check">
                        <input
                          type="checkbox"
                          checked={values.copyOffToCorrespond}
                          disabled={readOnly}
                          onChange={(event) => void copyOffToCorrespond(event.target.checked)}
                        />
                        <span className="me-switch" aria-hidden="true" />
                        <span className="me-check-text">Fill Off Addr as Corresponding Address</span>
                      </label>
                    </div>
                  </div>

                  <div className="me-section">
                    <h6 className="me-section-title">
                      <Briefcase size={15} aria-hidden="true" />
                      Employee Details
                    </h6>
                    <div className="me-employee">
                      <div className="me-col">
                        <LegacyRow label="Organization">
                          <Field name="organization" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="Department">
                          <Field name="department" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="Date of Joining">
                          <span className="me-date">
                            <Field name="dateOfJoining" type="date" disabled={readOnly} />
                            <Calendar size={14} aria-hidden="true" />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="Basic Salary">
                          <Field name="basicSalary" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="Others">
                          <Field name="othersAllowance" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="I.T. PAN">
                          <Field name="itPan" disabled={readOnly} />
                        </LegacyRow>
                      </div>
                      <div className="me-col">
                        <LegacyRow label="Designation">
                          <Field name="designation" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="P.F.Number">
                          <Field name="pfNumber" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="Retirement">
                          <span className="me-date">
                            <Field name="retirementDate" type="date" disabled={readOnly} />
                            <Calendar size={14} aria-hidden="true" />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="H.R.A">
                          <span className="me-salary-pair">
                            <Field name="hra" disabled={readOnly} />
                            <span>D.A.</span>
                            <Field name="da" disabled={readOnly} />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="Deductions">
                          <span className="me-net">
                            <Field name="deductions" disabled={readOnly} />
                            <span>Net Salary</span>
                            <input value={computeNetSalary(values) || values.netSalary || '0.00'} disabled readOnly />
                          </span>
                        </LegacyRow>
                        <LegacyRow label="TAN">
                          <Field name="tanNumber" disabled={readOnly} />
                        </LegacyRow>
                      </div>
                    </div>
                  </div>

                  <div className="me-section">
                    <h6 className="me-section-title">
                      <Building2 size={15} aria-hidden="true" />
                      Business
                    </h6>
                    <div className="me-business">
                      <div className="me-col">
                        <LegacyRow label="Firm Name">
                          <Field name="firmName" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="Capital">
                          <span className="me-salary-pair">
                            <Field name="businessCapital" disabled={readOnly} />
                            <span>Income</span>
                            <Field name="businessIncome" disabled={readOnly} />
                          </span>
                        </LegacyRow>
                      </div>
                      <div className="me-col">
                        <LegacyRow label="Nature">
                          <Field name="businessNature" disabled={readOnly} />
                        </LegacyRow>
                        <LegacyRow label="I.T. PAN">
                          <Field name="businessItPan" disabled={readOnly} />
                        </LegacyRow>
                      </div>
                    </div>
                  </div>

                  <div className="member-entry-actions">
                    {readOnly || !canSave ? null : (
                      <button
                        type="button"
                        className="btn member-entry-save"
                        disabled={isSubmitting || (mode === 'create' && !otpVerified)}
                        onClick={() => void saveMember()}
                      >
                        <Save size={14} aria-hidden="true" />
                        {isSubmitting ? 'Saving' : 'Save'}
                      </button>
                    )}
                    <button type="button" className="btn member-entry-cancel" onClick={() => navigate(LIST_PATH)}>
                      <X size={14} aria-hidden="true" />
                      {readOnly ? 'Close' : 'Cancel'}
                    </button>
                    <Link to={LIST_PATH} className="btn member-entry-list">
                      <List size={14} aria-hidden="true" />
                      Go To List
                    </Link>
                  </div>
                </section>
              </div>

              {otpModalOpen ? createPortal(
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
                </div>,
                document.body,
              ) : null}

              {imagePreview ? createPortal(
                <div
                  className="ui-dialog-backdrop"
                  role="presentation"
                  onClick={() => setImagePreview(null)}
                >
                  <div
                    className="ui-dialog member-image-dialog"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="member-image-title"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <h3 id="member-image-title" className="ui-dialog-title">
                      {imagePreview.title}
                    </h3>
                    <img className="member-image-preview" src={imagePreview.src} alt={imagePreview.title} />
                    <div className="ui-dialog-actions">
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={() => setImagePreview(null)}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>,
                document.body,
              ) : null}
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
