/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Staff Registration form that saves and fetches the staff tables.
 */
import { Formik, Form, Field } from 'formik';
import {
  Briefcase,
  Calendar,
  Eye,
  GraduationCap,
  Image as ImageIcon,
  List,
  MapPin,
  Paperclip,
  PenLine,
  Plus,
  Save,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import { LoadingSpinner, notifyError } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { MEMBER_OCCUPATION_OPTIONS, computeAgeFromDob } from '../../services/memberService';
import { roleApi, type RoleRecord } from '../../services/roleService';
import {
  buildStaffFormData,
  detailToStaffForm,
  emptyDocument,
  emptyEducation,
  emptyExperience,
  emptyStaffForm,
  staffApi,
  type StaffAddress,
  type StaffFormValues,
} from '../../services/staffService';
import '../../styles/chit-group-entry.css';
import '../../styles/staff-entry.css';
import '../../styles/list-views.css';

const LIST_PATH = '/masters/staffpage';

type FormMode = 'create' | 'edit' | 'view';

type StaffFormPageProps = {
  mode: FormMode;
  userId?: number;
};

const MOBILE_RE = /^[6-9]\d{9}$/;

const todayIso = () => new Date().toISOString().slice(0, 10);

const apiOrigin = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(/\/api\/?$/, '');

const fileSrc = (path: string) => {
  if (!path) return '';
  if (/^(blob:|data:|https?:)/.test(path)) return path;
  return `${apiOrigin}${path.startsWith('/') ? path : `/${path}`}`;
};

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
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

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

function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) {
      setUrl('');
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function MediaUpload({
  label,
  kind,
  file,
  path,
  readOnly,
  onPick,
}: {
  label: string;
  kind: 'photo' | 'signature';
  file: File | null;
  path: string;
  readOnly: boolean;
  onPick: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useObjectUrl(file);
  const src = preview || fileSrc(path);
  const fileName = file?.name || path.split('/').pop() || '';
  const Placeholder = kind === 'photo' ? ImageIcon : PenLine;
  return (
    <div className="gr-media">
      <div className={`gr-media-box is-${kind}`}>
        <button
          type="button"
          className="gr-media-thumb"
          disabled={!src}
          title={src ? `Preview ${label.toLowerCase()}` : `No ${label.toLowerCase()} uploaded`}
          onClick={() => src && window.open(src, '_blank', 'noopener,noreferrer')}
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
              <button type="button" className="gr-media-btn" onClick={() => inputRef.current?.click()}>
                <Upload size={12} />
                {src ? 'Change' : 'Upload'}
              </button>
            ) : null}
            {src ? (
              <button
                type="button"
                className="gr-media-btn"
                onClick={() => window.open(src, '_blank', 'noopener,noreferrer')}
              >
                <Eye size={12} />
                Preview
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

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  roleId: Yup.string().required('Role is required'),
  staffName: Yup.string().trim().required('Staff name is required').min(2, 'Enter at least 2 characters'),
  mobile: Yup.string().trim().required('Mobile is required').matches(MOBILE_RE, 'Enter a valid 10-digit mobile number'),
  email: Yup.string().trim().email('Enter a valid email'),
  password: Yup.string().test('length', 'Password must be at least 6 characters', (value) => !value || value.length >= 6),
  confirmPassword: Yup.string().when('password', {
    is: (value: string | undefined) => Boolean(value?.trim()),
    then: (passwordSchema) =>
      passwordSchema.oneOf([Yup.ref('password')], 'Passwords must match').required('Confirm password'),
    otherwise: (passwordSchema) => passwordSchema,
  }),
});

function EntryRow({
  label,
  required,
  asDiv,
  children,
}: {
  label: string;
  required?: boolean;
  asDiv?: boolean;
  children: ReactNode;
}) {
  const Tag = asDiv ? 'div' : 'label';
  return (
    <Tag className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </Tag>
  );
}

function AddressFields({
  title,
  prefix,
  readOnly,
}: {
  title: string;
  prefix: 'residential' | 'office' | 'correspondence';
  readOnly: boolean;
}) {
  const fields: Array<[keyof StaffAddress, string]> = [
    ['doorNo', 'Door No'],
    ['streetName', 'Street'],
    ['addressLine1', 'Address'],
    ['city', 'City'],
    ['district', 'District'],
    ['state', 'State'],
    ['country', 'Country'],
    ['pincode', 'Pincode'],
    ['phone', 'Phone'],
    ['mobile', 'Mobile'],
  ];
  return (
    <div className="staff-entry-card">
      <h4>{title}</h4>
      {fields.map(([key, label]) => (
        <EntryRow key={key} label={label}>
          <Field name={`${prefix}.${key}`} type="text" disabled={readOnly} />
        </EntryRow>
      ))}
    </div>
  );
}

export default function StaffFormPage({ mode, userId }: StaffFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');
  const staffId = userId && Number.isFinite(userId) ? userId : undefined;
  const [detailCode, setDetailCode] = useState('');
  const [initialValues, setInitialValues] = useState<StaffFormValues>(emptyStaffForm());
  const [loadingRecord, setLoadingRecord] = useState(mode !== 'create');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const uniqueCode = useEntryUniqueCode(mode === 'create' ? 'staffDetails' : undefined, detailCode);
  const title =
    mode === 'view' ? 'View Staff' : mode === 'edit' ? 'Edit Staff' : 'Staff Registration';

  useEffect(() => {
    branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
    roleApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setRoles(result.data ?? []))
      .catch(() => setRoles([]));
  }, []);

  useEffect(() => {
    if (!staffId || mode === 'create') return;
    let cancelled = false;
    setLoadingRecord(true);
    staffApi
      .get(staffId)
      .then((detail) => {
        if (cancelled) return;
        setDetailCode(detail.staffCode);
        setInitialValues(detailToStaffForm(detail));
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load staff.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [staffId, mode]);

  const formValues = useMemo(() => {
    if (mode === 'create' && uniqueCode.code && !initialValues.staffCode) {
      return { ...initialValues, staffCode: uniqueCode.code };
    }
    return initialValues;
  }, [initialValues, mode, uniqueCode.code]);

  if (loadingRecord) {
    return (
      <div className="cg-entry-page staff-entry-page py-5 text-center">
        <LoadingSpinner label="Loading staff…" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page staff-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
          <List size={14} />
          Go To List
        </button>
      </div>
    );
  }

  return (
    <div className="cg-entry-page staff-entry-page">
      <Formik
        initialValues={formValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          try {
            const payload = {
              ...values,
              staffCode: values.staffCode || uniqueCode.code,
            };
            if (staffId) await staffApi.update(staffId, buildStaffFormData(payload));
            else await staffApi.create(buildStaffFormData(payload));
            navigate(LIST_PATH, {
              state: {
                flash: staffId
                  ? `Staff "${values.staffName}" updated successfully.`
                  : `Staff "${values.staffName}" registered successfully.`,
              },
            });
          } catch (err: unknown) {
            const message = getApiMessage(err, 'Unable to save staff.');
            helpers.setStatus(message);
            notifyError('Save failed', message);
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, errors, touched, setFieldValue, isSubmitting, status, dirty }) => (
          <Form className="cg-entry-form" noValidate>
            <div className="entry-titlebar">
              <h2 className="cg-entry-title">
                <span className="cg-entry-title-line" aria-hidden="true" />
                <UserRound size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode
                entity={mode === 'create' ? 'staffDetails' : undefined}
                label="Staff Code"
                value={values.staffCode || uniqueCode.code}
                recordId={staffId}
              />
            </div>

            {status ? <div className="cg-entry-alert">{status}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <UserRound size={15} aria-hidden="true" />
                Staff Details
              </h3>
              <div className="cg-entry-grid staff-details-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Branch" required>
                    <Field as="select" name="branchId" disabled={readOnly}>
                      <option value="">Select branch</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={branch.branchID}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                    {touched.branchId && errors.branchId ? <div className="gr-field-error">{errors.branchId}</div> : null}
                  </EntryRow>
                  <EntryRow label="Role" required>
                    <Field as="select" name="roleId" disabled={readOnly}>
                      <option value="">Select role</option>
                      {roles.map((role) => (
                        <option key={role.roleID} value={role.roleID}>
                          {role.roleName}
                        </option>
                      ))}
                    </Field>
                    {touched.roleId && errors.roleId ? <div className="gr-field-error">{errors.roleId}</div> : null}
                  </EntryRow>
                  <EntryRow label="Staff Name" required>
                    <span className="staff-entry-split">
                      <Field as="select" name="namePrefix" disabled={readOnly}>
                        <option value="Mr.">Mr.</option>
                        <option value="Mrs.">Mrs.</option>
                        <option value="Ms.">Ms.</option>
                        <option value="Dr.">Dr.</option>
                      </Field>
                      <Field name="staffName" type="text" disabled={readOnly} />
                    </span>
                    {touched.staffName && errors.staffName ? <div className="gr-field-error">{errors.staffName}</div> : null}
                  </EntryRow>
                  <EntryRow label="Father / Husband">
                    <span className="staff-entry-split">
                      <Field as="select" name="relationType" disabled={readOnly}>
                        <option value="S/o">S/o</option>
                        <option value="D/o">D/o</option>
                        <option value="W/o">W/o</option>
                      </Field>
                      <Field name="fatherHusbandName" type="text" disabled={readOnly} />
                    </span>
                  </EntryRow>
                  <EntryRow label="Date of Birth" asDiv>
                    <DateBox
                      value={values.dateOfBirth}
                      max={todayIso()}
                      disabled={readOnly}
                      onChange={(iso) => {
                        void setFieldValue('dateOfBirth', iso);
                        void setFieldValue('age', computeAgeFromDob(iso));
                      }}
                    />
                  </EntryRow>
                  <EntryRow label="Age">
                    <Field name="age" type="text" disabled />
                  </EntryRow>
                  <EntryRow label="Gender">
                    <span className="account-entry-radios">
                      {['Male', 'Female'].map((gender) => (
                        <label key={gender}>
                          <input
                            type="radio"
                            name="gender"
                            checked={values.gender === gender}
                            disabled={readOnly}
                            onChange={() => void setFieldValue('gender', gender)}
                          />
                          {gender}
                        </label>
                      ))}
                    </span>
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Mobile" required>
                    <Field name="mobile" type="text" maxLength={10} disabled={readOnly} />
                    {touched.mobile && errors.mobile ? <div className="gr-field-error">{errors.mobile}</div> : null}
                  </EntryRow>
                  <EntryRow label="Alternate Mobile">
                    <Field name="alternateMobile" type="text" maxLength={10} disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Email">
                    <Field name="email" type="email" disabled={readOnly} />
                    {touched.email && errors.email ? <div className="gr-field-error">{String(errors.email)}</div> : null}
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
                  <EntryRow label="Department">
                    <Field name="department" type="text" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Designation">
                    <Field name="designation" type="text" disabled={readOnly} />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Date of Joining" asDiv>
                    <DateBox
                      value={values.dateOfJoining}
                      disabled={readOnly}
                      onChange={(iso) => void setFieldValue('dateOfJoining', iso)}
                    />
                  </EntryRow>
                  <EntryRow label="Entry Date" asDiv>
                    <DateBox
                      value={values.registrationDate}
                      max={todayIso()}
                      disabled={readOnly}
                      onChange={(iso) => void setFieldValue('registrationDate', iso)}
                    />
                  </EntryRow>
                  {!readOnly ? (
                    <>
                      <EntryRow label="Password">
                        <Field name="password" type="password" autoComplete="new-password" />
                        {errors.password ? <div className="gr-field-error">{errors.password}</div> : null}
                      </EntryRow>
                      <EntryRow label="Confirm Password">
                        <Field name="confirmPassword" type="password" autoComplete="new-password" />
                        {errors.confirmPassword ? (
                          <div className="gr-field-error">{errors.confirmPassword}</div>
                        ) : null}
                      </EntryRow>
                    </>
                  ) : null}
                  <EntryRow label="Photo" asDiv>
                    <MediaUpload
                      label="Photo"
                      kind="photo"
                      file={values.photoFile}
                      path={values.photoPath}
                      readOnly={readOnly}
                      onPick={(event) => void setFieldValue('photoFile', event.target.files?.[0] ?? null)}
                    />
                  </EntryRow>
                  <EntryRow label="Signature" asDiv>
                    <MediaUpload
                      label="Signature"
                      kind="signature"
                      file={values.signatureFile}
                      path={values.signaturePath}
                      readOnly={readOnly}
                      onPick={(event) => void setFieldValue('signatureFile', event.target.files?.[0] ?? null)}
                    />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <MapPin size={15} aria-hidden="true" />
                Address
              </h3>
              <div className="staff-entry-addresses">
                <AddressFields title="Residential" prefix="residential" readOnly={readOnly} />
                <AddressFields title="Office" prefix="office" readOnly={readOnly} />
                <AddressFields title="Correspondence" prefix="correspondence" readOnly={readOnly} />
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <GraduationCap size={15} aria-hidden="true" />
                Education
              </h3>
              <div className="staff-entry-table-wrap">
                <table className="staff-entry-table">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                      <th>Qualification</th>
                      <th>Course</th>
                      <th>Institution</th>
                      <th>University</th>
                      <th>Year</th>
                      <th>Percentage</th>
                      {!readOnly ? <th /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {values.education.map((_, index) => (
                      <tr key={`education-${index}`}>
                        <td className="is-center">{index + 1}</td>
                        <td><Field name={`education.${index}.qualification`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`education.${index}.courseName`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`education.${index}.institutionName`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`education.${index}.universityBoard`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`education.${index}.yearOfPassing`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`education.${index}.percentage`} type="text" disabled={readOnly} /></td>
                        {!readOnly ? (
                          <td>
                            <button
                              type="button"
                              className="staff-row-del"
                              onClick={() =>
                                void setFieldValue(
                                  'education',
                                  values.education.filter((__, rowIndex) => rowIndex !== index)
                                )
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!readOnly ? (
                  <button
                    type="button"
                    className="staff-add-btn"
                    onClick={() => void setFieldValue('education', [...values.education, emptyEducation()])}
                  >
                    <Plus size={14} />
                    Add Education
                  </button>
                ) : null}
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Briefcase size={15} aria-hidden="true" />
                Experience
              </h3>
              <div className="staff-entry-table-wrap">
                <table className="staff-entry-table">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                      <th>Company</th>
                      <th>Designation</th>
                      <th>From</th>
                      <th>To</th>
                      <th>Experience</th>
                      <th>Reason</th>
                      {!readOnly ? <th /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {values.experience.map((_, index) => (
                      <tr key={`experience-${index}`}>
                        <td className="is-center">{index + 1}</td>
                        <td><Field name={`experience.${index}.companyName`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`experience.${index}.designation`} type="text" disabled={readOnly} /></td>
                        <td>
                          <DateBox
                            value={values.experience[index]?.fromDate ?? ''}
                            disabled={readOnly}
                            onChange={(iso) => void setFieldValue(`experience.${index}.fromDate`, iso)}
                          />
                        </td>
                        <td>
                          <DateBox
                            value={values.experience[index]?.toDate ?? ''}
                            disabled={readOnly}
                            onChange={(iso) => void setFieldValue(`experience.${index}.toDate`, iso)}
                          />
                        </td>
                        <td><Field name={`experience.${index}.totalExperience`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`experience.${index}.reasonForLeaving`} type="text" disabled={readOnly} /></td>
                        {!readOnly ? (
                          <td>
                            <button
                              type="button"
                              className="staff-row-del"
                              onClick={() =>
                                void setFieldValue(
                                  'experience',
                                  values.experience.filter((__, rowIndex) => rowIndex !== index)
                                )
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!readOnly ? (
                  <button
                    type="button"
                    className="staff-add-btn"
                    onClick={() => void setFieldValue('experience', [...values.experience, emptyExperience()])}
                  >
                    <Plus size={14} />
                    Add Experience
                  </button>
                ) : null}
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Paperclip size={15} aria-hidden="true" />
                Documents
              </h3>
              <div className="staff-entry-table-wrap">
                <table className="staff-entry-table">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                      <th>Document</th>
                      <th>Type</th>
                      <th>Number</th>
                      <th>File</th>
                      <th>Remarks</th>
                      {!readOnly ? <th /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {values.documents.map((row, index) => (
                      <tr key={`document-${index}`}>
                        <td className="is-center">{index + 1}</td>
                        <td><Field name={`documents.${index}.documentName`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`documents.${index}.documentType`} type="text" disabled={readOnly} /></td>
                        <td><Field name={`documents.${index}.documentNumber`} type="text" disabled={readOnly} /></td>
                        <td>
                          {readOnly ? (
                            row.filePath ? (
                              <a href={fileSrc(row.filePath)} target="_blank" rel="noreferrer">
                                View file
                              </a>
                            ) : (
                              '—'
                            )
                          ) : (
                            <label className="staff-file-btn">
                              <Upload size={12} />
                              <span>{row.file?.name || (row.filePath ? 'Change' : 'File')}</span>
                              <input
                                type="file"
                                onChange={(event) =>
                                  void setFieldValue(`documents.${index}.file`, event.target.files?.[0] ?? null)
                                }
                              />
                            </label>
                          )}
                        </td>
                        <td><Field name={`documents.${index}.remarks`} type="text" disabled={readOnly} /></td>
                        {!readOnly ? (
                          <td>
                            <button
                              type="button"
                              className="staff-row-del"
                              onClick={() =>
                                void setFieldValue(
                                  'documents',
                                  values.documents.filter((__, rowIndex) => rowIndex !== index)
                                )
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!readOnly ? (
                  <button
                    type="button"
                    className="staff-add-btn"
                    onClick={() => void setFieldValue('documents', [...values.documents, emptyDocument()])}
                  >
                    <Plus size={14} />
                    Add Document
                  </button>
                ) : null}
              </div>
            </section>

            <div className="cg-entry-actions">
              <div className="cg-entry-buttons">
                {!readOnly && canSave ? (
                  <button type="submit" className="cg-entry-save" disabled={isSubmitting}>
                    <Save size={15} />
                    {isSubmitting ? 'Saving...' : 'Save'}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="cg-entry-cancel"
                  onClick={() => {
                    if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
                    navigate(LIST_PATH);
                  }}
                >
                  <X size={15} />
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
                  <List size={14} />
                  Go To List
                </button>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
