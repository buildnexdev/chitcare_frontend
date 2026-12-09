import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import {
  Briefcase,
  Building2,
  Calendar,
  Eye,
  EyeOff,
  FileText,
  Hash,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Shield,
  Sparkles,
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
  type ComponentType,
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

const isValidEmail = (value: string) =>
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value.trim());

const isValidPan = (value: string) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value.trim().toUpperCase());

type FormMode = 'create' | 'edit' | 'view';
type TabId =
  | 'verify'
  | 'personal'
  | 'contact'
  | 'security'
  | 'address'
  | 'kyc'
  | 'employee'
  | 'documents';

type MemberFormPageProps = {
  mode: FormMode;
  memberId?: number;
};

const SECTIONS: {
  id: TabId;
  label: string;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  createOnly?: boolean;
}[] = [
  {
    id: 'verify',
    label: 'Mobile verification',
    description: 'Phone + OTP check',
    icon: Shield,
    createOnly: true,
  },
  {
    id: 'personal',
    label: 'Personal details',
    description: 'Profile, name, DOB, marital',
    icon: UserRound,
  },
  {
    id: 'contact',
    label: 'Contact details',
    description: 'Alt number, email, emergency',
    icon: Hash,
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Password settings',
    icon: Shield,
  },
  {
    id: 'address',
    label: 'Address details',
    description: 'Current & permanent',
    icon: MapPin,
  },
  {
    id: 'kyc',
    label: 'KYC details',
    description: 'Aadhaar, PAN, DL, Voter ID',
    icon: Building2,
  },
  {
    id: 'employee',
    label: 'Employee details',
    description: 'Work profile',
    icon: Briefcase,
  },
  {
    id: 'documents',
    label: 'Member documents',
    description: 'Upload & preview files',
    icon: FileText,
  },
];

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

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
        <div className="row g-2">
          <div className="col-md-6">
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
            ) : (
              <small className="text-muted">Enter pincode to auto-fill location fields.</small>
            )}
          </div>
          <div className="col-md-6">
            <IconField icon={Building2} label="City">
              <Field name={map.city} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-md-6">
            <IconField icon={MapPin} label="District">
              <Field name={map.district} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-md-6">
            <IconField icon={MapPin} label="State">
              <Field name={map.state} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-md-6">
            <IconField icon={MapPin} label="Country">
              <Field name={map.country} className="form-control" disabled />
            </IconField>
          </div>
          <div className="col-md-6">
            <IconField icon={Hash} label="Door No">
              <Field name={map.door} className="form-control" disabled={readOnly} />
            </IconField>
          </div>
          <div className="col-md-6">
            <IconField icon={MapPin} label="Street Name">
              <Field name={map.street} className="form-control" disabled={readOnly} />
            </IconField>
          </div>
          <div className="col-md-6">
            <IconField icon={MapPin} label="Area">
              <Field name={map.area} className="form-control" disabled={readOnly} />
            </IconField>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function MemberFormPage({ mode, memberId }: MemberFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const visibleSections = useMemo(
    () => SECTIONS.filter((section) => (isEdit ? !section.createOnly : true)),
    [isEdit]
  );

  const [activeTab, setActiveTab] = useState<TabId>(isEdit ? 'personal' : 'verify');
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
  const [mobileStatus, setMobileStatus] = useState<'idle' | 'new' | 'exists'>('idle');
  const [mobileCheckMessage, setMobileCheckMessage] = useState<string | null>(null);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  const activeSectionIndex = Math.max(
    0,
    visibleSections.findIndex((section) => section.id === activeTab)
  );
  const ActiveSectionIcon = visibleSections[activeSectionIndex]?.icon ?? UserRound;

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

          const sectionComplete = (id: TabId) => {
            switch (id) {
              case 'verify':
                return otpVerified && Boolean(values.mobileNumber.trim());
              case 'personal':
                return Boolean(
                  values.namePrefix.trim() &&
                    values.memberName.trim() &&
                    values.fatherHusbandName.trim() &&
                    values.gender &&
                    values.dateOfBirth
                );
              case 'contact':
                return Boolean(values.email.trim() || values.alternateMobile.trim());
              case 'security':
                return isEdit
                  ? Boolean(values.newPassword.trim() && values.confirmPassword.trim()) ||
                      values.passwordSet
                  : Boolean(values.password.trim() && values.confirmPassword.trim());
              case 'address':
                return Boolean(values.resDoorNo.trim() || values.currentCity.trim());
              case 'kyc':
                return Boolean(
                  values.aadhaarNumber.trim() ||
                    values.panNumber.trim() ||
                    values.drivingLicenseNumber.trim() ||
                    values.voterIdNumber.trim()
                );
              case 'employee':
                return Boolean(values.employeeType || values.organization.trim());
              case 'documents':
                return values.employeeDocuments.some(
                  (doc) => Boolean(doc.documentLabel.trim() && (doc.fileName || doc.dataUrl))
                );
              default:
                return false;
            }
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
              setMobileCheckMessage('New number — OTP sent. Use default OTP 000123.');
              setOtpSent(true);
              setOtpInput('');
              setOtpVerified(false);
            } catch (err: unknown) {
              setStatus(apiErrorMessage(err, 'Unable to verify mobile number.'));
            } finally {
              setCheckingMobile(false);
            }
          };

          const verifyOtp = () => {
            if (!otpSent) {
              setStatus('Send OTP first.');
              return;
            }
            if (otpInput.trim() !== DEFAULT_OTP) {
              setStatus('Invalid OTP. Default OTP is 000123.');
              setOtpVerified(false);
              return;
            }
            setStatus(null);
            setOtpVerified(true);
            setSuccessMessage('Mobile verified. Continue with personal details.');
            setActiveTab('personal');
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

          const goToNextSection = () => {
            const currentIndex = visibleSections.findIndex((section) => section.id === activeTab);
            if (currentIndex < 0 || currentIndex >= visibleSections.length - 1) return;
            setActiveTab(visibleSections[currentIndex + 1].id);
          };

          const saveMember = async (options?: { advance?: boolean }) => {
            const advance = Boolean(options?.advance);

            if (activeTab === 'verify' && mode === 'create') {
              if (!otpVerified) {
                setStatus('Verify mobile number with OTP before continuing.');
                return;
              }
              if (advance) {
                setStatus(null);
                goToNextSection();
              }
              return;
            }

            if (!otpVerified && mode === 'create') {
              setStatus('Verify mobile number with OTP before saving.');
              setActiveTab('verify');
              return;
            }
            if (!values.branchId) {
              setFieldError('branchId', 'Branch is required.');
              setStatus('Branch is required.');
              setActiveTab('personal');
              return;
            }
            if (!values.namePrefix.trim()) {
              setFieldError('namePrefix', 'Prefix is required.');
              setStatus('Select a prefix.');
              setActiveTab('personal');
              return;
            }
            const fullNameError = validatePersonName('Full name', values.memberName);
            if (fullNameError) {
              setFieldError('memberName', fullNameError);
              setStatus(fullNameError);
              setActiveTab('personal');
              return;
            }
            const fatherNameError = validatePersonName('Father name', values.fatherHusbandName);
            if (fatherNameError) {
              setFieldError('fatherHusbandName', fatherNameError);
              setStatus(fatherNameError);
              setActiveTab('personal');
              return;
            }
            if (!/^\d{10}$/.test(values.mobileNumber.replace(/\D/g, ''))) {
              setStatus('Mobile number must be 10 digits.');
              setActiveTab('verify');
              return;
            }
            if (
              values.alternateMobile.trim() &&
              !/^\d{10}$/.test(values.alternateMobile.replace(/\D/g, ''))
            ) {
              setStatus('Alternative number must be exactly 10 digits.');
              setActiveTab('contact');
              return;
            }
            if (values.email.trim() && !isValidEmail(values.email)) {
              setStatus('Enter a valid email address.');
              setActiveTab('contact');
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
                setActiveTab('contact');
                return;
              }
              if (contact.mobile.trim() && !/^\d{10}$/.test(contact.mobile.replace(/\D/g, ''))) {
                setStatus(`Emergency contact ${index + 1} number must be exactly 10 digits.`);
                setActiveTab('contact');
                return;
              }
              if (contact.personName.trim() && !contact.relationship.trim()) {
                setStatus(`Select relationship for emergency contact ${index + 1}.`);
                setActiveTab('contact');
                return;
              }
            }
            if (
              values.aadhaarNumber.trim() &&
              !/^\d{12}$/.test(values.aadhaarNumber.replace(/\D/g, ''))
            ) {
              setStatus('Aadhaar number must be exactly 12 digits.');
              setActiveTab('kyc');
              return;
            }
            if (values.panNumber.trim() && !isValidPan(values.panNumber)) {
              setStatus('Enter a valid PAN (e.g. ABCDE1234F).');
              setActiveTab('kyc');
              return;
            }
            const pwd = values.newPassword.trim() || values.password.trim();
            const confirm = values.confirmPassword.trim();
            if (pwd || confirm) {
              if (pwd !== confirm) {
                setStatus('Password and confirm password must match.');
                setActiveTab('security');
                return;
              }
            }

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
                confirmPassword: confirm,
                itPan: values.panNumber || values.itPan,
              });
              const id = savedMemberId;
              const isLastStep =
                activeTab === visibleSections[visibleSections.length - 1]?.id;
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
              if (advance && !isLastStep) {
                setSuccessMessage('Saved. Continue with the next section.');
                goToNextSection();
                return;
              }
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
              <div className="emp-form-shell emp-form-shell--single">
                <section className="emp-form-main">
                  <div className="emp-form-header">
                    <ActiveSectionIcon size={18} className="text-primary" />
                    <div className="emp-form-header-copy">
                      <h2>{visibleSections[activeSectionIndex]?.label ?? 'Section'}</h2>
                      <p>
                        Step {activeSectionIndex + 1} of {visibleSections.length}
                        {visibleSections[activeSectionIndex]?.description
                          ? ` · ${visibleSections[activeSectionIndex].description}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div
                    className="emp-stepper emp-stepper--clickable"
                    role="tablist"
                    aria-label="Member form sections"
                  >
                    {visibleSections.map((section, index) => {
                      const complete = sectionComplete(section.id);
                      const locked =
                        section.id !== 'verify' && mode === 'create' && !otpVerified;
                      return (
                        <button
                          key={section.id}
                          type="button"
                          role="tab"
                          aria-selected={activeSectionIndex === index}
                          className={`emp-step emp-step-btn${
                            activeSectionIndex === index ? ' active' : ''
                          }${activeSectionIndex > index || complete ? ' done' : ''}`}
                          disabled={locked}
                          onClick={() => setActiveTab(section.id)}
                          title={section.label}
                        >
                          <span className="emp-step-circle">{index + 1}</span>
                          <span className="emp-step-label">{section.label}</span>
                          {index < visibleSections.length - 1 ? (
                            <span className="emp-step-line" aria-hidden="true" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  {successMessage ? (
                    <div className="alert alert-success py-2">{successMessage}</div>
                  ) : null}
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="emp-form-body">
                    {activeTab === 'verify' && mode === 'create' ? (
                      <div className="member-panel">
                        <h6 className="member-panel-title">Mobile verification</h6>
                        <div className="row g-3">
                          <div className="col-md-5">
                            <IconField icon={Phone} label="Phone number" required>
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
                                    onChange={(event) => {
                                      const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
                                      void setFieldValue('mobileNumber', digits);
                                      setOtpSent(false);
                                      setOtpVerified(false);
                                      setMobileStatus('idle');
                                      setMobileCheckMessage(null);
                                    }}
                                  />
                                )}
                              </Field>
                            </IconField>
                          </div>
                          <div className="col-md-7 d-flex align-items-end gap-2 flex-wrap">
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              disabled={checkingMobile || readOnly}
                              onClick={() => void sendOtp()}
                            >
                              {checkingMobile ? 'Checking…' : 'Get OTP'}
                            </button>
                            <div className="flex-grow-1" style={{ minWidth: 160 }}>
                              <label className="form-label branch-form-label">Enter OTP</label>
                              <input
                                className="form-control"
                                value={otpInput}
                                disabled={!otpSent || readOnly}
                                placeholder="Default: 000123"
                                onChange={(event) => setOtpInput(event.target.value)}
                              />
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={!otpSent || readOnly}
                              onClick={verifyOtp}
                            >
                              Verify OTP
                            </button>
                          </div>
                          {mobileCheckMessage ? (
                            <div className="col-12">
                              <div
                                className={`alert py-2 mb-0 ${
                                  mobileStatus === 'exists' ? 'alert-warning' : 'alert-info'
                                }`}
                              >
                                {mobileCheckMessage}
                              </div>
                            </div>
                          ) : null}
                          {otpVerified ? (
                            <div className="col-12">
                              <div className="alert alert-success py-2 mb-0">
                                OTP verified. Continue to personal details.
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {activeTab === 'personal' ? (
                      <div className="row g-3">
                        <div className="col-12">
                          <div className="member-code-banner">
                            <div className="member-code-banner-main">
                              <span className="member-code-banner-icon" aria-hidden="true">
                                <Hash size={18} />
                              </span>
                              <div>
                                <div className="member-code-banner-label">User Code</div>
                                <div className="member-code-banner-value">
                                  {loadingCode
                                    ? 'Generating…'
                                    : values.memberCode || nextMemberCode || 'Assigns on save'}
                                </div>
                                <div className="member-code-banner-hint">
                                  Auto-generated · unique · not editable
                                </div>
                              </div>
                            </div>
                            <span className="member-code-banner-badge">
                              <Sparkles size={13} />
                              Auto
                            </span>
                            <Field type="hidden" name="memberCode" />
                          </div>
                        </div>

                        <div className="col-12">
                          <div className="member-panel">
                            <h6 className="member-panel-title">Profile picture</h6>
                            <div className="member-photo-preview-row">
                              <div className="member-photo-preview">
                                {values.photoDataUrl ? (
                                  <img src={values.photoDataUrl} alt="Profile preview" />
                                ) : (
                                  <UserRound size={36} />
                                )}
                              </div>
                              <div className="flex-grow-1">
                                <label className="form-label branch-form-label">Upload photo</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="form-control"
                                  disabled={readOnly}
                                  onChange={(event) => void onPhotoPick(event)}
                                />
                                <div className="form-text">
                                  {values.photoFileName || 'Clear preview appears after you choose a file'}
                                </div>
                                {values.photoDataUrl && !readOnly ? (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary mt-2"
                                    onClick={() => {
                                      void setFieldValue('photoDataUrl', '');
                                      void setFieldValue('photoFileName', '');
                                    }}
                                  >
                                    Clear photo
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="col-12">
                          <div className="member-panel">
                            <h6 className="member-panel-title">Personal info</h6>
                            <div className="row g-3">
                              <div className="col-md-4">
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
                              <div className="col-md-2">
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
                              <div className="col-md-6">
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
                              <div className="col-md-6">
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
                              <div className="col-md-6">
                                <label className="form-label branch-form-label d-block">Gender</label>
                                <div className="member-chip-group">
                                  {['Male', 'Female', 'Transgender'].map((option) => (
                                    <label key={option} className="member-chip">
                                      <Field
                                        type="radio"
                                        name="gender"
                                        value={option}
                                        className="form-check-input"
                                        disabled={readOnly}
                                      />
                                      <span>{option}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                              <div className="col-md-4">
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
                              <div className="col-md-2">
                                <IconField icon={Hash} label="Age">
                                  <Field
                                    name="age"
                                    className="form-control member-readonly-field"
                                    readOnly
                                    disabled
                                  />
                                </IconField>
                              </div>
                              <div className="col-md-4">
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
                                <div className="col-md-4">
                                  <IconField icon={Briefcase} label="Occupation (other)">
                                    <Field
                                      name="occupationOther"
                                      className="form-control"
                                      disabled={readOnly}
                                    />
                                  </IconField>
                                </div>
                              ) : null}
                              <div className="col-md-4">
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
                                  <div className="col-md-4">
                                    <IconField icon={Calendar} label="Married date">
                                      <Field
                                        name="marriedDate"
                                        type="date"
                                        className="form-control"
                                        disabled={readOnly}
                                      />
                                    </IconField>
                                  </div>
                                  <div className="col-md-4">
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
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeTab === 'contact' ? (
                      <div className="row g-3">
                        <div className="col-12">
                          <div className="member-panel">
                            <h6 className="member-panel-title">Contact</h6>
                            <div className="row g-3">
                              <div className="col-md-4">
                                <IconField icon={Phone} label="Mobile">
                                  <Field
                                    name="mobileNumber"
                                    className="form-control member-readonly-field"
                                    readOnly
                                    disabled
                                  />
                                </IconField>
                              </div>
                              <div className="col-md-4">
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
                              <div className="col-md-4">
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
                                <div className="row g-3">
                                  {values.emergencyContacts.map((item, index) => (
                                    <div className="col-12" key={item.id}>
                                      <div className="member-array-row">
                                        <div className="row g-2">
                                          <div className="col-md-4">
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

                    {activeTab === 'security' ? (
                      <div className="member-panel">
                        <h6 className="member-panel-title">Security</h6>
                        <div className="row g-3">
                          {isEdit ? (
                            <div className="col-md-4">
                              <label className="form-label branch-form-label">Current password</label>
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
                                  {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                              </div>
                            </div>
                          ) : null}
                          <div className="col-md-4">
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
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">Confirm password</label>
                            <div className="member-password-field">
                              <Field
                                name="confirmPassword"
                                type={showConfirmPassword ? 'text' : 'password'}
                                className="form-control"
                                disabled={readOnly}
                                autoComplete="new-password"
                              />
                              <button
                                type="button"
                                className="member-password-toggle"
                                disabled={readOnly}
                                onClick={() => setShowConfirmPassword((open) => !open)}
                                aria-label={
                                  showConfirmPassword ? 'Hide password' : 'Show password'
                                }
                              >
                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeTab === 'address' ? (
                      <div className="row g-3">
                        <div className="col-lg-6">
                          <AddressBlock title="Current address" prefix="current" readOnly={readOnly} />
                        </div>
                        <div className="col-lg-6">
                          <AddressBlock
                            title="Permanent address"
                            prefix="permanent"
                            readOnly={readOnly || values.sameAsCurrentAddress}
                          />
                        </div>
                        <div className="col-12">
                          <label className="member-chip">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={values.sameAsCurrentAddress}
                              disabled={readOnly}
                              onChange={(event) => {
                                void copyCurrentToPermanent(event.target.checked);
                              }}
                            />
                            <span>Same as current address</span>
                          </label>
                        </div>
                      </div>
                    ) : null}

                    {activeTab === 'kyc' ? (
                      <div className="member-panel">
                        <h6 className="member-panel-title">KYC details</h6>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Aadhaar number</label>
                            <Field name="aadhaarNumber">
                              {({ field }: { field: { name: string; value: string } }) => (
                                <input
                                  {...field}
                                  className="form-control"
                                  disabled={readOnly}
                                  inputMode="numeric"
                                  maxLength={12}
                                  placeholder="12-digit Aadhaar"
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
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">PAN card no</label>
                            <Field name="panNumber">
                              {({ field }: { field: { name: string; value: string } }) => (
                                <input
                                  {...field}
                                  className="form-control text-uppercase"
                                  disabled={readOnly}
                                  maxLength={10}
                                  placeholder="ABCDE1234F"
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
                            <small className="text-muted">Format: 5 letters + 4 digits + 1 letter</small>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Driving licence no</label>
                            <Field
                              name="drivingLicenseNumber"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Voter ID no</label>
                            <Field name="voterIdNumber" className="form-control" disabled={readOnly} />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeTab === 'employee' ? (
                      <div className="member-panel">
                        <h6 className="member-panel-title">Employee details</h6>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label branch-form-label d-block">
                              Employee type
                            </label>
                            <div className="member-chip-group">
                              <label className="member-chip">
                                <Field
                                  type="radio"
                                  name="employeeType"
                                  value="employee"
                                  className="form-check-input"
                                  disabled={readOnly}
                                />
                                <span>Employee</span>
                              </label>
                              <label className="member-chip">
                                <Field
                                  type="radio"
                                  name="employeeType"
                                  value="self-employee"
                                  className="form-check-input"
                                  disabled={readOnly}
                                />
                                <span>Self-employee</span>
                              </label>
                            </div>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Company name</label>
                            <Field
                              name="organization"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Department</label>
                            <Field name="department" className="form-control" disabled={readOnly} />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Date of joining</label>
                            <Field
                              name="dateOfJoining"
                              type="date"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-12">
                            <label className="form-label branch-form-label">Some details</label>
                            <Field
                              as="textarea"
                              name="employeeDetails"
                              className="form-control"
                              rows={3}
                              disabled={readOnly}
                            />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeTab === 'documents' ? (
                      <div className="member-panel">
                        <div className="d-flex justify-content-between align-items-center mb-3">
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
                          <div className="text-muted small">
                            No documents added. Use Add document for items like Aadhaar front/back.
                          </div>
                        ) : (
                          <div className="row g-3">
                            {values.employeeDocuments.map((doc, index) => {
                              const previewOpen = previewDocId === doc.id;
                              return (
                                <div className="col-12" key={doc.id}>
                                  <div className="member-doc-row">
                                    <div className="row g-2 align-items-end">
                                      <div className="col-md-4">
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
                                          <option value="">Select document type</option>
                                          {MEMBER_DOCUMENT_LABELS.map((label) => (
                                            <option key={label} value={label}>
                                              {label}
                                            </option>
                                          ))}
                                        </select>
                                        {doc.documentLabel === 'Other' ||
                                        (doc.documentLabel &&
                                          !MEMBER_DOCUMENT_LABELS.includes(
                                            doc.documentLabel as (typeof MEMBER_DOCUMENT_LABELS)[number]
                                          )) ? (
                                          <input
                                            className="form-control mt-2"
                                            disabled={readOnly}
                                            placeholder="Enter document name"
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
                                        ) : null}
                                      </div>
                                      <div className="col-md-4">
                                        <label className="form-label branch-form-label">
                                          File
                                        </label>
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
                                        ) : null}
                                        <small className="text-muted d-block mt-1">
                                          {doc.fileName || 'No file selected'}
                                        </small>
                                      </div>
                                      <div className="col-md-4 d-flex gap-2">
                                        <button
                                          type="button"
                                          className="btn btn-outline-secondary"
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
                                            className="btn btn-outline-danger"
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
                                      <div className="member-doc-preview mt-3">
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
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={activeSectionIndex <= 0}
                        onClick={() =>
                          setActiveTab(
                            visibleSections[Math.max(0, activeSectionIndex - 1)].id
                          )
                        }
                      >
                        Previous
                      </button>
                    </div>

                    <div className="emp-form-footer-col emp-form-footer-col--center">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => navigate(LIST_PATH)}
                      >
                        <X size={16} className="me-1" />
                        {readOnly ? 'Close' : 'Cancel'}
                      </button>
                    </div>

                    <div className="emp-form-footer-col emp-form-footer-col--end">
                      {readOnly ? (
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          disabled={activeSectionIndex >= visibleSections.length - 1}
                          onClick={() =>
                            setActiveTab(
                              visibleSections[
                                Math.min(visibleSections.length - 1, activeSectionIndex + 1)
                              ].id
                            )
                          }
                        >
                          Next
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={
                            isSubmitting ||
                            (mode === 'create' && activeTab !== 'verify' && !otpVerified)
                          }
                          onClick={() => void saveMember({ advance: true })}
                        >
                          <Save size={16} className="me-1" />
                          {isSubmitting
                            ? 'Saving…'
                            : activeTab === visibleSections[visibleSections.length - 1]?.id
                              ? 'Save'
                              : 'Save & Next'}
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
