import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Briefcase, Building2, List, MapPin, Save, UserRound, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ComponentType,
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
  generateGuarantorCode,
  guarantorApi,
  type GuarantorDetail,
  type GuarantorRegistrationFormValues,
} from '../../services/guarantorService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/guarantor-management';

type FormMode = 'create' | 'edit' | 'view';

type TabId = 'person' | 'address' | 'employee' | 'business';

type GuarantorFormPageProps = {
  mode: FormMode;
  guarantorId?: number;
};

const SECTIONS: {
  id: TabId;
  label: string;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    id: 'person',
    label: 'Person / Contact Information',
    description: 'Personal & contact details',
    icon: UserRound,
  },
  {
    id: 'address',
    label: 'Address Information',
    description: 'Residential, office & correspondence',
    icon: MapPin,
  },
  {
    id: 'employee',
    label: 'Employee Details',
    description: 'Employment & salary',
    icon: Briefcase,
  },
  {
    id: 'business',
    label: 'Business Details',
    description: 'Business profile',
    icon: Building2,
  },
];

const submitSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  guarantorName: Yup.string().trim().required('First Name is required').max(150),
  mobileNumber: Yup.string().trim().required('Mobile number is required').max(15),
  email: Yup.string().email('Enter a valid email').nullable(),
  password: Yup.string(),
  confirmPassword: Yup.string().when('password', {
    is: (value: string | undefined) => Boolean(value?.trim()),
    then: (schema) =>
      schema.oneOf([Yup.ref('password')], 'Passwords must match').required('Confirm password'),
    otherwise: (schema) => schema,
  }),
});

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

