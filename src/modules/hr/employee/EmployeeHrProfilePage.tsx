/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee hr profile page.
 */
import {
  ArrowLeft,
  BadgeIndianRupee,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Fingerprint,
  Gift,
  Landmark,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserPen,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FileUploadField, PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { departmentApi, type DepartmentRecord } from '../../../services/departmentService';
import { designationApi, type DesignationRecord } from '../../../services/designationService';
import {
  employeeApi,
  type HrExperienceRow,
  type HrProfile,
  type HrProfileSection,
} from '../../../services/employeeService';
import { resolveUploadUrl } from '../../../services/fdrService';
import { usePermissions } from '../../../permissions/PermissionContext';
import { formatDate, money, ReportCard, ReportStat } from '../../reports/enrollments/reportShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/hr-register.css';
import '../../../styles/hr-profile.css';

const LIST_PATH = '/hr/employee-information';

const TABS = [
  { id: 'experience', label: 'Work Experience', icon: Briefcase },
  { id: 'kyc', label: 'KYC Details', icon: Fingerprint },
  { id: 'bank', label: 'Bank Details', icon: Landmark },
  { id: 'office', label: 'Office Details', icon: Building2 },
  { id: 'payroll', label: 'Payroll Details', icon: BadgeIndianRupee },
  { id: 'benefits', label: 'Benefits & Policies', icon: Gift },
  { id: 'documents', label: 'Documents', icon: FileText },
] as const;

/*
 * This function is used to define the TabId type.
*/
type TabId = (typeof TABS)[number]['id'];

const EMPLOYMENT_TYPES = ['Permanent', 'Probation', 'Contract', 'Temporary', 'Intern', 'Part Time'];
const EMPLOYEE_STATUSES = ['Active', 'On Notice', 'Inactive', 'Resigned', 'Terminated'];
const WEEKLY_OFFS = ['Sunday', 'Saturday', 'Saturday & Sunday', 'Monday', 'Rotational'];
const PAYMENT_MODES = ['Bank Transfer', 'Cheque', 'Cash', 'UPI'];
const ACCOUNT_TYPES = ['Savings', 'Salary', 'Current'];
const PAY_CYCLES = ['Monthly', 'Fortnightly', 'Weekly'];
const VERIFICATION = ['Pending', 'Verified', 'Rejected'];
const BENEFITS = [
  'Medical Insurance',
  'Accident Insurance',
  'Life Insurance',
  'Provident Fund',
  'ESI',
  'Gratuity',
  'Bonus',
  'Leave Encashment',
  'Travel Allowance',
  'Mobile / Internet Allowance',
  'Meal Allowance',
  'Uniform',
];
const POLICIES = [
  'Code of Conduct',
  'Data Privacy & Confidentiality Policy',
  'IT & Acceptable Use Policy',
  'Leave & Attendance Policy',
  'Anti-Harassment (POSH) Policy',
  'Non-Disclosure Agreement',
];
const DOCUMENT_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Passport Size Photo',
  'Bank Passbook / Cancelled Cheque',
  'Educational Certificate',
  'Experience Letter',
  'Relieving Letter',
  'Offer / Appointment Letter',
  'Address Proof',
  'Driving Licence',
  'Passport',
  'Other',
];
const REQUIRED_DOCUMENTS = DOCUMENT_TYPES.slice(0, 5).concat('Offer / Appointment Letter');
const MAX_FILE_BYTES = 8 * 1024 * 1024;

/*
 * This function is used to define the FlatForm type.
*/
type FlatForm = Record<string, string | boolean>;

/*
 * This function is used to define the ExperienceForm type.
*/
type ExperienceForm = { isFresher: boolean; items: Record<string, string>[] };

/*
 * This function is used to define the PolicyAck type.
*/
type PolicyAck = { name: string; acknowledged: boolean; acknowledgedOn: string };

/*
 * This function is used to define the BenefitsForm type.
*/
type BenefitsForm = Record<string, string | boolean | string[] | PolicyAck[]> & {
  benefits: string[];
  policies: PolicyAck[];
};

/*
 * This function is used to define the Forms type.
*/
type Forms = {
  experience: ExperienceForm;
  kyc: FlatForm;
  bank: FlatForm;
  office: FlatForm;
  payroll: FlatForm;
  benefits: BenefitsForm;
};

/*
 * This function is used to define the FlatSection type.
*/
type FlatSection = 'kyc' | 'bank' | 'office' | 'payroll';

/*
 * This function is used to define the s type.
*/
const s = (value: unknown) => (value === null || value === undefined ? '' : String(value));

/*
 * This function is used to define the n type.
*/
const n = (value: unknown) => Number(value) || 0;

/*
 * This function is used to define the today type.
*/
const today = () => new Date().toISOString().slice(0, 10);

const EXPERIENCE_KEYS: (keyof HrExperienceRow)[] = [
  'previousCompanyName',
  'previousDesignation',
  'previousDepartment',
  'employmentType',
  'joiningDate',
  'relievingDate',
  'previousSalary',
  'lastDrawnSalary',
  'totalExperience',
  'reasonForLeaving',
  'previousCompanyHrName',
  'previousCompanyContact',
  'experienceLetterFile',
  'relievingLetterFile',
];

/*
 * This function is used to define the emptyExperience type.
*/
const emptyExperience = () =>
  Object.fromEntries(EXPERIENCE_KEYS.map((key) => [key, ''])) as Record<string, string>;

/*
 * This function is used to define the monthsBetween type.
*/
const monthsBetween = (from: string, to: string) => {
  if (!from || !to || from > to) return 0;
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) months -= 1;
  return Math.max(0, months);
};

/*
 * This function is used to define the durationLabel type.
*/
const durationLabel = (months: number) => {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!years && !rest) return '0 mo';
  return [years ? `${years} yr` : '', rest ? `${rest} mo` : ''].filter(Boolean).join(' ');
};

