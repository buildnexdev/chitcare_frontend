/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the fdr form page.
 */
import { Formik, Form, Field } from 'formik';
import {
  Calendar,
  History,
  Info,
  Landmark,
  List,
  Loader2,
  PiggyBank,
  Save,
  ShieldCheck,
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
import { FileUploadField, StatusValue, notifyError, notifySuccess } from '../../components/ui';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import '../../styles/chit-group-entry.css';
import '../../styles/fdr-entry.css';

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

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
    <>
      <Field
        type="text"
        name="ifscCode"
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
      {hint ? (
        <span
          className={`fdr-entry-hint ${
            status === 'error' ? 'is-error' : status === 'ok' ? 'is-ok' : 'is-muted'
          }`}
        >
          {hint}
        </span>
      ) : null}
    </>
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
  existingRemoved,
  onFileChange,
  onRemoveExisting,
}: {
  readOnly: boolean;
  selectedFile: File | null;
  existingFileName?: string | null;
  existingDocumentUrl: string | null;
  existingRemoved: boolean;
  onFileChange: (file: File | null) => void;
  onRemoveExisting: () => void;
}) {
  return (
    <FileUploadField
      accept="application/pdf,.pdf,image/*,.png,.jpg,.jpeg,.jfif,.webp"
      readOnly={readOnly}
      file={selectedFile}
      existingFileName={existingFileName}
      existingUrl={existingDocumentUrl}
      existingRemoved={existingRemoved}
      emptyLabel="No document chosen"
      onFileChange={onFileChange}
      onRemoveExisting={onRemoveExisting}
    />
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

const toDisplayDate = (iso: string) => {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
};

const fromDisplayDate = (text: string) => {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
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

const validationMessage = (errors: Record<string, unknown>) =>
  Object.values(errors)
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .join('. ');

function DateBox({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (iso: string) => void;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(toDisplayDate(value));

  useEffect(() => {
    setText(toDisplayDate(value));
  }, [value]);

  const commit = (next: string) => {
    setText(next);
    const iso = fromDisplayDate(next);
    if (iso || next.trim() === '') onChange(iso);
  };

  return (
    <span className="cg-entry-date">
      <input
        type="text"
        value={text}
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
        value={value}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}

function EntryRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </label>
  );
}

/*
 * This function is used to define the FdrFormPage type.
*/
export default function FdrFormPage({ mode, fdrId }: FdrFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');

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
    mode === 'view' ? 'VIEW FDR' : mode === 'edit' ? 'EDIT FDR' : 'ADD FDR';
  const uniqueCode = useEntryUniqueCode(mode === 'create' ? 'fdr' : undefined, record?.fdrCode);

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
      <div className="cg-entry-page fdr-entry-page">
        <p className="mb-0">Loading FDR...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page fdr-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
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
    <div className="cg-entry-page fdr-entry-page">
      <Formik
        initialValues={initialValues}
        validationSchema={schema}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          try {
            const formData = buildFdrFormData(values);
            if (mode === 'edit' && fdrId) {
              await fdrApi.update(fdrId, formData);
            } else {
              await fdrApi.create(formData);
            }
            notifySuccess('FDR saved successfully.');
            navigate(LIST_PATH);
          } catch (err: unknown) {
            const message = apiErrorMessage(err, 'Unable to save FDR.');
            helpers.setStatus(message);
            notifyError('Save failed', message);
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, errors, submitCount }) => {
          const formError = submitCount > 0 ? validationMessage(errors) : '';
          const alertMessage = formError || status;
          return (
          <Form className="cg-entry-form">
            <div className="entry-titlebar">
              <h2 className="cg-entry-title">
                <span className="cg-entry-title-line" aria-hidden="true" />
                <PiggyBank size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode
                label="FDR Code"
                value={record?.fdrCode || values.fdrCode || uniqueCode.code}
              />
            </div>

            {alertMessage ? <div className="cg-entry-alert">{alertMessage}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <Info size={15} aria-hidden="true" />
                Basic Details
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="FDR Number" required>
                    <Field type="text" name="fdrNumber" placeholder="FDR number" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Chit Group" required>
                    <Field
                      as="select"
                      name="groupId"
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
                  </EntryRow>
                  <EntryRow label="PSO Number">
                    <Field
                      as="select"
                      name="psoId"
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
                  </EntryRow>
                  <EntryRow label="Branch" required>
                    <Field as="select" name="branchId" disabled>
                      <option value="">Auto-filled from group</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={String(branch.branchID)}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="FDR Date" required>
                    <DateBox
                      value={values.fdrDate}
                      disabled={readOnly}
                      onChange={(iso) => {
                        void setFieldValue('fdrDate', iso);
                      }}
                    />
                  </EntryRow>
                  <EntryRow label="Bank Name" required>
                    <Field
                      as="select"
                      name="bankId"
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
                  </EntryRow>
                  {!values.bankId ? (
                    <EntryRow label="Other Bank" required>
                      <Field type="text" name="bankName" placeholder="Type bank name" disabled={readOnly} />
                    </EntryRow>
                  ) : null}
                  <EntryRow label="Bank Branch">
                    <Field type="text" name="bankBranch" disabled={readOnly} />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Info size={15} aria-hidden="true" />
                Deposit Details
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Depositor Name" required>
                    <Field type="text" name="depositorName" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Deposit Amount" required>
                    <Field name="depositAmount" type="text" inputMode="decimal" className="is-amount" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Interest Rate" required>
                    <Field name="interestRate" type="text" inputMode="decimal" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Deposit Type" required>
                    <Field as="select" name="depositType" disabled={readOnly}>
                      {DEPOSIT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Deposit Period" required>
                    <Field name="depositPeriod" type="text" inputMode="numeric" disabled={readOnly} />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Interest Freq.">
                    <Field as="select" name="interestPaymentFrequency" disabled={readOnly}>
                      <option value="">Select frequency</option>
                      {INTEREST_PAYMENT_FREQUENCIES.map((frequency) => (
                        <option key={frequency} value={frequency}>
                          {frequency}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Deposit Start" required>
                    <DateBox
                      value={values.depositStartDate}
                      disabled={readOnly}
                      onChange={(iso) => {
                        void setFieldValue('depositStartDate', iso);
                      }}
                    />
                  </EntryRow>
                  <EntryRow label="Maturity Date" required>
                    <DateBox
                      value={values.maturityDate}
                      disabled={readOnly}
                      onChange={(iso) => {
                        void setFieldValue('maturityDate', iso);
                      }}
                    />
                  </EntryRow>
                  <EntryRow label="Maturity Amount" required>
                    <Field name="maturityAmount" type="text" inputMode="decimal" className="is-amount" disabled={readOnly} />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Landmark size={15} aria-hidden="true" />
                Bank And Document
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Account Number">
                    {readOnly ? (
                      <input type="text" value={accountDisplay} disabled readOnly />
                    ) : (
                      <Field
                        type="text"
                        name="accountNumber"
                        placeholder={
                          record?.accountNumberMasked
                            ? `Current: ${record.accountNumberMasked}`
                            : 'Account number'
                        }
                      />
                    )}
                  </EntryRow>
                  <EntryRow label="IFSC Code">
                    <IfscAutoFillField
                      readOnly={readOnly}
                      value={values.ifscCode}
                      banks={banks}
                      setFieldValue={setFieldValue}
                    />
                  </EntryRow>
                  <EntryRow label="Nominee Name">
                    <Field type="text" name="nomineeName" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Certificate No.">
                    <Field type="text" name="fdrCertificateNumber" disabled={readOnly} />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="FDR Document">
                    <FdrDocumentField
                      readOnly={readOnly}
                      selectedFile={values.fdrDocument}
                      existingFileName={record?.documentFileName}
                      existingDocumentUrl={existingDocumentUrl}
                      existingRemoved={values.removeDocument}
                      onFileChange={(file) => {
                        void setFieldValue('fdrDocument', file);
                        if (file) void setFieldValue('removeDocument', false);
                      }}
                      onRemoveExisting={() => {
                        void setFieldValue('fdrDocument', null);
                        void setFieldValue('removeDocument', true);
                      }}
                    />
                  </EntryRow>
                  <EntryRow label="Remarks">
                    <Field as="textarea" name="remarks" rows={2} disabled={readOnly} />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <ShieldCheck size={15} aria-hidden="true" />
                Status Details
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="FDR Status" required>
                    <Field as="select" name="fdrStatus" disabled={readOnly}>
                      {FDR_STATUSES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Verification" required>
                    <Field as="select" name="verificationStatus" disabled={readOnly}>
                      {VERIFICATION_STATUSES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Verified By">
                    <Field as="select" name="verifiedBy" disabled={readOnly}>
                      <option value="">Select user</option>
                      {users.map((user) => (
                        <option key={user.userId} value={String(user.userId)}>
                          {user.employeeName || user.username}
                        </option>
                      ))}
                    </Field>
                    {readOnly && record?.verifiedByName ? (
                      <span className="fdr-entry-hint is-muted">{record.verifiedByName}</span>
                    ) : null}
                  </EntryRow>
                  <EntryRow label="Verified Date">
                    <DateBox
                      value={values.verificationDate}
                      disabled={readOnly}
                      onChange={(iso) => {
                        void setFieldValue('verificationDate', iso);
                      }}
                    />
                  </EntryRow>
                </div>
              </div>
            </section>

            {history.length > 0 ? (
              <section>
                <h3 className="cg-entry-section-head">
                  <History size={15} aria-hidden="true" />
                  Change History
                </h3>
                <div className="fdr-entry-history">
                  <table>
                    <thead>
                      <tr>
                        <th className="is-center">S.No</th>
                        <th>When</th>
                        <th>Change</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((item, index) => (
                        <tr key={item.historyId}>
                          <td className="is-center">{index + 1}</td>
                          <td>{formatDateTime(item.changedAt)}</td>
                          <td>{item.changeType}</td>
                          <td><StatusValue value={item.fromStatus} /></td>
                          <td><StatusValue value={item.toStatus} /></td>
                          <td>{item.remarks || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            <div className="cg-entry-actions">
              <div className="cg-entry-buttons">
                {!readOnly && canSave ? (
                  <button type="submit" className="cg-entry-save" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 size={14} className="cg-entry-spin" /> : <Save size={14} />}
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
    </div>
  );
}
