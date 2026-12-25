/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the add employee page for the hr employee.
 */
import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  FileText,
  GraduationCap,
  Briefcase,
  IdCard,
  Plus,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { employeeApi } from '../../../services/employeeService';
import { FileUploadField } from '../../../components/ui';
import {
  defaultEmployeeFormValues,
  emptyDocument,
  emptyEducation,
  emptyExperience,
  EMPLOYEE_TABS,
} from './employeeFormDefaults';
import '../../../styles/employee-form.css';

const personalSchema = Yup.object({
  firstName: Yup.string().required('First name is required'),
  lastName: Yup.string().required('Last name is required'),
  phoneNumber: Yup.string().required('Phone number is required'),
  emailID: Yup.string().email('Enter a valid email').required('Email is required'),
});

const tabIcons = [UserRound, GraduationCap, Briefcase, ClipboardList, IdCard, FileText];

/*
 * This function is used to define the calcExperience type.
*/
const calcExperience = (joiningDate: string, relievingDate: string) => {
  if (!joiningDate || !relievingDate) return '';
  const start = new Date(joiningDate);
  const end = new Date(relievingDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return '';
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return `${years}y ${rem}m`;
};

/*
 * This function is used to define the AddEmployeePage type.
*/
export default function AddEmployeePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const initialValues = useMemo(() => defaultEmployeeFormValues(), []);

  return (
    <div className="emp-page">
      <div className="emp-page-header">
        <div>
          <Link
            to="/masters/staffpage"
            className="text-decoration-none small text-muted"
          >
            ← Back to staff
          </Link>
          <h2 className="h4 mb-0 mt-1">Add New Employee</h2>
        </div>
      </div>

      <Formik
        initialValues={initialValues}
        validationSchema={Yup.object({
          personal: personalSchema,
        })}
        onSubmit={async (values, helpers) => {
          try {
            const formData = new FormData();
            const { employeePhoto, ...personalRest } = values.personal;
            formData.append('personal', JSON.stringify(personalRest));

            const basic = Number(values.official.basicSalary || 0);
            const hra = Number(values.official.hra || 0);
            const allowances = Number(values.official.allowances || 0);
            const pf = Number(values.official.pfDeduction || 0);
            const esi = Number(values.official.esiDeduction || 0);
            const other = Number(values.official.otherDeductions || 0);
            formData.append(
              'official',
              JSON.stringify({
                ...values.official,
                employeeName: `${values.personal.firstName} ${values.personal.lastName}`.trim(),
                loginEmail: values.official.loginEmail || values.personal.emailID,
                loginUsername:
                  values.official.loginUsername ||
                  values.personal.emailID.split('@')[0] ||
                  values.personal.firstName.toLowerCase(),
                grossSalary: basic + hra + allowances,
                netSalary: basic + hra + allowances - pf - esi - other,
              })
            );

            formData.append(
              'education',
              JSON.stringify(
                values.education.map(({ certificateFile: _c, ...rest }) => rest)
              )
            );

            const experiencePayload =
              values.experienceType === 'Fresher'
                ? [{ isFresher: true }]
                : values.experience.map(
                    ({ experienceLetterFile: _e, relievingLetterFile: _r, ...rest }) => ({
                      ...rest,
                      isFresher: false,
                      totalExperience:
                        rest.totalExperience ||
                        calcExperience(rest.joiningDate, rest.relievingDate),
                    })
                  );
            formData.append('experience', JSON.stringify(experiencePayload));
            formData.append('kyc', JSON.stringify(values.kyc));
            formData.append(
              'documents',
              JSON.stringify(values.documents.map(({ file: _f, ...rest }) => rest))
            );

            if (employeePhoto) formData.append('employeePhoto', employeePhoto);
            values.education.forEach((item, index) => {
              if (item.certificateFile) {
                formData.append(`educationCertificate_${index}`, item.certificateFile);
              }
            });
            values.experience.forEach((item, index) => {
              if (item.experienceLetterFile) {
                formData.append(`experienceLetter_${index}`, item.experienceLetterFile);
              }
              if (item.relievingLetterFile) {
                formData.append(`relievingLetter_${index}`, item.relievingLetterFile);
              }
            });
            values.documents.forEach((item, index) => {
              if (item.file) formData.append(`documentFile_${index}`, item.file);
            });

            await employeeApi.create(formData);
            helpers.setStatus(null);
            navigate('/masters/staffpage');
          } catch (error: unknown) {
            const message =
              (error as { response?: { data?: { error?: string } } })?.response?.data?.error ??
              'Unable to create employee.';
            helpers.setStatus(message);
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, validateForm, setTouched }) => {
          const basic = Number(values.official.basicSalary || 0);
          const hra = Number(values.official.hra || 0);
          const allowances = Number(values.official.allowances || 0);
          const pf = Number(values.official.pfDeduction || 0);
          const esi = Number(values.official.esiDeduction || 0);
          const other = Number(values.official.otherDeductions || 0);
          const gross = basic + hra + allowances;
          const net = gross - pf - esi - other;

          const goNext = async () => {
            if (activeTab === 0) {
              const errors = await validateForm();
              if (errors.personal) {
                setTouched({
                  personal: {
                    firstName: true,
                    lastName: true,
                    phoneNumber: true,
                    emailID: true,
                  },
                });
                return;
              }
            }
            setActiveTab((tab) => Math.min(EMPLOYEE_TABS.length - 1, tab + 1));
          };

          return (
            <Form>
              <div className="emp-form-shell">
                <aside className="emp-form-aside">
                  <div className="emp-form-aside-title">
                    <span>
                      <UserRound size={16} />
                    </span>
                    User Information
                  </div>
                  <div className="emp-tab-list">
                    {EMPLOYEE_TABS.map((tab, index) => {
                      const Icon = tabIcons[index];
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          className={`emp-tab-btn${activeTab === index ? ' active' : ''}`}
                          onClick={() => setActiveTab(index)}
                        >
                          <span className="emp-tab-index">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="emp-tab-meta">
                            <span className="emp-tab-meta-label">
                              <Icon size={15} />
                              <span>{tab.label}</span>
                            </span>
                            <small>{tab.description}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                <section className="emp-form-main">
                  <div className="emp-form-header">
                    <ClipboardList size={18} className="text-primary" />
                    <h2>{EMPLOYEE_TABS[activeTab].label} Details</h2>
                  </div>

                  <div className="emp-stepper">
                    {EMPLOYEE_TABS.map((tab, index) => (
                      <div
                        key={tab.key}
                        className={`emp-step${activeTab === index ? ' active' : ''}${
                          activeTab > index ? ' done' : ''
                        }`}
                      >
                        <div className="emp-step-circle">{index + 1}</div>
                        {index < EMPLOYEE_TABS.length - 1 && <div className="emp-step-line" />}
                      </div>
                    ))}
                  </div>

                  {status && <div className="alert alert-danger py-2">{status}</div>}

                  <div className="emp-form-body">
                  {activeTab === 0 && (
                    <div>
                      <div className="emp-section-title">
                        <UserRound size={16} className="text-primary" />
                        Personal Information
                      </div>

                      <div className="emp-photo-row">
                        <div className="emp-avatar">
                          {photoPreview ? (
                            <img src={photoPreview} alt="Employee" />
                          ) : (
                            <UserRound size={28} />
                          )}
                        </div>
                        <div>
                          <label className="form-label">Employee Photo</label>
                          <FileUploadField
                            accept="image/*"
                            file={values.personal.employeePhoto}
                            existingUrl={photoPreview}
                            existingFileName={photoPreview ? 'Employee photo' : null}
                            emptyLabel="No photo chosen"
                            onFileChange={(file) => {
                              void setFieldValue('personal.employeePhoto', file);
                              setPhotoPreview(file ? URL.createObjectURL(file) : null);
                            }}
                            onRemoveExisting={() => {
                              void setFieldValue('personal.employeePhoto', null);
                              setPhotoPreview(null);
                            }}
                          />
                          <div className="form-text">
                            Avatar helps your teammates get to know you.
                          </div>
                        </div>
                      </div>

                      <div className="row g-3">
                        {[
                          ['firstName', 'First Name *'],
                          ['middleName', 'Middle Name'],
                          ['lastName', 'Last Name *'],
                          ['fatherName', 'Father Name'],
                          ['motherName', 'Mother Name'],
                          ['dateOfBirth', 'Date of Birth', 'date'],
                          ['phoneNumber', 'Phone Number *'],
                          ['alternatePhoneNumber', 'Alternate Phone'],
                          ['emailID', 'Email ID *', 'email'],
                          ['personalEmailID', 'Personal Email', 'email'],
                          ['addressLine1', 'Address Line 1'],
                          ['addressLine2', 'Address Line 2'],
                          ['city', 'City'],
                          ['pincode', 'Pincode'],
                          ['emergencyContactName', 'Emergency Contact Name'],
                          ['emergencyContactNumber', 'Emergency Contact Number'],
                        ].map(([name, label, type = 'text']) => (
                          <div className="col-md-6" key={name}>
                            <label className="form-label">{label}</label>
                            <Field
                              name={`personal.${name}`}
                              type={type}
                              className="form-control"
                            />
                            <div className="text-danger small">
                              <ErrorMessage name={`personal.${name}`} />
                            </div>
                          </div>
                        ))}

                        <div className="col-md-4">
                          <label className="form-label">Gender</label>
                          <Field as="select" name="personal.gender" className="form-select">
                            <option value="">Select</option>
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Marital Status</label>
                          <Field as="select" name="personal.maritalStatus" className="form-select">
                            <option value="">Select</option>
                            <option>Single</option>
                            <option>Married</option>
                            <option>Divorced</option>
                            <option>Widowed</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Blood Group</label>
                          <Field as="select" name="personal.bloodGroup" className="form-select">
                            <option value="">Select</option>
                            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => (
                              <option key={g}>{g}</option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Country</label>
                          <Field name="personal.country" className="form-control" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">State</label>
                          <Field name="personal.state" className="form-control" />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">District</label>
                          <Field name="personal.district" className="form-control" />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Relationship</label>
                          <Field as="select" name="personal.relationship" className="form-select">
                            <option value="">Select</option>
                            <option>Spouse</option>
                            <option>Parent</option>
                            <option>Sibling</option>
                            <option>Friend</option>
                            <option>Other</option>
                          </Field>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 1 && (
                    <FieldArray name="education">
                      {({ push, remove }) => (
                        <div>
                          <div className="emp-section-toolbar">
                            <div className="emp-section-title mb-0">
                              <GraduationCap size={16} className="text-primary" />
                              Education Details
                            </div>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => push(emptyEducation())}
                            >
                              <Plus size={14} className="me-1" />
                              Add Education
                            </button>
                          </div>
                          {values.education.map((_, index) => (
                            <div className="emp-card-block" key={index}>
                              <div className="d-flex justify-content-between mb-2">
                                <strong>Record {index + 1}</strong>
                                {values.education.length > 1 && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => remove(index)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                              <div className="row g-3">
                                <div className="col-md-6">
                                  <label className="form-label">Highest Qualification</label>
                                  <Field
                                    as="select"
                                    name={`education.${index}.highestQualification`}
                                    className="form-select"
                                  >
                                    <option value="">Select</option>
                                    <option>10th</option>
                                    <option>12th</option>
                                    <option>Diploma</option>
                                    <option>UG</option>
                                    <option>PG</option>
                                    <option>Doctorate</option>
                                  </Field>
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label">Education Type</label>
                                  <Field
                                    as="select"
                                    name={`education.${index}.educationType`}
                                    className="form-select"
                                  >
                                    <option value="">Select</option>
                                    <option>Full-Time</option>
                                    <option>Part-Time</option>
                                    <option>Distance</option>
                                  </Field>
                                </div>
                                {[
                                  ['degreeCourseName', 'Degree / Course Name'],
                                  ['specialization', 'Specialization'],
                                  ['institutionName', 'Institution Name'],
                                  ['universityBoard', 'University / Board'],
                                  ['yearOfPassing', 'Year of Passing'],
                                  ['percentageCgpa', 'Percentage / CGPA', 'number'],
                                ].map(([name, label, type = 'text']) => (
                                  <div className="col-md-6" key={name}>
                                    <label className="form-label">{label}</label>
                                    <Field
                                      name={`education.${index}.${name}`}
                                      type={type}
                                      className="form-control"
                                    />
                                  </div>
                                ))}
                                <div className="col-md-6">
                                  <label className="form-label">Certificate</label>
                                  <FileUploadField
                                    file={values.education[index]?.certificateFile ?? null}
                                    emptyLabel="No certificate chosen"
                                    onFileChange={(file) => {
                                      void setFieldValue(`education.${index}.certificateFile`, file);
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </FieldArray>
                  )}

                  {activeTab === 2 && (
                    <div>
                      <div className="emp-section-title">
                        <Briefcase size={16} className="text-primary" />
                        Experience Details
                      </div>
                      <div className="emp-radio-row">
                        {(['Fresher', 'Experienced'] as const).map((type) => (
                          <label key={type} className="form-check">
                            <input
                              type="radio"
                              className="form-check-input"
                              checked={values.experienceType === type}
                              onChange={() => {
                                void setFieldValue('experienceType', type);
                                if (type === 'Fresher') {
                                  void setFieldValue('experience', [
                                    { ...emptyExperience(), isFresher: true },
                                  ]);
                                }
                              }}
                            />
                            <span className="form-check-label">{type}</span>
                          </label>
                        ))}
                      </div>

                      {values.experienceType === 'Experienced' && (
                        <FieldArray name="experience">
                          {({ push, remove }) => (
                            <div>
                              <div className="emp-section-toolbar justify-content-end">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => push(emptyExperience())}
                                >
                                  <Plus size={14} className="me-1" />
                                  Add Previous Experience
                                </button>
                              </div>
                              {values.experience.map((item, index) => (
                                <div className="emp-card-block" key={index}>
                                  <div className="d-flex justify-content-between mb-2">
                                    <strong>Company {index + 1}</strong>
                                    {values.experience.length > 1 && (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() => remove(index)}
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    )}
                                  </div>
                                  <div className="row g-3">
                                    {[
                                      ['previousCompanyName', 'Previous Company Name'],
                                      ['previousDesignation', 'Previous Designation'],
                                      ['previousDepartment', 'Previous Department'],
                                      ['joiningDate', 'Joining Date', 'date'],
                                      ['relievingDate', 'Relieving Date', 'date'],
                                      ['previousSalary', 'Previous Salary', 'number'],
                                      ['lastDrawnSalary', 'Last Drawn Salary', 'number'],
                                      ['previousCompanyHrName', 'Previous Company HR Name'],
                                      ['previousCompanyContact', 'Previous Company Contact'],
                                    ].map(([name, label, type = 'text']) => (
                                      <div className="col-md-6" key={name}>
                                        <label className="form-label">{label}</label>
                                        <Field
                                          name={`experience.${index}.${name}`}
                                          type={type}
                                          className="form-control"
                                          onBlur={() => {
                                            if (name === 'joiningDate' || name === 'relievingDate') {
                                              const total = calcExperience(
                                                name === 'joiningDate'
                                                  ? String(
                                                      (document.activeElement as HTMLInputElement)
                                                        ?.value ?? item.joiningDate
                                                    )
                                                  : item.joiningDate,
                                                name === 'relievingDate'
                                                  ? String(
                                                      (document.activeElement as HTMLInputElement)
                                                        ?.value ?? item.relievingDate
                                                    )
                                                  : item.relievingDate
                                              );
                                              if (total) {
                                                void setFieldValue(
                                                  `experience.${index}.totalExperience`,
                                                  total
                                                );
                                              }
                                            }
                                          }}
                                        />
                                      </div>
                                    ))}
                                    <div className="col-md-6">
                                      <label className="form-label">Employment Type</label>
                                      <Field
                                        as="select"
                                        name={`experience.${index}.employmentType`}
                                        className="form-select"
                                      >
                                        <option value="">Select</option>
                                        <option>Full-Time</option>
                                        <option>Part-Time</option>
                                        <option>Contract</option>
                                      </Field>
                                    </div>
                                    <div className="col-md-6">
                                      <label className="form-label">Total Experience</label>
                                      <Field
                                        name={`experience.${index}.totalExperience`}
                                        className="form-control"
                                        readOnly
                                      />
                                    </div>
                                    <div className="col-12">
                                      <label className="form-label">Reason for Leaving</label>
                                      <Field
                                        as="textarea"
                                        rows={2}
                                        name={`experience.${index}.reasonForLeaving`}
                                        className="form-control"
                                      />
                                    </div>
                                    <div className="col-md-6">
                                      <label className="form-label">Experience Letter</label>
                                      <FileUploadField
                                        file={values.experience[index]?.experienceLetterFile ?? null}
                                        emptyLabel="No letter chosen"
                                        onFileChange={(file) => {
                                          void setFieldValue(
                                            `experience.${index}.experienceLetterFile`,
                                            file
                                          );
                                        }}
                                      />
                                    </div>
                                    <div className="col-md-6">
                                      <label className="form-label">Relieving Letter</label>
                                      <FileUploadField
                                        file={values.experience[index]?.relievingLetterFile ?? null}
                                        emptyLabel="No letter chosen"
                                        onFileChange={(file) => {
                                          void setFieldValue(
                                            `experience.${index}.relievingLetterFile`,
                                            file
                                          );
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </FieldArray>
                      )}
                    </div>
                  )}

                  {activeTab === 3 && (
                    <div>
                      <div className="emp-section-title">
                        <ClipboardList size={16} className="text-primary" />
                        Official Details
                      </div>
                      <div className="row g-3 mb-4">
                        <div className="col-md-6">
                          <label className="form-label">Employee Name</label>
                          <input
                            className="form-control"
                            value={`${values.personal.firstName} ${values.personal.lastName}`.trim()}
                            readOnly
                          />
                        </div>
                        {[
                          ['companyName', 'Company Name'],
                          ['branch', 'Branch'],
                          ['department', 'Department'],
                          ['designation', 'Designation'],
                          ['joiningDate', 'Joining Date', 'date'],
                          ['probationPeriod', 'Probation Period (days)', 'number'],
                          ['confirmationDate', 'Confirmation Date', 'date'],
                          ['workLocation', 'Work Location'],
                          ['shiftName', 'Shift'],
                          ['loginUsername', 'Login Username'],
                          ['loginEmail', 'Login Email', 'email'],
                        ].map(([name, label, type = 'text']) => (
                          <div className="col-md-6" key={name}>
                            <label className="form-label">{label}</label>
                            <Field name={`official.${name}`} type={type} className="form-control" />
                          </div>
                        ))}
                        <div className="col-md-4">
                          <label className="form-label">Employment Type</label>
                          <Field as="select" name="official.employmentType" className="form-select">
                            <option>Full-Time</option>
                            <option>Part-Time</option>
                            <option>Contract</option>
                            <option>Intern</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Weekly Off</label>
                          <Field as="select" name="official.weeklyOff" className="form-select">
                            {['Sunday', 'Saturday', 'Friday', 'Monday'].map((day) => (
                              <option key={day}>{day}</option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Employee Status</label>
                          <Field as="select" name="official.employeeStatus" className="form-select">
                            <option>Active</option>
                            <option>Inactive</option>
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Role / Permissions</label>
                          <Field as="select" name="official.rolePermissions" className="form-select">
                            <option>Employee</option>
                            <option>HR</option>
                            <option>Manager</option>
                            <option>Admin</option>
                          </Field>
                        </div>
                      </div>

                      <div className="emp-section-title">Salary Details</div>
                      <div className="row g-3">
                        {[
                          ['basicSalary', 'Basic Salary'],
                          ['hra', 'HRA'],
                          ['allowances', 'Allowances'],
                          ['pfDeduction', 'PF Deduction'],
                          ['esiDeduction', 'ESI Deduction'],
                          ['otherDeductions', 'Other Deductions'],
                        ].map(([name, label]) => (
                          <div className="col-md-4" key={name}>
                            <label className="form-label">{label}</label>
                            <Field
                              name={`official.${name}`}
                              type="number"
                              className="form-control"
                            />
                          </div>
                        ))}
                        <div className="col-md-4">
                          <label className="form-label">Gross Salary</label>
                          <input className="form-control" value={gross.toFixed(2)} readOnly />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Net Salary</label>
                          <input className="form-control" value={net.toFixed(2)} readOnly />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Salary Payment Mode</label>
                          <Field as="select" name="official.salaryPaymentMode" className="form-select">
                            <option>Bank Transfer</option>
                            <option>Cash</option>
                            <option>Cheque</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Salary Effective Date</label>
                          <Field
                            name="official.salaryEffectiveDate"
                            type="date"
                            className="form-control"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 4 && (
                    <div>
                      <div className="emp-section-title">
                        <IdCard size={16} className="text-primary" />
                        KYC Details
                      </div>
                      <div className="alert alert-light border small">
                        Aadhaar/PAN are stored securely. Values are masked when viewing employee
                        profiles.
                      </div>
                      <div className="row g-3">
                        {[
                          ['aadhaarNumber', 'Aadhaar Number'],
                          ['panNumber', 'PAN Number'],
                          ['voterId', 'Voter ID'],
                          ['passportNumber', 'Passport Number'],
                          ['drivingLicenceNumber', 'Driving Licence Number'],
                          ['kycVerifiedDate', 'KYC Verified Date', 'date'],
                        ].map(([name, label, type = 'text']) => (
                          <div className="col-md-6" key={name}>
                            <label className="form-label">{label}</label>
                            <Field name={`kyc.${name}`} type={type} className="form-control" />
                          </div>
                        ))}
                        <div className="col-md-6">
                          <label className="form-label">Aadhaar Verification Status</label>
                          <Field
                            as="select"
                            name="kyc.aadhaarVerificationStatus"
                            className="form-select"
                          >
                            <option>Pending</option>
                            <option>Verified</option>
                          </Field>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">PAN Verification Status</label>
                          <Field
                            as="select"
                            name="kyc.panVerificationStatus"
                            className="form-select"
                          >
                            <option>Pending</option>
                            <option>Verified</option>
                          </Field>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 5 && (
                    <FieldArray name="documents">
                      {({ push, remove }) => (
                        <div>
                          <div className="emp-section-toolbar">
                            <div className="emp-section-title mb-0">
                              <FileText size={16} className="text-primary" />
                              Documents
                            </div>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => push(emptyDocument('Other Documents'))}
                            >
                              <Plus size={14} className="me-1" />
                              Add Document
                            </button>
                          </div>
                          {values.documents.map((_, index) => (
                            <div className="emp-card-block" key={index}>
                              <div className="d-flex justify-content-between mb-2">
                                <strong>Document {index + 1}</strong>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => remove(index)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                              <div className="row g-3">
                                <div className="col-md-6">
                                  <label className="form-label">Document Name</label>
                                  <Field
                                    name={`documents.${index}.documentName`}
                                    className="form-control"
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label">Document Type</label>
                                  <Field
                                    as="select"
                                    name={`documents.${index}.documentType`}
                                    className="form-select"
                                  >
                                    {[
                                      'Employee Photo',
                                      'Aadhaar Card',
                                      'PAN Card',
                                      'Voter ID',
                                      'Address Proof',
                                      '10th Certificate',
                                      '12th Certificate',
                                      'Degree Certificate',
                                      'Previous Experience Letter',
                                      'Relieving Letter',
                                      'Resume / CV',
                                      'Offer Letter',
                                      'Appointment Letter',
                                      'Employment Agreement',
                                      'Other Documents',
                                    ].map((type) => (
                                      <option key={type}>{type}</option>
                                    ))}
                                  </Field>
                                </div>
                                <div className="col-md-4">
                                  <label className="form-label">Document Number</label>
                                  <Field
                                    name={`documents.${index}.documentNumber`}
                                    className="form-control"
                                  />
                                </div>
                                <div className="col-md-4">
                                  <label className="form-label">Upload Date</label>
                                  <Field
                                    name={`documents.${index}.uploadDate`}
                                    type="date"
                                    className="form-control"
                                  />
                                </div>
                                <div className="col-md-4">
                                  <label className="form-label">Expiry Date</label>
                                  <Field
                                    name={`documents.${index}.expiryDate`}
                                    type="date"
                                    className="form-control"
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label">Verification Status</label>
                                  <Field
                                    as="select"
                                    name={`documents.${index}.verificationStatus`}
                                    className="form-select"
                                  >
                                    <option>Pending</option>
                                    <option>Verified</option>
                                    <option>Rejected</option>
                                  </Field>
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label">Upload File</label>
                                  <FileUploadField
                                    file={values.documents[index]?.file ?? null}
                                    emptyLabel="No file chosen"
                                    onFileChange={(file) => {
                                      void setFieldValue(`documents.${index}.file`, file);
                                    }}
                                  />
                                </div>
                                <div className="col-12">
                                  <label className="form-label">Remarks</label>
                                  <Field
                                    as="textarea"
                                    rows={2}
                                    name={`documents.${index}.remarks`}
                                    className="form-control"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </FieldArray>
                  )}
                  </div>

                  <div className="emp-form-actions">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={activeTab === 0}
                      onClick={() => setActiveTab((tab) => Math.max(0, tab - 1))}
                    >
                      <ArrowLeft size={16} className="me-1" />
                      Previous
                    </button>

                    {activeTab < EMPLOYEE_TABS.length - 1 ? (
                      <button type="button" className="btn btn-primary" onClick={() => void goNext()}>
                        Next
                        <ArrowRight size={16} className="ms-1" />
                      </button>
                    ) : (
                      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                        {isSubmitting ? 'Saving...' : 'Save Employee'}
                      </button>
                    )}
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