/*
 * This function is used to define the toForms type.
*/
const toForms = (profile: HrProfile): Forms => {
  const official = profile.official ?? {};
  const kyc = profile.kyc ?? {};
  const bank = profile.bank ?? {};
  const payroll = profile.payroll ?? {};
  const benefits = profile.benefits ?? {};
  const storedPolicies = Array.isArray(benefits.policies) ? (benefits.policies as PolicyAck[]) : [];
  const companies = profile.experience.filter((row) => s(row.previousCompanyName));

  return {
    experience: {
      isFresher: profile.experience.some((row) => Number(row.isFresher) === 1) && companies.length === 0,
      items: companies.map((row) =>
        Object.fromEntries(EXPERIENCE_KEYS.map((key) => [key, s(row[key])]))
      ),
    },
    kyc: {
      panNumber: s(profile.kycValues.panNumber),
      aadhaarNumber: '',
      voterId: s(kyc.voterId),
      passportNumber: s(kyc.passportNumber),
      drivingLicenceNumber: s(kyc.drivingLicenceNumber),
      aadhaarVerificationStatus: s(kyc.aadhaarVerificationStatus) || 'Pending',
      panVerificationStatus: s(kyc.panVerificationStatus) || 'Pending',
      kycVerifiedDate: s(kyc.kycVerifiedDate).slice(0, 10),
    },
    bank: {
      accountHolderName: s(bank.accountHolderName) || s(profile.personal.fullName),
      bankName: s(bank.bankName),
      branchName: s(bank.branchName),
      accountNumber: s(bank.accountNumber),
      confirmAccountNumber: s(bank.accountNumber),
      ifscCode: s(bank.ifscCode),
      accountType: s(bank.accountType) || 'Savings',
      upiId: s(bank.upiId),
      isSalaryAccount: bank.isSalaryAccount !== false,
    },
    office: {
      companyName: s(official.companyName),
      branchID: s(profile.personal.branchID),
      department: s(official.department),
      designation: s(official.designation),
      reportingManagerID: s(official.reportingManagerID),
      employmentType: s(official.employmentType) || 'Permanent',
      joiningDate: s(official.joiningDate),
      probationPeriod: s(official.probationPeriod),
      confirmationDate: s(official.confirmationDate),
      retirementDate: s(official.retirementDate),
      workLocation: s(official.workLocation),
      shiftName: s(official.shiftName),
      weeklyOff: s(official.weeklyOff) || 'Sunday',
      employeeStatus: s(official.employeeStatus) || 'Active',
    },
    payroll: {
      basicSalary: s(official.basicSalary ?? ''),
      hra: s(official.hra ?? ''),
      da: s(payroll.da ?? official.allowances ?? ''),
      otherAllowance: s(payroll.otherAllowance ?? ''),
      pfApplicable: payroll.pfApplicable === true || n(official.pfDeduction) > 0,
      pfDeduction: s(official.pfDeduction ?? ''),
      esiApplicable: payroll.esiApplicable === true || n(official.esiDeduction) > 0,
      esiDeduction: s(official.esiDeduction ?? ''),
      professionalTax: s(payroll.professionalTax ?? ''),
      tds: s(payroll.tds ?? ''),
      otherDeductions: s(payroll.otherDeductions ?? official.otherDeductions ?? ''),
      pfNumber: s(payroll.pfNumber || profile.pfNumber),
      uanNumber: s(payroll.uanNumber),
      esiNumber: s(payroll.esiNumber),
      salaryPaymentMode: s(official.salaryPaymentMode) || 'Bank Transfer',
      salaryEffectiveDate: s(official.salaryEffectiveDate),
      payCycle: s(payroll.payCycle) || 'Monthly',
    },
    benefits: {
      benefits: Array.isArray(benefits.benefits) ? (benefits.benefits as string[]) : [],
      insuranceProvider: s(benefits.insuranceProvider),
      policyNumber: s(benefits.policyNumber),
      sumInsured: s(benefits.sumInsured || ''),
      insuranceValidTill: s(benefits.insuranceValidTill),
      nomineeName: s(benefits.nomineeName),
      nomineeRelation: s(benefits.nomineeRelation),
      casualLeave: s(benefits.casualLeave ?? '12'),
      sickLeave: s(benefits.sickLeave ?? '12'),
      earnedLeave: s(benefits.earnedLeave ?? '15'),
      policies: POLICIES.map((name) => {
        const stored = storedPolicies.find((policy) => policy.name === name);
        return {
          name,
          acknowledged: Boolean(stored?.acknowledged),
          acknowledgedOn: s(stored?.acknowledgedOn),
        };
      }),
      dataConsent: benefits.dataConsent === true,
      remarks: s(benefits.remarks),
    },
  };
};

/*
 * This function is used to define the payrollTotals type.
*/
const payrollTotals = (form: FlatForm) => {
  const gross = n(form.basicSalary) + n(form.hra) + n(form.da) + n(form.otherAllowance);
  const deductions =
    n(form.pfDeduction) + n(form.esiDeduction) + n(form.professionalTax) + n(form.tds) + n(form.otherDeductions);
  return { gross, deductions, net: gross - deductions, ctc: gross * 12 };
};

/*
 * This function is used to define the statusPill type.
*/
const statusPill = (status: string) => (
  <span
    className={`sec-pill ${
      status === 'Verified' || status === 'Active'
        ? 'sec-pill--success'
        : status === 'Rejected' || status === 'Terminated' || status === 'Resigned'
          ? 'sec-pill--danger'
          : status === 'Pending' || status === 'On Notice'
            ? 'sec-pill--warning'
            : 'sec-pill--muted'
    }`}
  >
    {status}
  </span>
);

/*
 * This function is used to define the Field type.
*/
function Field({
  label,
  htmlFor,
  hint,
  required,
  col = 'col-xl-3 col-md-4 col-sm-6',
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  required?: boolean;
  col?: string;
  children: ReactNode;
}) {
  return (
    <div className={col}>
      <label className="form-label" htmlFor={htmlFor}>
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {children}
      {hint ? <div className="form-text">{hint}</div> : null}
    </div>
  );
}

