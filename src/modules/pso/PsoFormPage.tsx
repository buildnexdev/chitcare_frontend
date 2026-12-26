/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pso form page.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  FileBadge,
  History,
  Info,
  Layers3,
  List,
  Loader2,
  Save,
  Shield,
  X,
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
import { FileUploadField, LoadingSpinner, StatusValue, notifyError, notifySuccess } from '../../components/ui';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { useEntryPermission } from '../../permissions/useEntryPermission';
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
import '../../styles/chit-group-entry.css';
import '../../styles/pso-entry.css';

const LIST_PATH = '/chit-group/pso-information';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the PsoFormPageProps type.
*/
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

/*
 * This function is used to define the formatDateTime type.
*/
const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN');
};

function EntryRow({
  label,
  required,
  children,
  errorName,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  errorName?: string;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">
        {children}
        {errorName ? (
          <span className="pso-entry-error">
            <ErrorMessage name={errorName} />
          </span>
        ) : null}
      </span>
    </label>
  );
}

/*
 * This function is used to define the PsoDocumentField type.
*/
function PsoDocumentField({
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
    <div className="cg-entry-row">
      <span className="cg-entry-label">PSO Document</span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">
        <FileUploadField
          accept="application/pdf,.pdf"
          readOnly={readOnly}
          file={selectedFile}
          existingFileName={existingFileName}
          existingUrl={existingDocumentUrl}
          existingRemoved={existingRemoved}
          emptyLabel="No document chosen"
          onFileChange={onFileChange}
          onRemoveExisting={onRemoveExisting}
        />
      </span>
    </div>
  );
}

/*
 * This function is used to define the PsoFormPage type.
*/
export default function PsoFormPage({ mode, psoId }: PsoFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');

  const [record, setRecord] = useState<PsoRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const uniqueCode = useEntryUniqueCode(mode === 'create' ? 'pso' : undefined, record?.psoNumber);

  const title =
    mode === 'view' ? 'VIEW PSO' : mode === 'edit' ? 'EDIT PSO' : 'ADD PSO';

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

  const initialValues = useMemo((): PsoFormValues => {
    if (record) return recordToPsoForm(record);
    const base = emptyPsoForm();
    if (mode === 'create' && uniqueCode.code) base.psoNumber = uniqueCode.code;
    return base;
  }, [record, mode, uniqueCode.code]);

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
      <div className="cg-entry-page pso-entry-page">
        <LoadingSpinner label="Loading PSO…" size="sm" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page pso-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  const history = record?.history ?? [];
  const existingDocumentUrl = resolveUploadUrl(record?.documentFilePath);

  return (
    <div className="cg-entry-page pso-entry-page">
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
            notifySuccess('PSO saved', 'PSO saved successfully.');
            navigate(LIST_PATH, { replace: true });
          } catch (err: unknown) {
            const message = getApiMessage(err, 'Unable to save PSO.');
            helpers.setStatus(message);
            notifyError('Save failed', message);
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status }) => (
          <Form className="cg-entry-form">
            <div className="entry-titlebar">
              <h2 className="cg-entry-title">
                <span className="cg-entry-title-line" aria-hidden="true" />
                <FileBadge size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode label="PSO Code" value={values.psoNumber || uniqueCode.code} />
            </div>

            {status ? <div className="cg-entry-alert">{status}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <Info size={15} aria-hidden="true" />
                PSO Registration
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="PSO Number" required errorName="psoNumber">
                    <Field name="psoNumber" type="text" disabled={readOnly || mode === 'create'} />
                  </EntryRow>
                  <EntryRow label="PSO Date" required errorName="psoDate">
                    <Field name="psoDate" type="date" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="PSO Validity Date" required errorName="psoValidityDate">
                    <Field name="psoValidityDate" type="date" disabled={readOnly} />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Registrar Office" required errorName="registrarOffice">
                    <Field as="select" name="registrarOffice" disabled={readOnly}>
                      <option value="">Select</option>
                      {REGISTRAR_OFFICES.map((office) => (
                        <option key={office} value={office}>
                          {office}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Application Ref. No.">
                    <Field name="applicationReferenceNumber" type="text" disabled={readOnly} />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Layers3 size={15} aria-hidden="true" />
                Chit Group Information
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Chit Group" required errorName="groupId">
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
                      <option value="">Select</option>
                      {groups.map((group) => (
                        <option key={group.groupId} value={String(group.groupId)}>
                          {group.groupCode ? `${group.groupCode} — ` : ''}
                          {group.groupName}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Branch" required errorName="branchId">
                    <Field as="select" name="branchId" disabled>
                      <option value="">Auto-filled from group</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={String(branch.branchID)}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Chit Value" required errorName="chitValue">
                    <Field name="chitValue" type="text" className="is-amount" disabled={readOnly} />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Number of Tickets" required errorName="numberOfTickets">
                    <Field name="numberOfTickets" type="text" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="Chit Duration" required errorName="chitDuration">
                    <Field name="chitDuration" type="text" disabled={readOnly} />
                  </EntryRow>
                  <EntryRow label="No. of Instalments" required errorName="numberOfInstallments">
                    <Field name="numberOfInstallments" type="text" disabled={readOnly} />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Shield size={15} aria-hidden="true" />
                Security Deposit
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Security Deposit Type">
                    <Field as="select" name="securityDepositType" disabled={readOnly}>
                      <option value="">Select</option>
                      {SECURITY_DEPOSIT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <EntryRow label="Security Deposit Amount" errorName="securityDepositAmount">
                    <Field
                      name="securityDepositAmount"
                      type="text"
                      className="is-amount"
                      disabled={readOnly}
                    />
                  </EntryRow>
                  <EntryRow label="Security Deposit Ref.">
                    <Field name="securityDepositReferenceNumber" type="text" disabled={readOnly} />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="PSO Status" required errorName="psoStatus">
                    <Field as="select" name="psoStatus" disabled={readOnly}>
                      {PSO_STATUSES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Field>
                  </EntryRow>
                  <PsoDocumentField
                    readOnly={readOnly}
                    selectedFile={values.psoDocument}
                    existingFileName={record?.documentFileName}
                    existingDocumentUrl={existingDocumentUrl}
                    existingRemoved={values.removeDocument}
                    onFileChange={(file) => {
                      void setFieldValue('psoDocument', file);
                      if (file) void setFieldValue('removeDocument', false);
                    }}
                    onRemoveExisting={() => {
                      void setFieldValue('psoDocument', null);
                      void setFieldValue('removeDocument', true);
                    }}
                  />
                  <EntryRow label="Remarks">
                    <Field as="textarea" name="remarks" disabled={readOnly} />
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
                <div className="pso-entry-table-wrap">
                  <table className="pso-entry-table">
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
                {readOnly || !canSave ? null : (
                  <button type="submit" className="cg-entry-save" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 size={14} className="cg-entry-spin" /> : <Save size={14} />}
                    {isSubmitting ? 'Saving' : 'Save'}
                  </button>
                )}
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
        )}
      </Formik>
    </div>
  );
}
