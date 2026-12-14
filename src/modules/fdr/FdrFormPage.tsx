/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the fdr form page.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Calendar,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Hash,
  History,
  IndianRupee,
  Landmark,
  Layers3,
  List,
  Percent,
  PiggyBank,
  Save,
  ShieldCheck,
  User,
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
import { accessUserApi, type AccessUserRecord } from '../../services/accessUserService';
import { bankApi, type BankRecord } from '../../services/bankService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  buildFdrFormData,
  DEPOSIT_TYPES,
  emptyFdrForm,
  FDR_STATUSES,
  fdrApi,
  INTEREST_PAYMENT_FREQUENCIES,
  recordToFdrForm,
  resolveUploadUrl,
  VERIFICATION_STATUSES,
  type FdrFormValues,
  type FdrRecord,
} from '../../services/fdrService';
import { getApiMessage } from '../../services/apiEnvelope';
import { psoApi, type PsoRecord } from '../../services/psoService';
import { IconField } from '../../components/ui';
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/*
 * This function is used to define the isImageFile type.
*/
function isImageFile(file: File | null | undefined, fileName?: string | null, url?: string | null) {
  if (file?.type?.startsWith('image/')) return true;
  const name = (file?.name || fileName || url || '').toLowerCase();
  return /\.(png|jpe?g|jfif|webp|gif|bmp)$/i.test(name);
}

/*
 * This function is used to define the isPdfFile type.
*/
function isPdfFile(file: File | null | undefined, fileName?: string | null, url?: string | null) {
  if (file?.type === 'application/pdf') return true;
  const name = (file?.name || fileName || url || '').toLowerCase();
  return name.includes('.pdf');
}

/*
 * This function is used to define the IfscAutoFillField type.
*/
function IfscAutoFillField({
  readOnly,
  value,
  banks,
  setFieldValue,
}: {
  readOnly: boolean;
  value: string;
  banks: BankRecord[];
  setFieldValue: (field: string, value: unknown) => unknown;
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [hint, setHint] = useState('');
  const lastLookupRef = useRef('');

  useEffect(() => {
    const code = value.trim().toUpperCase();
    if (!IFSC_PATTERN.test(code)) {
      setStatus('idle');
      setHint(code.length >= 11 ? 'Enter a valid 11-character IFSC code.' : '');
      return;
    }
    if (code === lastLookupRef.current) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        setStatus('loading');
        setHint('Looking up bank details…');
        try {
          const data = await bankApi.lookupIfsc(code);
          if (cancelled) return;
          lastLookupRef.current = code;

          const exactIfsc = banks.find(
            (bank) => bank.ifscCode?.trim().toUpperCase() === code
          );
          const nameMatch = banks.find(
            (bank) =>
              bank.bankName.trim().toLowerCase() === data.bankName.trim().toLowerCase()
          );
          const matched = exactIfsc || nameMatch;
          if (matched) {
            void setFieldValue('bankId', String(matched.bankId));
          } else {
            void setFieldValue('bankId', '');
          }
          void setFieldValue('bankName', data.bankName || '');
          void setFieldValue('bankBranch', data.branchName || '');
          setStatus('ok');
          setHint(
            [data.bankName, data.branchName].filter(Boolean).join(' · ') ||
              'Bank details filled'
          );
        } catch (err: unknown) {
          if (cancelled) return;
          setStatus('error');
          setHint(getApiMessage(err, 'IFSC not found.'));
        }
      })();
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value, banks, setFieldValue]);

  return (
    <div>
      <IconField icon={Landmark} label="IFSC Code">
        <Field
          name="ifscCode"
          className="form-control text-uppercase"
          disabled={readOnly}
          maxLength={11}
          placeholder="e.g. HDFC0001234"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const next = event.target.value
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '')
              .slice(0, 11);
            if (next !== lastLookupRef.current) {
              lastLookupRef.current = '';
            }
            void setFieldValue('ifscCode', next);
          }}
        />
      </IconField>
      {hint ? (
        <small
          className={`d-block mt-1 ${
            status === 'error'
              ? 'text-danger'
              : status === 'ok'
                ? 'text-success'
                : 'text-muted'
          }`}
        >
          {hint}
        </small>
      ) : null}
    </div>
  );
}

