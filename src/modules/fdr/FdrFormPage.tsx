import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Calendar,
  FileText,
  Hash,
  Landmark,
  Layers3,
  Percent,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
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
import { psoApi, type PsoRecord } from '../../services/psoService';
import '../../styles/employee-form.css';

const LIST_PATH = '/chit-group/fdr-information';

type FormMode = 'create' | 'edit' | 'view';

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

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN');
};

function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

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
    <div className="emp-page">
      <FormPageHeader title={title} />
      <div className="role-table-wrap p-3">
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
              {status && <div className="alert alert-danger py-2">{status}</div>}

              <section className="branch-form-section">
                <FormSectionHint
                  icon={<FileText size={18} />}
                  subtitle="A. Basic details"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">FDR Code</label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Hash size={16} />
                      </span>
                      <Field
                        name="fdrCode"
                        className="form-control"
                        placeholder="Auto-generated on save"
                        disabled
                      />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      FDR Number <span className="req">*</span>
                    </label>
                    <Field
                      name="fdrNumber"
                      className="form-control"
                      placeholder="FDR number"
                      disabled={readOnly}
                    />
                    <FieldError name="fdrNumber" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      FDR Date <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Calendar size={16} />
                      </span>
                      <Field
                        type="date"
                        name="fdrDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <FieldError name="fdrDate" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Chit Group <span className="req">*</span>
                    </label>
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
                    <FieldError name="groupId" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">PSO Number</label>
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
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Branch <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Building2 size={16} />
                      </span>
                      <Field as="select" name="branchId" className="form-select" disabled>
                        <option value="">Auto-filled from group</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <FieldError name="branchId" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Bank Name <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Landmark size={16} />
                      </span>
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
                    </div>
                    {!values.bankId && (
                      <Field
                        name="bankName"
                        className="form-control mt-2"
                        placeholder="Or type bank name"
                        disabled={readOnly}
                      />
                    )}
                    <FieldError name="bankName" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Bank Branch</label>
                    <Field
                      name="bankBranch"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <FormSectionHint
                  icon={<Layers3 size={18} />}
                  subtitle="B. Deposit details"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Depositor Name <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <User size={16} />
                      </span>
                      <Field
                        name="depositorName"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <FieldError name="depositorName" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Deposit Amount <span className="req">*</span>
                    </label>
                    <Field
                      name="depositAmount"
                      type="number"
                      className="form-control"
                      disabled={readOnly}
                    />
                    <FieldError name="depositAmount" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Interest Rate (%) <span className="req">*</span>
                    </label>
                    <div className="input-group branch-input-group">
                      <span className="input-group-text">
                        <Percent size={16} />
                      </span>
                      <Field
                        name="interestRate"
                        type="number"
                        step="0.01"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </div>
                    <FieldError name="interestRate" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Deposit Type <span className="req">*</span>
                    </label>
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
                    <FieldError name="depositType" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Deposit Period (months) <span className="req">*</span>
                    </label>
                    <Field
                      name="depositPeriod"
                      type="number"
                      className="form-control"
                      disabled={readOnly}
                    />
                    <FieldError name="depositPeriod" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Interest Payment Frequency
                    </label>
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
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Deposit Start Date <span className="req">*</span>
                    </label>
                    <Field
                      type="date"
                      name="depositStartDate"
                      className="form-control"
                      disabled={readOnly}
                    />
                    <FieldError name="depositStartDate" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Maturity Date <span className="req">*</span>
                    </label>
                    <Field
                      type="date"
                      name="maturityDate"
                      className="form-control"
                      disabled={readOnly}
                    />
                    <FieldError name="maturityDate" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      Maturity Amount <span className="req">*</span>
                    </label>
                    <Field
                      name="maturityAmount"
                      type="number"
                      className="form-control"
                      disabled={readOnly}
                    />
                    <FieldError name="maturityAmount" />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <FormSectionHint
                  icon={<Landmark size={18} />}
                  subtitle="C. Bank & document details"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Account Number</label>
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
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">IFSC Code</label>
                    <Field name="ifscCode" className="form-control" disabled={readOnly} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Nominee Name</label>
                    <Field
                      name="nomineeName"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">
                      FDR Certificate Number
                    </label>
                    <Field
                      name="fdrCertificateNumber"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label branch-form-label">
                      FDR Document (PDF / Image)
                    </label>
                    {!readOnly && (
                      <input
                        type="file"
                        className="form-control"
                        accept="application/pdf,.pdf,image/*,.png,.jpg,.jpeg,.webp"
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                          const file = event.target.files?.[0] ?? null;
                          void setFieldValue('fdrDocument', file);
                        }}
                      />
                    )}
                    {values.fdrDocument ? (
                      <small className="text-muted d-block mt-1">
                        Selected: {values.fdrDocument.name}
                      </small>
                    ) : null}
                    {record?.documentFileName || existingDocumentUrl ? (
                      <div className="mt-1">
                        <small className="text-muted d-block">
                          Current: {record?.documentFileName || 'Uploaded document'}
                        </small>
                        {existingDocumentUrl ? (
                          <a
                            href={existingDocumentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="small"
                          >
                            Download current document
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Remarks</label>
                    <Field
                      as="textarea"
                      name="remarks"
                      className="form-control"
                      rows={3}
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <FormSectionHint
                  icon={<ShieldCheck size={18} />}
                  subtitle="D. Status details"
                />
                <div className="row g-3">
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">
                      FDR Status <span className="req">*</span>
                    </label>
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
                    <FieldError name="fdrStatus" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">
                      Verification Status <span className="req">*</span>
                    </label>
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
                    <FieldError name="verificationStatus" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Verified By</label>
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
                    {readOnly && record?.verifiedByName ? (
                      <small className="text-muted d-block mt-1">
                        {record.verifiedByName}
                      </small>
                    ) : null}
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Verification Date</label>
                    <Field
                      type="date"
                      name="verificationDate"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </section>

              {history.length > 0 && (
                <section className="branch-form-section mt-4">
                  <FormSectionHint
                    icon={<FileText size={18} />}
                    subtitle="Change history"
                  />
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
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
                            <td>{formatDateTime(item.changedAt)}</td>
                            <td>{item.changeType}</td>
                            <td>{item.fromStatus || '-'}</td>
                            <td>{item.toStatus || '-'}</td>
                            <td>{item.remarks || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <div className="d-flex justify-content-end gap-2 border-top pt-3 mt-3">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(LIST_PATH)}
                >
                  {readOnly ? 'Back' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : 'Save'}
                  </button>
                )}
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}

function FormPageHeader({ title }: { title: string }) {
  return (
    <div className="emp-page-header mb-3">
      <div>
        <Link to={LIST_PATH} className="text-decoration-none small text-muted">
          ← Back to FDR information
        </Link>
        <h2 className="h4 mb-0 mt-1">{title}</h2>
      </div>
    </div>
  );
}

function FormSectionHint({ icon, subtitle }: { icon: ReactNode; subtitle: string }) {
  return (
    <div className="d-flex align-items-center gap-2 mb-3">
      <span className="text-primary">{icon}</span>
      <p className="text-muted small mb-0">{subtitle}</p>
    </div>
  );
}
