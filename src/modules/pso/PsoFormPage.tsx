import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Calendar,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Hash,
  IndianRupee,
  Layers3,
  Save,
  Shield,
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
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  buildPsoFormData,
  emptyPsoForm,
  PSO_STATUSES,
  psoApi,
  recordToPsoForm,
  REGISTRAR_OFFICES,
  resolveUploadUrl,
  SECURITY_DEPOSIT_TYPES,
  type PsoFormValues,
  type PsoRecord,
} from '../../services/psoService';
import { IconField } from '../../components/ui';
import '../../styles/employee-form.css';

const LIST_PATH = '/chit-group/pso-information';

type FormMode = 'create' | 'edit' | 'view';

type PsoFormPageProps = {
  mode: FormMode;
  psoId?: number;
};

const schema = Yup.object({
  psoNumber: Yup.string().trim().required('PSO number is required').max(50),
  psoDate: Yup.string().required('PSO date is required'),
  psoValidityDate: Yup.string()
    .required('Validity date is required')
    .test('validity-after-pso', 'Validity date cannot be before PSO date', function (value) {
      const psoDate = this.parent.psoDate as string;
      if (!value || !psoDate) return true;
      return value >= psoDate;
    }),
  registrarOffice: Yup.string().required('Registrar office is required'),
  groupId: Yup.string().required('Chit group is required'),
  branchId: Yup.string().required('Branch is required'),
  chitValue: Yup.number()
    .typeError('Enter chit value')
    .required('Chit value is required')
    .moreThan(0, 'Chit value must be greater than 0'),
  numberOfTickets: Yup.number()
    .typeError('Enter tickets')
    .required('Number of tickets is required')
    .integer('Must be a whole number')
    .moreThan(0, 'Tickets must be greater than 0'),
  chitDuration: Yup.number()
    .typeError('Enter duration')
    .required('Chit duration is required')
    .integer('Must be a whole number')
    .moreThan(0, 'Duration must be greater than 0'),
  numberOfInstallments: Yup.number()
    .typeError('Enter installments')
    .required('Installments are required')
    .integer('Must be a whole number')
    .moreThan(0, 'Installments must be greater than 0'),
  securityDepositAmount: Yup.number()
    .transform((value, original) => (original === '' || original === null ? undefined : value))
    .typeError('Enter a valid amount')
    .nullable()
    .notRequired()
    .min(0, 'Amount cannot be negative'),
  psoStatus: Yup.string().oneOf([...PSO_STATUSES]).required('Status is required'),
});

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