/*
 * This function is used to define the FdrDocumentField type.
*/
function FdrDocumentField({
  readOnly,
  selectedFile,
  existingFileName,
  existingDocumentUrl,
  onFileChange,
}: {
  readOnly: boolean;
  selectedFile: File | null;
  existingFileName?: string | null;
  existingDocumentUrl: string | null;
  onFileChange: (file: File | null) => void;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);

  const selectedPreviewUrl = useMemo(() => {
    if (!selectedFile) return null;
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrl) URL.revokeObjectURL(selectedPreviewUrl);
    };
  }, [selectedPreviewUrl]);

  useEffect(() => {
    setPreviewOpen(false);
  }, [selectedFile, existingDocumentUrl]);

  const previewUrl = selectedPreviewUrl || existingDocumentUrl;
  const previewLabel = selectedFile?.name || existingFileName || 'FDR document';
  const showAsImage = isImageFile(selectedFile, existingFileName, previewUrl);
  const showAsPdf = !showAsImage && isPdfFile(selectedFile, existingFileName, previewUrl);

  return (
    <div>
      <label className="form-label branch-form-label">FDR Document (PDF / Image)</label>
      {!readOnly ? (
        <input
          type="file"
          className="form-control"
          accept="application/pdf,.pdf,image/*,.png,.jpg,.jpeg,.jfif,.webp"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0] ?? null;
            onFileChange(file);
          }}
        />
      ) : null}

      {selectedFile ? (
        <small className="text-muted d-block mt-1">Selected: {selectedFile.name}</small>
      ) : null}

      {existingFileName || existingDocumentUrl ? (
        <small className="text-muted d-block mt-1">
          Current: {existingFileName || 'Uploaded document'}
        </small>
      ) : null}

      {previewUrl ? (
        <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
            onClick={() => setPreviewOpen((open) => !open)}
          >
            {previewOpen ? <EyeOff size={14} /> : <Eye size={14} />}
            {previewOpen ? 'Hide preview' : 'Preview'}
          </button>
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
          >
            <ExternalLink size={14} />
            Open
          </a>
        </div>
      ) : null}

      {previewOpen && previewUrl ? (
        <div className="member-doc-preview mt-3">
          <div className="small text-muted mb-2">{previewLabel}</div>
          {showAsImage ? (
            <img
              src={previewUrl}
              alt={previewLabel}
              className="member-doc-preview-image"
            />
          ) : (
            <iframe
              title={`Preview ${previewLabel}`}
              src={previewUrl}
              className="member-doc-preview-frame"
            />
          )}
          {!showAsImage && !showAsPdf ? (
            <small className="text-muted d-block mt-2">
              Preview may be limited for this file type. Use Open to view it.
            </small>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const LIST_PATH = '/chit-group/fdr-information';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the FdrFormPageProps type.
*/
type FdrFormPageProps = {
  mode: FormMode;
  fdrId?: number;
};

const schema = Yup.object({
  fdrNumber: Yup.string().trim().required('FDR number is required').max(50),
  fdrDate: Yup.string().required('FDR date is required'),
  groupId: Yup.string().required('Chit group is required'),
  branchId: Yup.string().required('Branch is required'),
  bankName: Yup.string().trim().required('Bank name is required'),
  depositorName: Yup.string().trim().required('Depositor name is required').max(150),
  depositAmount: Yup.number()
    .typeError('Enter deposit amount')
    .required('Deposit amount is required')
    .moreThan(0, 'Deposit amount must be greater than 0'),
  interestRate: Yup.number()
    .typeError('Enter interest rate')
    .required('Interest rate is required')
    .min(0, 'Interest rate cannot be negative')
    .max(100, 'Interest rate cannot exceed 100'),
  depositType: Yup.string()
    .oneOf([...DEPOSIT_TYPES], 'Select deposit type')
    .required('Deposit type is required'),
  depositPeriod: Yup.number()
    .typeError('Enter deposit period')
    .required('Deposit period is required')
    .integer('Must be a whole number')
    .moreThan(0, 'Deposit period must be greater than 0'),
  depositStartDate: Yup.string().required('Deposit start date is required'),
  maturityDate: Yup.string()
    .required('Maturity date is required')
    .test(
      'maturity-after-start',
      'Maturity date must be after deposit start date',
      function (value) {
        const start = this.parent.depositStartDate as string;
        if (!value || !start) return true;
        return value > start;
      }
    ),
  maturityAmount: Yup.number()
    .typeError('Enter maturity amount')
    .required('Maturity amount is required')
    .moreThan(0, 'Maturity amount must be greater than 0'),
  fdrStatus: Yup.string().oneOf([...FDR_STATUSES]).required('FDR status is required'),
  verificationStatus: Yup.string()
    .oneOf([...VERIFICATION_STATUSES])
    .required('Verification status is required'),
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
 * This function is used to define the formatDateTime type.
*/
const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN');
};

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
 * This function is used to define the FdrFormPage type.
*/
export default function FdrFormPage({ mode, fdrId }: FdrFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [record, setRecord] = useState<FdrRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [banks, setBanks] = useState<BankRecord[]>([]);
  const [users, setUsers] = useState<AccessUserRecord[]>([]);
  const [psos, setPsos] = useState<PsoRecord[]>([]);
  const [loadingPsos, setLoadingPsos] = useState(false);

  const title =
    mode === 'view' ? 'View FDR' : mode === 'edit' ? 'Edit FDR' : 'Add FDR';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult, bankResult, userResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
        bankApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        accessUserApi.list({ page: 1, pageSize: 200 }),
      ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
      setBanks(bankResult.data);
      setUsers(userResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
      setBanks([]);
      setUsers([]);
    }
  }, []);

  const loadPsosForGroup = useCallback(async (groupId: string) => {
    if (!groupId) {
      setPsos([]);
      return;
    }
    setLoadingPsos(true);
    try {
      const result = await psoApi.list({
        page: 1,
        pageSize: 200,
        groupId: Number(groupId),
        isActive: 1,
      });
      setPsos(result.data);
    } catch {
      setPsos([]);
    } finally {
      setLoadingPsos(false);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !fdrId || Number.isNaN(fdrId)) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await fdrApi.get(fdrId);
        if (cancelled) return;
        setRecord(data);
        await loadPsosForGroup(String(data.groupId));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(apiErrorMessage(err, 'Unable to load FDR record.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fdrId, isEdit, loadPsosForGroup]);

  const initialValues = useMemo(
    (): FdrFormValues => (record ? recordToFdrForm(record) : emptyFdrForm()),
    [record]
  );

  const applyGroupDefaults = async (
    groupId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    await setFieldValue('psoId', '');
    if (!groupId) {
      await setFieldValue('branchId', '');
      setPsos([]);
      return;
    }

    const listed = groups.find((group) => String(group.groupId) === groupId);
    if (listed) {
      await setFieldValue('branchId', String(listed.branchId));
    }

    try {
      const detail = await chitGroupApi.get(Number(groupId));
      await setFieldValue('branchId', String(detail.branchId));
    } catch {
      // Keep list-level branch when detail fetch fails.
    }

    await loadPsosForGroup(groupId);
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading FDR...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <FormPageHeader title={title} />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  const history = record?.history ?? [];
  const existingDocumentUrl = resolveUploadUrl(record?.documentFilePath);
  const accountDisplay =
    record?.accountNumber ||
    record?.accountNumberMasked ||
    initialValues.accountNumber ||
    '';

  return (
    <div className="sc-page">
      <section className="sc-card">
        <FormPageHeader title={title} />
        <Formik
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const formData = buildFdrFormData(values);
              if (mode === 'edit' && fdrId) {
                await fdrApi.update(fdrId, formData);
              } else {
                await fdrApi.create(formData);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(apiErrorMessage(err, 'Unable to save FDR.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => (
            <Form>
              {status && <div className="alert alert-danger py-2 mx-3 mt-3 mb-0">{status}</div>}

              <section className="sc-section">
                <FormSectionHint
                  icon={<FileText size={14} />}
                  subtitle="A. Basic details"
                />
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Hash} label="FDR Code">
                      <Field
                        name="fdrCode"
                        className="form-control"
                        placeholder="Auto-generated on save"
                        disabled
                      />
                    </IconField>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Hash} label="FDR Number" required>
                      <Field
                        name="fdrNumber"
                        className="form-control"
                        placeholder="FDR number"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="fdrNumber" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Calendar} label="FDR Date" required>
                      <Field
                        type="date"
                        name="fdrDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="fdrDate" />
                  </div>
                  <div className="col-12 col-md-6">
                    <IconField icon={Layers3} label="Chit Group" required>
                      <Field
                        as="select"
                        name="groupId"
                        className="form-select"
                        disabled={readOnly}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const next = event.target.value;
                          void setFieldValue('groupId', next);
                          void applyGroupDefaults(next, setFieldValue);
                        }}
                      >
                        <option value="">Select chit group</option>
                        {groups.map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupCode ? `${group.groupCode} — ` : ''}
                            {group.groupName}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="groupId" />
                  </div>
                  <div className="col-12 col-md-6">
                    <IconField icon={FileText} label="PSO Number">
                      <Field
                        as="select"
                        name="psoId"
                        className="form-select"
                        disabled={readOnly || !values.groupId || loadingPsos}
                      >
                        <option value="">
                          {loadingPsos
                            ? 'Loading PSOs...'
                            : values.groupId
                              ? 'Select PSO (optional)'
                              : 'Select chit group first'}
                        </option>
                        {psos.map((pso) => (
                          <option key={pso.psoId} value={String(pso.psoId)}>
                            {pso.psoNumber}
                            {pso.psoStatus ? ` (${pso.psoStatus})` : ''}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Building2} label="Branch" required>
                      <Field as="select" name="branchId" className="form-select" disabled>
                        <option value="">Auto-filled from group</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="branchId" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Landmark} label="Bank Name" required>
                      <Field
                        as="select"
                        name="bankId"
                        className="form-select"
                        disabled={readOnly}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const next = event.target.value;
                          void setFieldValue('bankId', next);
                          const bank = banks.find((item) => String(item.bankId) === next);
                          void setFieldValue('bankName', bank?.bankName ?? '');
                          if (bank?.bankBranchName) {
                            void setFieldValue('bankBranch', bank.bankBranchName);
                          }
                        }}
                      >
                        <option value="">Select bank</option>
                        {banks.map((bank) => (
                          <option key={bank.bankId} value={String(bank.bankId)}>
                            {bank.bankName}
                            {bank.bankShortName ? ` (${bank.bankShortName})` : ''}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    {!values.bankId && (
                      <IconField icon={Landmark} className="mt-2">
                        <Field
                          name="bankName"
                          className="form-control"
                          placeholder="Or type bank name"
                          disabled={readOnly}
                        />
                      </IconField>
                    )}
                    <FieldError name="bankName" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Building2} label="Bank Branch">
                      <Field
                        name="bankBranch"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                  </div>
                </div>
              </section>

              <section className="sc-section">
                <FormSectionHint
                  icon={<Layers3 size={14} />}
                  subtitle="B. Deposit details"
                />
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={User} label="Depositor Name" required>
                      <Field
                        name="depositorName"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="depositorName" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={IndianRupee} label="Deposit Amount" required>
                      <Field
                        name="depositAmount"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="depositAmount" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Percent} label="Interest Rate (%)" required>
                      <Field
                        name="interestRate"
                        type="number"
                        step="0.01"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="interestRate" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Layers3} label="Deposit Type" required>
                      <Field
                        as="select"
                        name="depositType"
                        className="form-select"
                        disabled={readOnly}
                      >
                        {DEPOSIT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="depositType" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Calendar} label="Deposit Period (months)" required>
                      <Field
                        name="depositPeriod"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="depositPeriod" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Calendar} label="Interest Payment Frequency">
                      <Field
                        as="select"
                        name="interestPaymentFrequency"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select frequency</option>
                        {INTEREST_PAYMENT_FREQUENCIES.map((frequency) => (
                          <option key={frequency} value={frequency}>
                            {frequency}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Calendar} label="Deposit Start Date" required>
                      <Field
                        type="date"
                        name="depositStartDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="depositStartDate" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={Calendar} label="Maturity Date" required>
                      <Field
                        type="date"
                        name="maturityDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="maturityDate" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={IndianRupee} label="Maturity Amount" required>
                      <Field
                        name="maturityAmount"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="maturityAmount" />
                  </div>
                </div>
              </section>

              <section className="sc-section">
                <FormSectionHint
                  icon={<Landmark size={14} />}
                  subtitle="C. Bank & document details"
                />
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={CreditCard} label="Account Number">
                      {readOnly ? (
                        <input
                          className="form-control"
                          value={accountDisplay}
                          disabled
                          readOnly
                        />
                      ) : (
                        <Field
                          name="accountNumber"
                          className="form-control"
                          placeholder={
                            record?.accountNumberMasked
                              ? `Current: ${record.accountNumberMasked}`
                              : 'Account number'
                          }
                        />
                      )}
                    </IconField>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IfscAutoFillField
                      readOnly={readOnly}
                      value={values.ifscCode}
                      banks={banks}
                      setFieldValue={setFieldValue}
                    />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={User} label="Nominee Name">
                      <Field
                        name="nomineeName"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-4">
                    <IconField icon={FileText} label="FDR Certificate Number">
                      <Field
                        name="fdrCertificateNumber"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-8">
                    <FdrDocumentField
                      readOnly={readOnly}
                      selectedFile={values.fdrDocument}
                      existingFileName={record?.documentFileName}
                      existingDocumentUrl={existingDocumentUrl}
                      onFileChange={(file) => {
                        void setFieldValue('fdrDocument', file);
                      }}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Remarks</label>
                    <Field
                      as="textarea"
                      name="remarks"
                      className="form-control"
                      rows={2}
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </section>

              <section className="sc-section">
                <FormSectionHint
                  icon={<ShieldCheck size={14} />}
                  subtitle="D. Status details"
                />
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-sm-6 col-lg-3">
                    <IconField icon={ShieldCheck} label="FDR Status" required>
                      <Field
                        as="select"
                        name="fdrStatus"
                        className="form-select"
                        disabled={readOnly}
                      >
                        {FDR_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="fdrStatus" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-3">
                    <IconField icon={ShieldCheck} label="Verification Status" required>
                      <Field
                        as="select"
                        name="verificationStatus"
                        className="form-select"
                        disabled={readOnly}
                      >
                        {VERIFICATION_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="verificationStatus" />
                  </div>
                  <div className="col-12 col-sm-6 col-lg-3">
                    <IconField icon={User} label="Verified By">
                      <Field
                        as="select"
                        name="verifiedBy"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select user</option>
                        {users.map((user) => (
                          <option key={user.userId} value={String(user.userId)}>
                            {user.employeeName || user.username}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    {readOnly && record?.verifiedByName ? (
                      <small className="text-muted d-block mt-1">
                        {record.verifiedByName}
                      </small>
                    ) : null}
                  </div>
                  <div className="col-12 col-sm-6 col-lg-3">
                    <IconField icon={Calendar} label="Verification Date">
                      <Field
                        type="date"
                        name="verificationDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                  </div>
                </div>
              </section>

              {history.length > 0 && (
                <section className="sc-section">
                  <FormSectionHint
                    icon={<History size={14} />}
                    subtitle="Change history"
                  />
                  <div className="sc-table-wrap">
                    <table className="sc-table">
                      <thead>
                        <tr>
                          <th>When</th>
                          <th>Change</th>
                          <th>From</th>
                          <th>To</th>
                          <th>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((item) => (
                          <tr key={item.historyId}>
                            <td data-label="When">{formatDateTime(item.changedAt)}</td>
                            <td data-label="Change">{item.changeType}</td>
                            <td data-label="From">{item.fromStatus || '-'}</td>
                            <td data-label="To">{item.toStatus || '-'}</td>
                            <td data-label="Remarks">{item.remarks || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <footer className="sc-actions">
                <button
                  type="button"
                  className="sc-btn sc-btn--ghost"
                  onClick={() => navigate(LIST_PATH)}
                >
                  <X size={15} />
                  {readOnly ? 'Back' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button type="submit" className="sc-btn sc-btn--success" disabled={isSubmitting}>
                    <Save size={15} />
                    {isSubmitting ? 'Saving...' : 'Save'}
                  </button>
                )}
              </footer>
            </Form>
          )}
        </Formik>
      </section>
    </div>
  );
}

/*
 * This function is used to define the FormPageHeader type.
*/
function FormPageHeader({ title }: { title: string }) {
  return (
    <header className="sc-head">
      <span className="lv-head-icon" aria-hidden="true">
        <PiggyBank size={18} />
      </span>
      <div className="sc-head-text">
        <h1 className="sc-title">{title}</h1>
        <p className="sc-subtitle">Fixed deposit details, bank information and verification status.</p>
      </div>
      <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
        <List size={15} />
        <span>Go To List</span>
      </Link>
    </header>
  );
}

/*
 * This function is used to define the FormSectionHint type.
*/
function FormSectionHint({ icon, subtitle }: { icon: ReactNode; subtitle: string }) {
  return (
    <div className="sc-section-title">
      {icon}
      {subtitle}
    </div>
  );
}