/*
 * This function is used to define the EmployeeHrProfilePage type.
*/
export default function EmployeeHrProfilePage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canSave = can('/hr/employee-information', 'edit');
  const { id } = useParams();
  const userID = Number(id);
  const [profile, setProfile] = useState<HrProfile | null>(null);
  const [forms, setForms] = useState<Forms | null>(null);
  const [baseline, setBaseline] = useState<Forms | null>(null);
  const [tab, setTab] = useState<TabId>('experience');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [designations, setDesignations] = useState<DesignationRecord[]>([]);
  const [upload, setUpload] = useState({ documentType: DOCUMENT_TYPES[0], documentNumber: '', expiryDate: '', remarks: '' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const applyProfile = useCallback((next: HrProfile) => {
    const nextForms = toForms(next);
    setProfile(next);
    setForms(nextForms);
    setBaseline(nextForms);
  }, []);

  const load = useCallback(async () => {
    if (!Number.isInteger(userID) || userID < 1) {
      setError('Invalid employee.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      applyProfile(await employeeApi.hrProfile(userID));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load the employee profile.'));
    } finally {
      setLoading(false);
    }
  }, [applyProfile, userID]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    branchApi
      .list({ page: 1, pageSize: 200 })
      .then((response) => setBranches(response.data ?? []))
      .catch(() => setBranches([]));
    departmentApi
      .list({ page: 1, pageSize: 100, status: 'Active' })
      .then((response) => setDepartments(response.data ?? []))
      .catch(() => setDepartments([]));
    designationApi
      .list({ page: 1, pageSize: 100, status: 'Active' })
      .then((response) => setDesignations(response.data ?? []))
      .catch(() => setDesignations([]));
  }, []);

  const dirty = useMemo(() => {
    const result: Partial<Record<TabId, boolean>> = {};
    if (!forms || !baseline) return result;
    for (const key of Object.keys(forms) as (keyof Forms)[]) {
      result[key] = JSON.stringify(forms[key]) !== JSON.stringify(baseline[key]);
    }
    return result;
  }, [forms, baseline]);

  const complete = useMemo(() => {
    const result: Record<TabId, boolean> = {
      experience: false,
      kyc: false,
      bank: false,
      office: false,
      payroll: false,
      benefits: false,
      documents: false,
    };
    if (!baseline || !profile) return result;
    result.experience = baseline.experience.isFresher || baseline.experience.items.length > 0;
    result.kyc = Boolean(baseline.kyc.panNumber) && profile.kycValues.aadhaarOnFile;
    result.bank = Boolean(baseline.bank.accountNumber && baseline.bank.ifscCode);
    result.office = Boolean(baseline.office.department && baseline.office.designation && baseline.office.joiningDate);
    result.payroll = n(baseline.payroll.basicSalary) > 0;
    result.benefits = Boolean(baseline.benefits.dataConsent);
    result.documents = profile.documents.length > 0;
    return result;
  }, [baseline, profile]);

  const completion = Math.round((Object.values(complete).filter(Boolean).length / TABS.length) * 100);

  const setFlat = (section: FlatSection | 'benefits', key: string, value: string | boolean) =>
    setForms((prev) => (prev ? { ...prev, [section]: { ...prev[section], [key]: value } } : prev));

  const text = (
    section: FlatSection | 'benefits',
    key: string,
    extra: { type?: string; placeholder?: string; upper?: boolean; maxLength?: number; inputMode?: 'numeric' | 'decimal' | 'text' } = {}
  ) => (
    <input
      id={`hrp-${section}-${key}`}
      type={extra.type ?? 'text'}
      className="form-control"
      value={s(forms?.[section][key])}
      placeholder={extra.placeholder}
      maxLength={extra.maxLength}
      inputMode={extra.inputMode}
      min={extra.type === 'number' ? 0 : undefined}
      step={extra.type === 'number' ? '0.01' : undefined}
      onChange={(event) => setFlat(section, key, extra.upper ? event.target.value.toUpperCase() : event.target.value)}
    />
  );

  const select = (section: FlatSection | 'benefits', key: string, options: string[], placeholder?: string) => (
    <select
      id={`hrp-${section}-${key}`}
      className="form-select"
      value={s(forms?.[section][key])}
      onChange={(event) => setFlat(section, key, event.target.value)}
    >
      {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );

  const toggle = (section: FlatSection | 'benefits', key: string, label: string) => (
    <div className="form-check form-switch hrp-switch">
      <input
        id={`hrp-${section}-${key}`}
        className="form-check-input"
        type="checkbox"
        checked={Boolean(forms?.[section][key])}
        onChange={(event) => setFlat(section, key, event.target.checked)}
      />
      <label className="form-check-label" htmlFor={`hrp-${section}-${key}`}>
        {label}
      </label>
    </div>
  );

  const switchTab = (next: TabId) => {
    if (dirty[tab] && !window.confirm('You have unsaved changes on this tab. Leave without saving?')) return;
    if (dirty[tab] && forms && baseline && tab !== 'documents') {
      setForms({ ...forms, [tab]: baseline[tab as keyof Forms] });
    }
    setTab(next);
  };

  const discard = () => {
    if (!forms || !baseline || tab === 'documents') return;
    setForms({ ...forms, [tab]: baseline[tab as keyof Forms] });
  };

  const validate = (section: HrProfileSection, current: Forms): string | null => {
    if (section === 'experience' && !current.experience.isFresher) {
      for (const [index, item] of current.experience.items.entries()) {
        if (!item.previousCompanyName.trim()) return `Experience ${index + 1}: company name is required.`;
        if (item.joiningDate && item.relievingDate && item.joiningDate > item.relievingDate) {
          return `Experience ${index + 1}: relieving date is before joining date.`;
        }
      }
    }
    if (section === 'kyc') {
      const pan = s(current.kyc.panNumber);
      const aadhaar = s(current.kyc.aadhaarNumber).replace(/\D/g, '');
      if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) return 'PAN must look like ABCDE1234F.';
      if (aadhaar && aadhaar.length !== 12) return 'Aadhaar number must be 12 digits.';
      if (current.kyc.aadhaarVerificationStatus === 'Verified' && !aadhaar && !profile?.kycValues.aadhaarOnFile) {
        return 'Enter the Aadhaar number before marking it verified.';
      }
      if (current.kyc.panVerificationStatus === 'Verified' && !pan) return 'Enter the PAN before marking it verified.';
    }
    if (section === 'bank') {
      const account = s(current.bank.accountNumber);
      if (account && !/^\d{6,18}$/.test(account)) return 'Account number must be 6 to 18 digits.';
      if (account !== s(current.bank.confirmAccountNumber)) return 'Account numbers do not match.';
      const ifsc = s(current.bank.ifscCode);
      if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return 'IFSC must look like SBIN0001234.';
      if (account && (!ifsc || !s(current.bank.bankName))) return 'Bank name and IFSC are required with an account number.';
    }
    if (section === 'office') {
      const { joiningDate, confirmationDate, retirementDate } = current.office;
      if (!current.office.department || !current.office.designation) return 'Department and designation are required.';
      if (!joiningDate) return 'Joining date is required.';
      if (confirmationDate && confirmationDate < joiningDate) return 'Confirmation date cannot be before the joining date.';
      if (retirementDate && retirementDate <= joiningDate) return 'Retirement date must be after the joining date.';
    }
    if (section === 'payroll') {
      if (n(current.payroll.basicSalary) <= 0) return 'Basic salary is required.';
      const totals = payrollTotals(current.payroll);
      if (totals.deductions > totals.gross) return 'Total deductions cannot exceed the gross salary.';
    }
    if (section === 'benefits' && current.benefits.benefits.includes('Medical Insurance') && !s(current.benefits.insuranceProvider)) {
      return 'Enter the insurance provider for medical insurance.';
    }
    return null;
  };

  const save = async () => {
    if (!forms || tab === 'documents') return;
    const section = tab as HrProfileSection;
    const problem = validate(section, forms);
    if (problem) {
      showNotification('Check the details', problem, 'warning');
      return;
    }
    setSaving(true);
    try {
      const payload = (section === 'experience' ? forms.experience : forms[section]) as Record<string, unknown>;
      const next = await employeeApi.saveHrSection(userID, section, payload);
      const nextForms = toForms(next);
      setProfile(next);
      setBaseline(nextForms);
      setForms((prev) => (prev ? { ...prev, [section]: nextForms[section] } : nextForms));
      showNotification('Saved', `${TABS.find((item) => item.id === section)?.label} saved.`, 'success');
    } catch (err: unknown) {
      showNotification('Save failed', getApiMessage(err, 'Unable to save these details.'), 'danger');
    } finally {
      setSaving(false);
    }
  };

  const autoStatutory = () => {
    if (!forms) return;
    const payroll = forms.payroll;
    const pfWage = Math.min(n(payroll.basicSalary) + n(payroll.da), 15000);
    const gross = payrollTotals(payroll).gross;
    setForms({
      ...forms,
      payroll: {
        ...payroll,
        pfDeduction: payroll.pfApplicable ? String(Math.round(pfWage * 0.12)) : '0',
        esiDeduction: payroll.esiApplicable && gross <= 21000 ? String(Math.ceil(gross * 0.0075)) : '0',
      },
    });
    if (payroll.esiApplicable && gross > 21000) {
      showNotification('ESI', 'Gross salary is above ₹21,000, so ESI does not apply.', 'info');
    }
  };

  const setExperience = (index: number, key: string, value: string) =>
    setForms((prev) => {
      if (!prev) return prev;
      const items = prev.experience.items.map((item, i) => {
        if (i !== index) return item;
        const next = { ...item, [key]: value };
        if ((key === 'joiningDate' || key === 'relievingDate') && next.joiningDate && next.relievingDate) {
          next.totalExperience = durationLabel(monthsBetween(next.joiningDate, next.relievingDate));
        }
        return next;
      });
      return { ...prev, experience: { ...prev.experience, items } };
    });

  const runUpload = async () => {
    if (!uploadFile) {
      showNotification('Upload', 'Choose a file to upload.', 'warning');
      return;
    }
    if (uploadFile.size > MAX_FILE_BYTES) {
      showNotification('Upload', 'The file is larger than 8 MB.', 'warning');
      return;
    }
    const formData = new FormData();
    formData.append('documentType', upload.documentType);
    formData.append('documentName', upload.documentType);
    formData.append('documentNumber', upload.documentNumber.trim());
    formData.append('expiryDate', upload.expiryDate);
    formData.append('remarks', upload.remarks.trim());
    formData.append('file', uploadFile);
    setUploading(true);
    try {
      const next = await employeeApi.uploadDocument(userID, formData);
      setProfile(next);
      setUpload({ documentType: DOCUMENT_TYPES[0], documentNumber: '', expiryDate: '', remarks: '' });
      setUploadFile(null);
      showNotification('Uploaded', 'Document uploaded.', 'success');
    } catch (err: unknown) {
      showNotification('Upload failed', getApiMessage(err, 'Unable to upload the document.'), 'danger');
    } finally {
      setUploading(false);
    }
  };

  const setDocumentStatus = async (documentId: number, status: string) => {
    try {
      setProfile(await employeeApi.setDocumentStatus(userID, documentId, status));
    } catch (err: unknown) {
      showNotification('Update failed', getApiMessage(err, 'Unable to update the document.'), 'danger');
    }
  };

  const removeDocument = async (documentId: number, name: string) => {
    if (!window.confirm(`Delete "${name}"? The uploaded file will be removed.`)) return;
    try {
      setProfile(await employeeApi.deleteDocument(userID, documentId));
      showNotification('Deleted', 'Document deleted.', 'success');
    } catch (err: unknown) {
      showNotification('Delete failed', getApiMessage(err, 'Unable to delete the document.'), 'danger');
    }
  };

  if (loading || error || !profile || !forms) {
    return (
      <div className="emp-list-page">
        <PageHeader title="Employee HR Profile" icon={UserPen} />
        <ReportCard title="Employee">
          {loading ? (
            <div className="text-center py-5">
              <span className="spinner-border text-primary" aria-label="Loading" />
            </div>
          ) : (
            <div className="alert alert-danger mb-0 d-flex flex-wrap gap-2 align-items-center justify-content-between">
              {error ?? 'Employee not found.'}
              <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(LIST_PATH)}>
                <ArrowLeft size={15} /> Back to list
              </button>
            </div>
          )}
        </ReportCard>
      </div>
    );
  }

  const personal = profile.personal;
  const totals = payrollTotals(forms.payroll);
  const experienceMonths = forms.experience.items.reduce(
    (sum, item) => sum + monthsBetween(item.joiningDate, item.relievingDate),
    0
  );
  const departmentNames = departments.map((item) => item.departmentName);
  if (forms.office.department && !departmentNames.includes(s(forms.office.department))) {
    departmentNames.unshift(s(forms.office.department));
  }
  const designationNames = designations
    .filter((item) => !forms.office.department || !item.departmentName || item.departmentName === forms.office.department)
    .map((item) => item.designationName);
  if (forms.office.designation && !designationNames.includes(s(forms.office.designation))) {
    designationNames.unshift(s(forms.office.designation));
  }
  const uploadedTypes = new Set(profile.documents.map((doc) => doc.documentType ?? doc.documentName));
  const photo = resolveUploadUrl(personal.employeePhoto);
  const currentTab = TABS.find((item) => item.id === tab)!;
  const status = s(profile.official.employeeStatus) || (personal.isActive ? 'Active' : 'Inactive');

  return (
    <div className="emp-list-page hrp-page">
      <PageHeader
        title="Employee HR Profile"
        description="Work experience, KYC, bank, office, payroll, benefits and documents for this employee."
        icon={UserPen}
        actions={
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(LIST_PATH)}>
              <ArrowLeft size={15} />
              Back to List
            </button>
            <button
              type="button"
              className="btn btn-outline-primary rpt-btn"
              onClick={() => navigate(`/masters/staffpage/${userID}/edit`)}
            >
              <UserPen size={15} />
              Personal Details
            </button>
          </div>
        }
      />

      <section className="hrp-hero">
        {photo ? (
          <img className="hrp-photo" src={photo} alt="" />
        ) : (
          <span className="hr-avatar hrp-photo" aria-hidden="true">
            {(personal.fullName ?? 'E').replace(/^(Mr\.|Mrs\.|Ms\.|Dr\.)\s+/i, '').slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="hrp-hero-main">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h2>{personal.fullName || '—'}</h2>
            {statusPill(status)}
          </div>
          <div className="hrp-hero-meta">
            <span className="sec-code">{personal.employeeCode || `ID-${userID}`}</span>
            <span>{[profile.official.designation, profile.official.department].filter(Boolean).join(' · ') || 'Designation not set'}</span>
            <span>{profile.branchName || 'No branch'}</span>
            {personal.phoneNumber ? <span>{personal.phoneNumber}</span> : null}
            {profile.official.joiningDate ? <span>Joined {formatDate(s(profile.official.joiningDate))}</span> : null}
          </div>
        </div>
        <div className="hrp-progress" title={`${completion}% of HR sections completed`}>
          <div className="hrp-progress-head">
            <span>Profile completion</span>
            <strong>{completion}%</strong>
          </div>
          <div className="hrp-progress-bar">
            <span style={{ width: `${completion}%` }} />
          </div>
        </div>
      </section>

      <nav className="hrp-tabs" role="tablist" aria-label="HR profile sections">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`hrp-tab${tab === item.id ? ' is-active' : ''}`}
              onClick={() => (tab === item.id ? undefined : switchTab(item.id))}
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {dirty[item.id] ? (
                <span className="hrp-dot" title="Unsaved changes" />
              ) : complete[item.id] ? (
                <CheckCircle2 size={14} className="hrp-done" aria-label="Completed" />
              ) : (
                <Circle size={14} className="hrp-todo" aria-label="Not completed" />
              )}
            </button>
          );
        })}
      </nav>

      <ReportCard title={currentTab.label} icon={currentTab.icon}>
        {tab === 'experience' ? (
          <>
            <div className="hrp-inline-head">
              {toggleFresher()}
              {!forms.experience.isFresher ? (
                <span className="text-muted small">
                  Total previous experience: <strong>{durationLabel(experienceMonths)}</strong>
                </span>
              ) : null}
            </div>
            {forms.experience.isFresher ? (
              <p className="hrp-empty">Marked as a fresher — no previous employment.</p>
            ) : (
              <>
                {forms.experience.items.length === 0 ? (
                  <p className="hrp-empty">No previous employment added yet.</p>
                ) : null}
                {forms.experience.items.map((item, index) => (
                  <div key={index} className="hrp-repeat">
                    <div className="hrp-repeat-head">
                      <strong>
                        {index + 1}. {item.previousCompanyName || 'New employer'}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-outline-danger sec-icon-btn"
                        title="Remove"
                        aria-label={`Remove experience ${index + 1}`}
                        onClick={() =>
                          setForms({
                            ...forms,
                            experience: {
                              ...forms.experience,
                              items: forms.experience.items.filter((_, i) => i !== index),
                            },
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="row g-3">
                      {(
                        [
                          ['previousCompanyName', 'Company Name', 'text', true],
                          ['previousDesignation', 'Designation', 'text', false],
                          ['previousDepartment', 'Department', 'text', false],
                          ['employmentType', 'Employment Type', 'select', false],
                          ['joiningDate', 'Joining Date', 'date', false],
                          ['relievingDate', 'Relieving Date', 'date', false],
                          ['totalExperience', 'Duration', 'text', false],
                          ['lastDrawnSalary', 'Last Drawn Salary (₹/month)', 'number', false],
                          ['previousCompanyHrName', 'HR / Reference Name', 'text', false],
                          ['previousCompanyContact', 'HR Contact Number', 'tel', false],
                        ] as const
                      ).map(([key, label, type, required]) => (
                        <Field key={key} label={label} htmlFor={`hrp-exp-${index}-${key}`} required={required}>
                          {type === 'select' ? (
                            <select
                              id={`hrp-exp-${index}-${key}`}
                              className="form-select"
                              value={item[key]}
                              onChange={(event) => setExperience(index, key, event.target.value)}
                            >
                              <option value="">Select</option>
                              {EMPLOYMENT_TYPES.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              id={`hrp-exp-${index}-${key}`}
                              type={type}
                              className="form-control"
                              value={item[key]}
                              min={type === 'number' ? 0 : undefined}
                              max={type === 'date' ? today() : undefined}
                              maxLength={type === 'tel' ? 15 : undefined}
                              onChange={(event) => setExperience(index, key, event.target.value)}
                            />
                          )}
                        </Field>
                      ))}
                      <Field label="Reason for Leaving" htmlFor={`hrp-exp-${index}-reason`} col="col-12">
                        <textarea
                          id={`hrp-exp-${index}-reason`}
                          className="form-control"
                          rows={2}
                          value={item.reasonForLeaving}
                          onChange={(event) => setExperience(index, 'reasonForLeaving', event.target.value)}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-outline-primary rpt-btn"
                  onClick={() =>
                    setForms({
                      ...forms,
                      experience: { ...forms.experience, items: [...forms.experience.items, emptyExperience()] },
                    })
                  }
                >
                  <Plus size={15} />
                  Add Previous Employer
                </button>
              </>
            )}
          </>
        ) : null}

        {tab === 'kyc' ? (
          <div className="row g-3">
            <Field label="PAN Number" htmlFor="hrp-kyc-panNumber" hint="Format: ABCDE1234F">
              {text('kyc', 'panNumber', { upper: true, maxLength: 10, placeholder: 'ABCDE1234F' })}
            </Field>
            <Field label="PAN Verification" htmlFor="hrp-kyc-panVerificationStatus">
              {select('kyc', 'panVerificationStatus', VERIFICATION)}
            </Field>
            <Field
              label="Aadhaar Number"
              htmlFor="hrp-kyc-aadhaarNumber"
              hint={
                profile.kycValues.aadhaarOnFile
                  ? `On file: ${s(profile.kyc?.aadhaarNumberMasked)}. Leave blank to keep it.`
                  : '12 digits'
              }
            >
              {text('kyc', 'aadhaarNumber', {
                inputMode: 'numeric',
                maxLength: 14,
                placeholder: profile.kycValues.aadhaarOnFile ? s(profile.kyc?.aadhaarNumberMasked) : '1234 5678 9012',
              })}
            </Field>
            <Field label="Aadhaar Verification" htmlFor="hrp-kyc-aadhaarVerificationStatus">
              {select('kyc', 'aadhaarVerificationStatus', VERIFICATION)}
            </Field>
            <Field label="Voter ID" htmlFor="hrp-kyc-voterId">
              {text('kyc', 'voterId', { upper: true, maxLength: 20 })}
            </Field>
            <Field label="Passport Number" htmlFor="hrp-kyc-passportNumber">
              {text('kyc', 'passportNumber', { upper: true, maxLength: 20 })}
            </Field>
            <Field label="Driving Licence Number" htmlFor="hrp-kyc-drivingLicenceNumber">
              {text('kyc', 'drivingLicenceNumber', { upper: true, maxLength: 20 })}
            </Field>
            <Field label="KYC Verified Date" htmlFor="hrp-kyc-kycVerifiedDate" hint="Defaults to today when verified.">
              {text('kyc', 'kycVerifiedDate', { type: 'date' })}
            </Field>
          </div>
        ) : null}

        {tab === 'bank' ? (
          <div className="row g-3">
            <Field label="Account Holder Name" htmlFor="hrp-bank-accountHolderName" col="col-xl-4 col-md-6">
              {text('bank', 'accountHolderName')}
            </Field>
            <Field label="Bank Name" htmlFor="hrp-bank-bankName" required col="col-xl-4 col-md-6">
              {text('bank', 'bankName', { placeholder: 'State Bank of India' })}
            </Field>
            <Field label="Bank Branch" htmlFor="hrp-bank-branchName" col="col-xl-4 col-md-6">
              {text('bank', 'branchName')}
            </Field>
            <Field label="Account Number" htmlFor="hrp-bank-accountNumber" required col="col-xl-4 col-md-6">
              {text('bank', 'accountNumber', { inputMode: 'numeric', maxLength: 18 })}
            </Field>
            <Field label="Confirm Account Number" htmlFor="hrp-bank-confirmAccountNumber" required col="col-xl-4 col-md-6">
              {text('bank', 'confirmAccountNumber', { inputMode: 'numeric', maxLength: 18 })}
            </Field>
            <Field label="IFSC Code" htmlFor="hrp-bank-ifscCode" required hint="Format: SBIN0001234" col="col-xl-4 col-md-6">
              {text('bank', 'ifscCode', { upper: true, maxLength: 11 })}
            </Field>
            <Field label="Account Type" htmlFor="hrp-bank-accountType" col="col-xl-4 col-md-6">
              {select('bank', 'accountType', ACCOUNT_TYPES)}
            </Field>
            <Field label="UPI ID" htmlFor="hrp-bank-upiId" col="col-xl-4 col-md-6">
              {text('bank', 'upiId', { placeholder: 'name@bank' })}
            </Field>
            <Field label="Salary Credit" col="col-xl-4 col-md-6">
              {toggle('bank', 'isSalaryAccount', 'Credit salary to this account')}
            </Field>
          </div>
        ) : null}

        {tab === 'office' ? (
          <div className="row g-3">
            <Field label="Company / Organisation" htmlFor="hrp-office-companyName">
              {text('office', 'companyName')}
            </Field>
            <Field label="Branch" htmlFor="hrp-office-branchID">
              <select
                id="hrp-office-branchID"
                className="form-select"
                value={s(forms.office.branchID)}
                onChange={(event) => setFlat('office', 'branchID', event.target.value)}
              >
                <option value="">Select branch</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={String(branch.branchID)}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Department" htmlFor="hrp-office-department" required>
              <select
                id="hrp-office-department"
                className="form-select"
                value={s(forms.office.department)}
                onChange={(event) => setFlat('office', 'department', event.target.value)}
              >
                <option value="">Select department</option>
                {departmentNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Designation" htmlFor="hrp-office-designation" required>
              <input
                id="hrp-office-designation"
                className="form-control"
                list="hrp-designation-options"
                value={s(forms.office.designation)}
                placeholder="e.g. Accountant"
                maxLength={150}
                onChange={(event) => setFlat('office', 'designation', event.target.value)}
              />
              <datalist id="hrp-designation-options">
                {designationNames.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </Field>
            <Field label="Reporting Manager" htmlFor="hrp-office-reportingManagerID">
              <select
                id="hrp-office-reportingManagerID"
                className="form-select"
                value={s(forms.office.reportingManagerID)}
                onChange={(event) => setFlat('office', 'reportingManagerID', event.target.value)}
              >
                <option value="">None</option>
                {profile.managers.map((manager) => (
                  <option key={manager.userID} value={String(manager.userID)}>
                    {manager.fullName} {manager.employeeCode ? `(${manager.employeeCode})` : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Employment Type" htmlFor="hrp-office-employmentType">
              {select('office', 'employmentType', EMPLOYMENT_TYPES)}
            </Field>
            <Field label="Employee Status" htmlFor="hrp-office-employeeStatus">
              {select('office', 'employeeStatus', EMPLOYEE_STATUSES)}
            </Field>
            <Field label="Joining Date" htmlFor="hrp-office-joiningDate" required>
              {text('office', 'joiningDate', { type: 'date' })}
            </Field>
            <Field label="Probation (months)" htmlFor="hrp-office-probationPeriod">
              {text('office', 'probationPeriod', { type: 'number', inputMode: 'numeric' })}
            </Field>
            <Field label="Confirmation Date" htmlFor="hrp-office-confirmationDate">
              {text('office', 'confirmationDate', { type: 'date' })}
            </Field>
            <Field label="Retirement Date" htmlFor="hrp-office-retirementDate">
              {text('office', 'retirementDate', { type: 'date' })}
            </Field>
            <Field label="Work Location" htmlFor="hrp-office-workLocation">
              {text('office', 'workLocation')}
            </Field>
            <Field label="Shift" htmlFor="hrp-office-shiftName">
              {text('office', 'shiftName', { placeholder: 'General (9:30 – 6:30)' })}
            </Field>
            <Field label="Weekly Off" htmlFor="hrp-office-weeklyOff">
              {select('office', 'weeklyOff', WEEKLY_OFFS)}
            </Field>
          </div>
        ) : null}

        {tab === 'payroll' ? (
          <>
            <div className="rpt-stats hrp-pay-stats">
              <ReportStat label="Gross / month" value={money(totals.gross)} tone="primary" />
              <ReportStat label="Deductions / month" value={money(totals.deductions)} tone="warning" />
              <ReportStat label="Net Pay / month" value={money(totals.net)} tone="success" />
              <ReportStat label="Annual CTC (gross × 12)" value={money(totals.ctc)} />
            </div>
            <h6 className="rpt-section-title mt-0">Earnings</h6>
            <div className="row g-3">
              <Field label="Basic Salary" htmlFor="hrp-payroll-basicSalary" required>
                {text('payroll', 'basicSalary', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="HRA" htmlFor="hrp-payroll-hra">
                {text('payroll', 'hra', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="DA" htmlFor="hrp-payroll-da">
                {text('payroll', 'da', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="Other Allowances" htmlFor="hrp-payroll-otherAllowance">
                {text('payroll', 'otherAllowance', { type: 'number', inputMode: 'decimal' })}
              </Field>
            </div>
            <div className="hrp-inline-head mt-4">
              <h6 className="rpt-section-title m-0">Deductions</h6>
              <button type="button" className="btn btn-outline-primary btn-sm rpt-btn" onClick={autoStatutory}>
                <Calculator size={14} />
                Auto-calculate PF &amp; ESI
              </button>
            </div>
            <div className="row g-3">
              <Field label="Statutory" col="col-xl-3 col-md-4 col-sm-6">
                {toggle('payroll', 'pfApplicable', 'PF applicable (12%)')}
                {toggle('payroll', 'esiApplicable', 'ESI applicable (0.75%)')}
              </Field>
              <Field label="PF Deduction" htmlFor="hrp-payroll-pfDeduction">
                {text('payroll', 'pfDeduction', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="ESI Deduction" htmlFor="hrp-payroll-esiDeduction">
                {text('payroll', 'esiDeduction', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="Professional Tax" htmlFor="hrp-payroll-professionalTax">
                {text('payroll', 'professionalTax', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="TDS" htmlFor="hrp-payroll-tds">
                {text('payroll', 'tds', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="Other Deductions" htmlFor="hrp-payroll-otherDeductions">
                {text('payroll', 'otherDeductions', { type: 'number', inputMode: 'decimal' })}
              </Field>
            </div>
            <h6 className="rpt-section-title">Statutory Numbers &amp; Payment</h6>
            <div className="row g-3">
              <Field label="PF Number" htmlFor="hrp-payroll-pfNumber">
                {text('payroll', 'pfNumber', { upper: true, maxLength: 30 })}
              </Field>
              <Field label="UAN" htmlFor="hrp-payroll-uanNumber" hint="12 digits">
                {text('payroll', 'uanNumber', { inputMode: 'numeric', maxLength: 12 })}
              </Field>
              <Field label="ESI Number" htmlFor="hrp-payroll-esiNumber">
                {text('payroll', 'esiNumber', { maxLength: 20 })}
              </Field>
              <Field label="Payment Mode" htmlFor="hrp-payroll-salaryPaymentMode">
                {select('payroll', 'salaryPaymentMode', PAYMENT_MODES)}
              </Field>
              <Field label="Pay Cycle" htmlFor="hrp-payroll-payCycle">
                {select('payroll', 'payCycle', PAY_CYCLES)}
              </Field>
              <Field label="Salary Effective From" htmlFor="hrp-payroll-salaryEffectiveDate">
                {text('payroll', 'salaryEffectiveDate', { type: 'date' })}
              </Field>
            </div>
            {forms.payroll.salaryPaymentMode === 'Bank Transfer' && !complete.bank ? (
              <div className="alert alert-warning py-2 mt-3 mb-0">
                Payment mode is Bank Transfer but no bank account is saved yet — fill the Bank Details tab.
              </div>
            ) : null}
          </>
        ) : null}

        {tab === 'benefits' ? (
          <>
            <h6 className="rpt-section-title mt-0">Benefits Enrolled</h6>
            <div className="hrp-check-grid">
              {BENEFITS.map((benefit) => {
                const checked = forms.benefits.benefits.includes(benefit);
                return (
                  <label key={benefit} className={`hrp-check${checked ? ' is-on' : ''}`}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={checked}
                      onChange={(event) =>
                        setForms({
                          ...forms,
                          benefits: {
                            ...forms.benefits,
                            benefits: event.target.checked
                              ? [...forms.benefits.benefits, benefit]
                              : forms.benefits.benefits.filter((item) => item !== benefit),
                          },
                        })
                      }
                    />
                    {benefit}
                  </label>
                );
              })}
            </div>

            <h6 className="rpt-section-title">Insurance &amp; Nominee</h6>
            <div className="row g-3">
              <Field label="Insurance Provider" htmlFor="hrp-benefits-insuranceProvider">
                {text('benefits', 'insuranceProvider')}
              </Field>
              <Field label="Policy Number" htmlFor="hrp-benefits-policyNumber">
                {text('benefits', 'policyNumber', { upper: true })}
              </Field>
              <Field label="Sum Insured (₹)" htmlFor="hrp-benefits-sumInsured">
                {text('benefits', 'sumInsured', { type: 'number', inputMode: 'decimal' })}
              </Field>
              <Field label="Valid Till" htmlFor="hrp-benefits-insuranceValidTill">
                {text('benefits', 'insuranceValidTill', { type: 'date' })}
              </Field>
              <Field label="Nominee Name" htmlFor="hrp-benefits-nomineeName">
                {text('benefits', 'nomineeName')}
              </Field>
              <Field label="Nominee Relationship" htmlFor="hrp-benefits-nomineeRelation">
                {text('benefits', 'nomineeRelation', { placeholder: 'Spouse, Father…' })}
              </Field>
            </div>

            <h6 className="rpt-section-title">Annual Leave Entitlement (days)</h6>
            <div className="row g-3">
              <Field label="Casual Leave" htmlFor="hrp-benefits-casualLeave" col="col-md-4 col-sm-4 col-12">
                {text('benefits', 'casualLeave', { type: 'number', inputMode: 'numeric' })}
              </Field>
              <Field label="Sick Leave" htmlFor="hrp-benefits-sickLeave" col="col-md-4 col-sm-4 col-12">
                {text('benefits', 'sickLeave', { type: 'number', inputMode: 'numeric' })}
              </Field>
              <Field label="Earned Leave" htmlFor="hrp-benefits-earnedLeave" col="col-md-4 col-sm-4 col-12">
                {text('benefits', 'earnedLeave', { type: 'number', inputMode: 'numeric' })}
              </Field>
            </div>

            <h6 className="rpt-section-title">Company Policies Acknowledged</h6>
            <div className="rpt-table-wrap">
              <table className="table rpt-table align-middle">
                <thead>
                  <tr>
                    <th className="is-center">S.No</th>
                  <th>Policy</th>
                    <th className="text-center">Acknowledged</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {forms.benefits.policies.map((policy, index) => (
                    <tr key={policy.name}>
                      <td className="is-center">{index + 1}</td>
                      <td className="fw-semibold">{policy.name}</td>
                      <td className="text-center">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          aria-label={`${policy.name} acknowledged`}
                          checked={policy.acknowledged}
                          onChange={(event) => {
                            const policies = forms.benefits.policies.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    acknowledged: event.target.checked,
                                    acknowledgedOn: event.target.checked ? item.acknowledgedOn || today() : '',
                                  }
                                : item
                            );
                            setForms({ ...forms, benefits: { ...forms.benefits, policies } });
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="date"
                          className="form-control form-control-sm hrp-date-sm"
                          aria-label={`${policy.name} acknowledgement date`}
                          value={policy.acknowledgedOn}
                          disabled={!policy.acknowledged}
                          max={today()}
                          onChange={(event) => {
                            const policies = forms.benefits.policies.map((item, i) =>
                              i === index ? { ...item, acknowledgedOn: event.target.value } : item
                            );
                            setForms({ ...forms, benefits: { ...forms.benefits, policies } });
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="row g-3 mt-1">
              <Field label="Privacy Consent" col="col-12">
                {toggle(
                  'benefits',
                  'dataConsent',
                  'Employee consents to the company storing and processing personal, KYC and bank data for HR and payroll.'
                )}
              </Field>
              <Field label="Remarks" htmlFor="hrp-benefits-remarks" col="col-12">
                <textarea
                  id="hrp-benefits-remarks"
                  className="form-control"
                  rows={2}
                  value={s(forms.benefits.remarks)}
                  onChange={(event) => setFlat('benefits', 'remarks', event.target.value)}
                />
              </Field>
            </div>
          </>
        ) : null}

        {tab === 'documents' ? (
          <>
            <div className="hrp-doc-checklist">
              {REQUIRED_DOCUMENTS.map((name) => (
                <span key={name} className={`hrp-doc-chip${uploadedTypes.has(name) ? ' is-done' : ''}`}>
                  {uploadedTypes.has(name) ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                  {name}
                </span>
              ))}
            </div>

            <div className="hrp-upload">
              <div className="row g-3 align-items-end">
                <Field label="Document Type" htmlFor="hrp-doc-type">
                  <select
                    id="hrp-doc-type"
                    className="form-select"
                    value={upload.documentType}
                    onChange={(event) => setUpload({ ...upload, documentType: event.target.value })}
                  >
                    {DOCUMENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Document Number" htmlFor="hrp-doc-number">
                  <input
                    id="hrp-doc-number"
                    className="form-control"
                    value={upload.documentNumber}
                    maxLength={60}
                    onChange={(event) => setUpload({ ...upload, documentNumber: event.target.value })}
                  />
                </Field>
                <Field label="Expiry Date" htmlFor="hrp-doc-expiry">
                  <input
                    id="hrp-doc-expiry"
                    type="date"
                    className="form-control"
                    value={upload.expiryDate}
                    onChange={(event) => setUpload({ ...upload, expiryDate: event.target.value })}
                  />
                </Field>
                <Field label="File (PDF / image, max 8 MB)" htmlFor="hrp-doc-file" required>
                  <FileUploadField
                    id="hrp-doc-file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    file={uploadFile}
                    emptyLabel="No file chosen"
                    onFileChange={setUploadFile}
                  />
                </Field>
                <Field label="Remarks" htmlFor="hrp-doc-remarks" col="col-xl-9 col-md-8">
                  <input
                    id="hrp-doc-remarks"
                    className="form-control"
                    value={upload.remarks}
                    onChange={(event) => setUpload({ ...upload, remarks: event.target.value })}
                  />
                </Field>
                <div className="col-xl-3 col-md-4">
                  <button
                    type="button"
                    className="btn btn-primary rpt-btn rpt-btn--primary w-100"
                    onClick={runUpload}
                    disabled={uploading}
                  >
                    {uploading ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Upload size={15} />}
                    Upload Document
                  </button>
                </div>
              </div>
            </div>

            <div className="rpt-table-wrap">
              <table className="table rpt-table align-middle text-nowrap">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Document</th>
                    <th>Number</th>
                    <th>Uploaded</th>
                    <th>Expiry</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.documents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-muted py-4">
                        No documents uploaded yet.
                      </td>
                    </tr>
                  ) : (
                    profile.documents.map((doc, index) => {
                      const url = resolveUploadUrl(doc.filePath);
                      const expired = Boolean(doc.expiryDate && doc.expiryDate < today());
                      return (
                        <tr key={doc.userDocumentDetailsID}>
                          <td>{index + 1}</td>
                          <td>
                            <span className="fw-semibold">{doc.documentName}</span>
                            {doc.remarks ? <span className="sec-sub">{doc.remarks}</span> : null}
                          </td>
                          <td>{doc.documentNumber || '—'}</td>
                          <td>{formatDate(doc.uploadDate)}</td>
                          <td className={expired ? 'text-danger fw-semibold' : undefined}>
                            {formatDate(doc.expiryDate)}
                            {expired ? <span className="sec-sub">Expired</span> : null}
                          </td>
                          <td className="text-center">{statusPill(doc.verificationStatus)}</td>
                          <td className="text-center">
                            <div className="sec-row-actions">
                              {url ? (
                                <a
                                  className="btn btn-outline-primary sec-icon-btn"
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Open file"
                                  aria-label={`Open ${doc.documentName}`}
                                >
                                  <ExternalLink size={14} />
                                </a>
                              ) : null}
                              <button
                                type="button"
                                className="btn btn-outline-success sec-icon-btn"
                                title="Mark verified"
                                aria-label={`Verify ${doc.documentName}`}
                                disabled={doc.verificationStatus === 'Verified'}
                                onClick={() => setDocumentStatus(doc.userDocumentDetailsID, 'Verified')}
                              >
                                <ShieldCheck size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-warning sec-icon-btn"
                                title="Mark rejected"
                                aria-label={`Reject ${doc.documentName}`}
                                disabled={doc.verificationStatus === 'Rejected'}
                                onClick={() => setDocumentStatus(doc.userDocumentDetailsID, 'Rejected')}
                              >
                                <XCircle size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger sec-icon-btn"
                                title="Delete"
                                aria-label={`Delete ${doc.documentName}`}
                                onClick={() => removeDocument(doc.userDocumentDetailsID, doc.documentName)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : null}

        {tab !== 'documents' ? (
          <div className="hrp-savebar">
            <span className={dirty[tab] ? 'text-warning fw-semibold' : 'text-muted'}>
              {dirty[tab] ? 'Unsaved changes' : 'All changes saved'}
            </span>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-light rpt-btn" onClick={discard} disabled={!dirty[tab] || saving}>
                Discard
              </button>
              {canSave ? (
              <button
                type="button"
                className="btn btn-primary rpt-btn rpt-btn--primary"
                onClick={save}
                disabled={saving || !dirty[tab]}
              >
                {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Save size={15} />}
                Save {currentTab.label}
              </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </ReportCard>
    </div>
  );

  function toggleFresher() {
    if (!forms) return null;
    return (
      <div className="form-check form-switch hrp-switch m-0">
        <input
          id="hrp-exp-fresher"
          className="form-check-input"
          type="checkbox"
          checked={forms.experience.isFresher}
          onChange={(event) =>
            setForms({ ...forms, experience: { ...forms.experience, isFresher: event.target.checked } })
          }
        />
        <label className="form-check-label" htmlFor="hrp-exp-fresher">
          Fresher (no previous employment)
        </label>
      </div>
    );
  }
}