function PsoDocumentField({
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
  const previewLabel = selectedFile?.name || existingFileName || 'PSO document';

  return (
    <div>
      <label className="form-label branch-form-label">PSO Document (PDF)</label>
      {!readOnly ? (
        <input
          type="file"
          className="form-control"
          accept="application/pdf,.pdf"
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
          <iframe
            title={`Preview ${previewLabel}`}
            src={previewUrl}
            className="member-doc-preview-frame"
          />
        </div>
      ) : null}
    </div>
  );
}

export default function PsoFormPage({ mode, psoId }: PsoFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [record, setRecord] = useState<PsoRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);

  const title =
    mode === 'view' ? 'View PSO' : mode === 'edit' ? 'Edit PSO' : 'Add PSO';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !psoId || Number.isNaN(psoId)) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await psoApi.get(psoId);
        if (cancelled) return;
        setRecord(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load PSO record.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [psoId, isEdit]);

  const initialValues = useMemo(
    (): PsoFormValues => (record ? recordToPsoForm(record) : emptyPsoForm()),
    [record]
  );

  const applyGroupDefaults = async (
    groupId: string,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    if (!groupId) {
      await setFieldValue('branchId', '');
      return;
    }

    const listed = groups.find((group) => String(group.groupId) === groupId);
    if (listed) {
      await setFieldValue('branchId', String(listed.branchId));
      if (listed.totalChitValue != null) {
        await setFieldValue('chitValue', String(listed.totalChitValue));
      }
      if (listed.numberOfMembers != null) {
        await setFieldValue('numberOfTickets', String(listed.numberOfMembers));
      }
      if (listed.chitDurationMonths != null) {
        await setFieldValue('chitDuration', String(listed.chitDurationMonths));
        await setFieldValue('numberOfInstallments', String(listed.chitDurationMonths));
      }
    }

    try {
      const detail = await chitGroupApi.get(Number(groupId));
      await setFieldValue('branchId', String(detail.branchId));
      if (detail.financial?.totalChitValue != null) {
        await setFieldValue('chitValue', String(detail.financial.totalChitValue));
      } else if (detail.totalChitValue != null) {
        await setFieldValue('chitValue', String(detail.totalChitValue));
      }
      if (detail.numberOfMembers != null) {
        await setFieldValue('numberOfTickets', String(detail.numberOfMembers));
      }
      const months =
        detail.financial?.chitDurationMonths ?? detail.chitDurationMonths ?? null;
      if (months != null) {
        await setFieldValue('chitDuration', String(months));
        await setFieldValue('numberOfInstallments', String(months));
      }
    } catch {
      // Keep list-level defaults when detail fetch fails.
    }
  };

  if (isEdit && loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted">Loading PSO...</p>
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
              const formData = buildPsoFormData(values);
              if (mode === 'edit' && psoId) {
                await psoApi.update(psoId, formData);
              } else {
                await psoApi.create(formData);
              }
              navigate(LIST_PATH);
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save PSO.'));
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
                  subtitle="PSO registration details"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <IconField icon={Hash} label="PSO Number" required>
                      <Field
                        name="psoNumber"
                        className="form-control"
                        placeholder="PSO number"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="psoNumber" />
                  </div>
                  <div className="col-md-4">
                    <IconField icon={Calendar} label="PSO Date" required>
                      <Field
                        type="date"
                        name="psoDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="psoDate" />
                  </div>
                  <div className="col-md-4">
                    <IconField icon={Calendar} label="PSO Validity Date" required>
                      <Field
                        type="date"
                        name="psoValidityDate"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="psoValidityDate" />
                  </div>
                  <div className="col-md-6">
                    <IconField icon={Building2} label="Registrar Office" required>
                      <Field
                        as="select"
                        name="registrarOffice"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select registrar office</option>
                        {REGISTRAR_OFFICES.map((office) => (
                          <option key={office} value={office}>
                            {office}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="registrarOffice" />
                  </div>
                  <div className="col-md-6">
                    <IconField icon={FileText} label="Application Reference Number">
                      <Field
                        name="applicationReferenceNumber"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <FormSectionHint
                  icon={<Layers3 size={18} />}
                  subtitle="Chit group & sanction values"
                />
                <div className="row g-3">
                  <div className="col-md-6">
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
                  <div className="col-md-6">
                    <IconField icon={Building2} label="Branch" required>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select"
                        disabled
                      >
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
                  <div className="col-md-3">
                    <IconField icon={IndianRupee} label="Chit Value" required>
                      <Field
                        name="chitValue"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="chitValue" />
                  </div>
                  <div className="col-md-3">
                    <IconField icon={Hash} label="Number of Tickets" required>
                      <Field
                        name="numberOfTickets"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="numberOfTickets" />
                  </div>
                  <div className="col-md-3">
                    <IconField icon={Calendar} label="Chit Duration (months)" required>
                      <Field
                        name="chitDuration"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="chitDuration" />
                  </div>
                  <div className="col-md-3">
                    <IconField icon={Layers3} label="Number of Installments" required>
                      <Field
                        name="numberOfInstallments"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="numberOfInstallments" />
                  </div>
                </div>
              </section>

              <section className="branch-form-section mt-4">
                <FormSectionHint
                  icon={<Shield size={18} />}
                  subtitle="Security deposit & document"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <IconField icon={Shield} label="Security Deposit Type">
                      <Field
                        as="select"
                        name="securityDepositType"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select type</option>
                        {SECURITY_DEPOSIT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                  </div>
                  <div className="col-md-4">
                    <IconField icon={IndianRupee} label="Security Deposit Amount">
                      <Field
                        name="securityDepositAmount"
                        type="number"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                    <FieldError name="securityDepositAmount" />
                  </div>
                  <div className="col-md-4">
                    <IconField icon={FileText} label="Security Deposit Reference">
                      <Field
                        name="securityDepositReferenceNumber"
                        className="form-control"
                        disabled={readOnly}
                      />
                    </IconField>
                  </div>
                  <div className="col-md-4">
                    <IconField icon={Shield} label="PSO Status">
                      <Field
                        as="select"
                        name="psoStatus"
                        className="form-select"
                        disabled={readOnly}
                      >
                        {PSO_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Field>
                    </IconField>
                    <FieldError name="psoStatus" />
                  </div>
                  <div className="col-md-8">
                    <PsoDocumentField
                      readOnly={readOnly}
                      selectedFile={values.psoDocument}
                      existingFileName={record?.documentFileName}
                      existingDocumentUrl={existingDocumentUrl}
                      onFileChange={(file) => {
                        void setFieldValue('psoDocument', file);
                      }}
                    />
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
          ← Back to PSO information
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