const sectionComplete = (id: TabId, values: GuarantorRegistrationFormValues) => {
  switch (id) {
    case 'person':
      return Boolean(values.branchId && values.guarantorName.trim() && values.mobileNumber.trim());
    case 'address':
      return Boolean(
        values.resDoorNo.trim() ||
          values.currentAddressLine1.trim() ||
          values.currentCity.trim()
      );
    case 'employee':
      return Boolean(values.organization.trim() || values.designation.trim());
    case 'business':
      return Boolean(values.firmName.trim() || values.businessNature.trim());
    default:
      return true;
  }
};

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
}: {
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
  <div className="col-md-4">
    <h6 className="text-uppercase small text-muted fw-bold mb-3">{prefix}</h6>
    <div className="row g-2">
      <div className="col-12">
        <label className="form-label branch-form-label">Door No</label>
        <Field name={doorField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">Street</label>
        <Field name={streetField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">Address</label>
        <Field name={addressField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">Area</label>
        <Field name={areaField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">District</label>
        <Field name={districtField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">State</label>
        <Field name={stateField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">Country</label>
        <Field name={countryField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">Pin Code</label>
        <Field name={pinField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      <div className="col-12">
        <label className="form-label branch-form-label">Phone</label>
        <Field name={phoneField} className="form-control form-control-sm" disabled={readOnly} />
      </div>
      {mobileField && (
        <div className="col-12">
          <label className="form-label branch-form-label">Mobile</label>
          <Field name={mobileField} className="form-control form-control-sm" disabled={readOnly} />
        </div>
      )}
      {faxField && (
        <div className="col-12">
          <label className="form-label branch-form-label">Fax</label>
          <Field name={faxField} className="form-control form-control-sm" disabled={readOnly} />
        </div>
      )}
      {showEmail && (
        <div className="col-12">
          <label className="form-label branch-form-label">Email</label>
          <input className="form-control form-control-sm" value={emailValue ?? ''} readOnly disabled />
        </div>
      )}
    </div>
  </div>
);

export default function GuarantorFormPage({ mode, guarantorId }: GuarantorFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [activeTab, setActiveTab] = useState<TabId>('person');
  const [detail, setDetail] = useState<GuarantorDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedGuarantorId, setSavedGuarantorId] = useState<number | null>(guarantorId && Number.isFinite(guarantorId) ? guarantorId : null);

  const title =
    mode === 'view' ? 'View Guarantor' : mode === 'edit' ? 'Edit Guarantor Registration' : 'Guarantor Registration';

  const activeSectionIndex = SECTIONS.findIndex((section) => section.id === activeTab);
  const ActiveSectionIcon = SECTIONS[activeSectionIndex]?.icon ?? UserRound;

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
    if (mode === 'create' && !base.guarantorCode) {
      base.guarantorCode = generateGuarantorCode();
    }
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

  const codeReadOnly = readOnly || Boolean(savedGuarantorId);

  return (
    <div className="emp-page">
      <div className="emp-page-header">
        <div>
          <Link to={LIST_PATH} className="text-decoration-none small text-muted">
            ← Back to guarantors
          </Link>
          <h2 className="h4 mb-0 mt-1 d-flex align-items-center gap-2">
            <UserRound size={22} />
            {title}
          </h2>
          <p className="text-muted small mb-0 mt-1">Guarantor Registration and profile</p>
        </div>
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
          setFieldValue,
          setValues,
          setErrors,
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
            const reader = new FileReader();
            reader.onload = () => {
              void setFieldValue(field, String(reader.result ?? ''));
              void setFieldValue(fileNameField, file.name);
            };
            reader.readAsDataURL(file);
          };

          const onIntroducedAllChange = async (checked: boolean) => {
            if (checked) {
              await setValues({
                ...values,
                introducedAsAll: true,
                introducedAsMember: true,
                introducedAsAgent: true,
                introducedAsGuarantor: true,
                introducedAsStaff: true,
              });
            } else {
              await setValues({
                ...values,
                introducedAsAll: false,
                introducedAsMember: false,
                introducedAsAgent: false,
                introducedAsGuarantor: false,
                introducedAsStaff: false,
              });
            }
          };

          const onIntroducedSingleChange = async (
            field:
              | 'introducedAsMember'
              | 'introducedAsAgent'
              | 'introducedAsGuarantor'
              | 'introducedAsStaff',
            checked: boolean
          ) => {
            const next = { ...values, [field]: checked };
            const allOn =
              next.introducedAsMember &&
              next.introducedAsAgent &&
              next.introducedAsGuarantor &&
              next.introducedAsStaff;
            next.introducedAsAll = allOn;
            await setValues(next);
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
            try {
              await submitSchema.validate(values, { abortEarly: false });
              setErrors({});
            } catch (validationError) {
              if (validationError instanceof Yup.ValidationError) {
                const formErrors: Record<string, string> = {};
                validationError.inner.forEach((item) => {
                  if (item.path && !formErrors[item.path]) formErrors[item.path] = item.message;
                });
                setErrors(formErrors);
                setStatus('Please fix validation errors before saving.');
                if (
                  formErrors.branchId ||
                  formErrors.guarantorName ||
                  formErrors.mobileNumber ||
                  formErrors.password ||
                  formErrors.confirmPassword
                ) {
                  setActiveTab('person');
                }
                return;
              }
            }

            setSubmitting(true);
            try {
              const payload = buildGuarantorRegistrationPayload({
                ...values,
                netSalary: computeNetSalary(values) || values.netSalary,
              });
              const id = savedGuarantorId;
              if (id) {
                await guarantorApi.update(id, payload);
                setSuccessMessage('Guarantor updated successfully.');
              } else {
                const created = await guarantorApi.create(payload);
                setSavedGuarantorId(created.guarantorId);
                setSuccessMessage('Guarantor registered successfully.');
                const stayOnEdit = window.confirm(
                  'Guarantor saved. Continue editing this record? (Cancel to go to the list.)'
                );
                if (stayOnEdit) {
                  navigate(`/masters/guarantor-management/${created.guarantorId}/edit`, {
                    replace: true,
                  });
                } else {
                  navigate(LIST_PATH);
                }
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
              <div className="emp-form-shell">
                <aside className="emp-form-aside">
                  <div className="emp-form-aside-title">
                    <span>
                      <UserRound size={16} />
                    </span>
                    Guarantor Information
                  </div>
                  <div className="emp-tab-list">
                    {SECTIONS.map((section, index) => {
                      const Icon = section.icon;
                      const complete = sectionComplete(section.id, values);
                      return (
                        <button
                          key={section.id}
                          type="button"
                          className={`emp-tab-btn${activeTab === section.id ? ' active' : ''}`}
                          onClick={() => setActiveTab(section.id)}
                        >
                          <span className="emp-tab-index">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="emp-tab-meta">
                            <span className="emp-tab-meta-label">
                              <Icon size={15} />
                              <span>{section.label}</span>
                            </span>
                            <small>
                              {complete ? 'Complete' : 'In progress'} · {section.description}
                            </small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                <section className="emp-form-main">
                  <div className="emp-form-header">
                    <ActiveSectionIcon size={18} className="text-primary" />
                    <h2>{SECTIONS[activeSectionIndex]?.label ?? 'Section'}</h2>
                  </div>

                  <div className="emp-stepper">
                    {SECTIONS.map((section, index) => (
                      <div
                        key={section.id}
                        className={`emp-step${activeSectionIndex === index ? ' active' : ''}${
                          activeSectionIndex > index ? ' done' : ''
                        }`}
                      >
                        <div className="emp-step-circle">{index + 1}</div>
                        {index < SECTIONS.length - 1 && <div className="emp-step-line" />}
                      </div>
                    ))}
                  </div>

                  {successMessage && (
                    <div className="alert alert-success py-2">{successMessage}</div>
                  )}
                  {status && <div className="alert alert-danger py-2">{status}</div>}

                  <div className="emp-form-body">
                    {activeTab === 'person' && (
                      <div className="row g-3">
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Branch Name</label>
                          <span className="req"> *</span>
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
                          <label className="form-label branch-form-label">User Code</label>
                          <Field
                            name="guarantorCode"
                            className="form-control"
                            disabled={codeReadOnly}
                            readOnly={codeReadOnly}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Password</label>
                          <Field
                            name="password"
                            type="password"
                            className="form-control"
                            autoComplete="new-password"
                            disabled={readOnly}
                            placeholder={values.passwordSet ? 'Password is set (enter to change)' : ''}
                          />
                          <FieldError name="password" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Confirm Password</label>
                          <Field
                            name="confirmPassword"
                            type="password"
                            className="form-control"
                            autoComplete="new-password"
                            disabled={readOnly}
                          />
                          <FieldError name="confirmPassword" />
                        </div>
                        <div className="col-md-2">
                          <label className="form-label branch-form-label">Prefix</label>
                          <Field as="select" name="namePrefix" className="form-select" disabled={readOnly}>
                            <option value="">—</option>
                            <option value="Mr.">Mr.</option>
                            <option value="Mrs.">Mrs.</option>
                            <option value="Ms.">Ms.</option>
                            <option value="Dr.">Dr.</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">First Name</label>
                          <span className="req"> *</span>
                          <Field name="guarantorName" className="form-control" disabled={readOnly} />
                          <FieldError name="guarantorName" />
                        </div>
                        <div className="col-md-2">
                          <label className="form-label branch-form-label">Relation</label>
                          <Field as="select" name="relationType" className="form-select" disabled={readOnly}>
                            <option value="">—</option>
                            <option value="S/o">S/o</option>
                            <option value="D/o">D/o</option>
                            <option value="W/o">W/o</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Father / Husband Name</label>
                          <Field
                            name="fatherHusbandName"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Occupation</label>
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
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">Occupation (Other)</label>
                            <Field
                              name="occupationOther"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                        )}
                        <div className="col-md-4">
                          <label className="form-label branch-form-label d-block">Gender</label>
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
                        </div>
                        <div className="col-md-3">
                          <label className="form-label branch-form-label">Date of Birth</label>
                          <Field
                            name="dateOfBirth"
                            type="date"
                            className="form-control"
                            disabled={readOnly}
                            onChange={onDobChange}
                          />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label branch-form-label">Entry Date</label>
                          <Field
                            name="registrationDate"
                            type="date"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-2">
                          <label className="form-label branch-form-label">Age</label>
                          <Field name="age" className="form-control" readOnly disabled />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Mobile</label>
                          <span className="req"> *</span>
                          <Field name="mobileNumber" className="form-control" disabled={readOnly} />
                          <FieldError name="mobileNumber" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Alternate Mobile</label>
                          <Field name="alternateMobile" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Email</label>
                          <Field name="email" type="email" className="form-control" disabled={readOnly} />
                          <FieldError name="email" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Photo</label>
                          <input
                            type="file"
                            accept="image/*"
                            className="form-control"
                            disabled={readOnly}
                            onChange={(event) => {
                              void onMediaPick('photoDataUrl', 'photoFileName', event);
                            }}
                          />
                          {(values.photoDataUrl || values.photoFileName) && (
                            <small className="text-muted">
                              {values.photoFileName || 'Photo attached'}
                            </small>
                          )}
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Signature</label>
                          <input
                            type="file"
                            accept="image/*"
                            className="form-control"
                            disabled={readOnly}
                            onChange={(event) => {
                              void onMediaPick('signatureDataUrl', 'signatureFileName', event);
                            }}
                          />
                          {(values.signatureDataUrl || values.signatureFileName) && (
                            <small className="text-muted">
                              {values.signatureFileName || 'Signature attached'}
                            </small>
                          )}
                        </div>
                        <div className="col-12">
                          <label className="form-label branch-form-label d-block">Introduced As</label>
                          <div className="d-flex flex-wrap gap-3">
                            <label className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={values.introducedAsAll}
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onIntroducedAllChange(event.target.checked);
                                }}
                              />
                              <span className="form-check-label">All</span>
                            </label>
                            <label className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={values.introducedAsMember}
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onIntroducedSingleChange(
                                    'introducedAsMember',
                                    event.target.checked
                                  );
                                }}
                              />
                              <span className="form-check-label">Member</span>
                            </label>
                            <label className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={values.introducedAsAgent}
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onIntroducedSingleChange(
                                    'introducedAsAgent',
                                    event.target.checked
                                  );
                                }}
                              />
                              <span className="form-check-label">Agent</span>
                            </label>
                            <label className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={values.introducedAsGuarantor}
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onIntroducedSingleChange(
                                    'introducedAsGuarantor',
                                    event.target.checked
                                  );
                                }}
                              />
                              <span className="form-check-label">Guarantor</span>
                            </label>
                            <label className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={values.introducedAsStaff}
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onIntroducedSingleChange(
                                    'introducedAsStaff',
                                    event.target.checked
                                  );
                                }}
                              />
                              <span className="form-check-label">Staff</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'address' && (
                      <div className="row g-3">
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
                    )}

                    {activeTab === 'employee' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Organization</label>
                          <Field name="organization" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Department</label>
                          <Field name="department" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Designation</label>
                          <Field name="designation" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">PF Number</label>
                          <Field name="pfNumber" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Date of Joining</label>
                          <Field name="dateOfJoining" type="date" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Retirement Date</label>
                          <Field name="retirementDate" type="date" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Basic Salary</label>
                          <Field name="basicSalary">
                            {({ field }: { field: { name: string; value: string } }) => (
                              <input
                                {...field}
                                type="number"
                                className="form-control"
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onSalaryFieldChange('basicSalary', event);
                                }}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">HRA</label>
                          <Field name="hra">
                            {({ field }: { field: { name: string; value: string } }) => (
                              <input
                                {...field}
                                type="number"
                                className="form-control"
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onSalaryFieldChange('hra', event);
                                }}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">DA</label>
                          <Field name="da">
                            {({ field }: { field: { name: string; value: string } }) => (
                              <input
                                {...field}
                                type="number"
                                className="form-control"
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onSalaryFieldChange('da', event);
                                }}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Others Allowance</label>
                          <Field name="othersAllowance">
                            {({ field }: { field: { name: string; value: string } }) => (
                              <input
                                {...field}
                                type="number"
                                className="form-control"
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onSalaryFieldChange('othersAllowance', event);
                                }}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Deductions</label>
                          <Field name="deductions">
                            {({ field }: { field: { name: string; value: string } }) => (
                              <input
                                {...field}
                                type="number"
                                className="form-control"
                                disabled={readOnly}
                                onChange={(event) => {
                                  void onSalaryFieldChange('deductions', event);
                                }}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Net Salary</label>
                          <Field
                            name="netSalary"
                            className="form-control"
                            readOnly
                            disabled
                            value={computeNetSalary(values) || values.netSalary}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">IT PAN</label>
                          <Field name="itPan" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">TAN Number</label>
                          <Field name="tanNumber" className="form-control" disabled={readOnly} />
                        </div>
                      </div>
                    )}

                    {activeTab === 'business' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Firm Name</label>
                          <Field name="firmName" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Nature of Business</label>
                          <Field name="businessNature" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Business Capital</label>
                          <Field
                            name="businessCapital"
                            type="number"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">Business Income</label>
                          <Field
                            name="businessIncome"
                            type="number"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label branch-form-label">IT PAN</label>
                          <Field name="businessItPan" className="form-control" disabled={readOnly} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="emp-form-actions justify-content-center">
                    {!readOnly && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={isSubmitting}
                        onClick={() => {
                          void saveGuarantor();
                        }}
                      >
                        <Save size={16} className="me-1" />
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => navigate(LIST_PATH)}
                    >
                      <X size={16} className="me-1" />
                      {readOnly ? 'Close' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => navigate(LIST_PATH)}
                    >
                      <List size={16} className="me-1" />
                      Go To List
                    </button>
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


