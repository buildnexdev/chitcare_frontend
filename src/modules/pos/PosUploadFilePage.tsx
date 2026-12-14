/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pos upload file page.
 */
import { Form, Formik, Field, type FormikHelpers } from 'formik';
import {
  Building2,
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { fileToBase64, posApi, type PosAgentRecord } from '../../services/posService';
import './pos.css';

const HUB_PATH = '/hub/transactions/pos';
const ALLOWED_EXTENSIONS = ['.json', '.csv', '.txt'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

/*
 * This function is used to define the Values type.
*/
type Values = { branchId: string; agentId: string; file: File | null };

/*
 * This function is used to define the UploadResult type.
*/
type UploadResult = { uploadId: number; fileName: string; filePath: string; size: number; at: string };

/*
 * This function is used to define the extensionOf type.
*/
const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
};

/*
 * This function is used to define the formatBytes type.
*/
const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const schema = Yup.object({
  branchId: Yup.string(),
  agentId: Yup.string(),
  file: Yup.mixed<File>()
    .nullable()
    .test('required', 'Select a POS upload file', (value) => Boolean(value))
    .test(
      'type',
      `Only ${ALLOWED_EXTENSIONS.join(', ')} files are allowed`,
      (value) => !value || ALLOWED_EXTENSIONS.includes(extensionOf(value.name))
    )
    .test('empty', 'The selected file is empty', (value) => !value || value.size > 0)
    .test(
      'size',
      `File must be ${formatBytes(MAX_FILE_BYTES)} or smaller`,
      (value) => !value || value.size <= MAX_FILE_BYTES
    ),
});

const EMPTY: Values = { branchId: '', agentId: '', file: null };

/*
 * This function is used to define the PosUploadFilePage type.
*/
export default function PosUploadFilePage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const agentSeq = useRef(0);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<PosAgentRecord[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((res) => setBranches(res.data))
      .catch(() => setBranches([]));
  }, []);

  const loadAgents = async (branchId: string) => {
    const seq = ++agentSeq.current;
    setAgents([]);
    if (!branchId) {
      setLoadingAgents(false);
      return;
    }
    setLoadingAgents(true);
    try {
      const rows = await posApi.listAgents(Number(branchId));
      if (seq === agentSeq.current) setAgents(rows);
    } catch {
      if (seq === agentSeq.current) setAgents([]);
    } finally {
      if (seq === agentSeq.current) setLoadingAgents(false);
    }
  };

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    const file = values.file;
    if (!file) return;
    try {
      const content = await fileToBase64(file);
      const response = await posApi.uploadData({
        branchId: values.branchId ? Number(values.branchId) : undefined,
        agentId: values.agentId ? Number(values.agentId) : undefined,
        fileName: file.name,
        content,
      });
      setResult({
        uploadId: response.uploadId,
        fileName: response.fileName || file.name,
        filePath: response.filePath,
        size: file.size,
        at: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
      });
      notifySuccess('POS data uploaded successfully.');
      helpers.resetForm({ values: { ...values, file: null } });
      if (inputRef.current) inputRef.current.value = '';
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to upload POS data.');
      helpers.setStatus(message);
      notifyError('Upload failed', message);
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Upload size={18} />}
      title="Upload File (POS)"
      subtitle="Transactions → POS → Upload collected data from the POS device"
      listPath={HUB_PATH}
      listLabel="POS Menu"
    >
      <Formik initialValues={EMPTY} validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, errors, touched, setValues, setFieldValue, setFieldTouched, isSubmitting, status, setStatus }) => {
          const fileError = touched.file && errors.file ? String(errors.file) : null;

          const pickFile = (file: File | null) => {
            setStatus(null);
            void setFieldValue('file', file, true);
            void setFieldTouched('file', true, false);
          };

          const onDrop = (event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            setDragging(false);
            if (isSubmitting) return;
            pickFile(event.dataTransfer.files?.[0] ?? null);
          };

          return (
            <Form noValidate>
              <MasterSection
                icon={<Building2 size={15} />}
                title="Source (optional)"
                hint="Tag the upload with the branch and agent the POS device belongs to."
              >
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6">
                    <ReqLabel htmlFor="branchId">Branch</ReqLabel>
                    <Field
                      as="select"
                      id="branchId"
                      name="branchId"
                      disabled={isSubmitting}
                      className="form-select"
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        const branchId = event.target.value;
                        void setValues((cur) => ({ ...cur, branchId, agentId: '' }));
                        void loadAgents(branchId);
                      }}
                    >
                      <option value="">Not specified</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={String(branch.branchID)}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-12 col-md-6">
                    <ReqLabel htmlFor="agentId">Collection Agent</ReqLabel>
                    <Field
                      as="select"
                      id="agentId"
                      name="agentId"
                      disabled={!values.branchId || loadingAgents || isSubmitting}
                      className="form-select"
                    >
                      <option value="">
                        {!values.branchId ? 'Select branch first' : loadingAgents ? 'Loading agents…' : 'Not specified'}
                      </option>
                      {agents.map((agent) => (
                        <option key={agent.agentId} value={String(agent.agentId)}>
                          {agent.agentName}
                          {agent.agentCode ? ` (${agent.agentCode})` : ''}
                        </option>
                      ))}
                    </Field>
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<UploadCloud size={15} />} title="POS Data File">
                <ReqLabel required htmlFor="pos-file">
                  Upload File
                </ReqLabel>
                <div
                  role="button"
                  tabIndex={isSubmitting ? -1 : 0}
                  aria-label="Choose POS upload file"
                  className={`pos-dropzone${dragging ? ' is-dragging' : ''}${fileError ? ' is-invalid' : ''}${
                    isSubmitting ? ' is-disabled' : ''
                  }`}
                  onClick={() => !isSubmitting && inputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (!isSubmitting && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault();
                      inputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!isSubmitting) setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                >
                  <UploadCloud size={30} className="pos-dropzone-icon" />
                  <span className="pos-dropzone-title">Drop the POS file here or click to browse</span>
                  <span className="pos-dropzone-hint">
                    {ALLOWED_EXTENSIONS.join(', ')} · up to {formatBytes(MAX_FILE_BYTES)}
                  </span>
                </div>
                <input
                  ref={inputRef}
                  id="pos-file"
                  type="file"
                  accept={ALLOWED_EXTENSIONS.join(',')}
                  className="d-none"
                  onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
                />
                {values.file ? (
                  <div className="pos-file-chip">
                    <FileText size={18} className="text-primary" />
                    <span className="pos-file-chip-name" title={values.file.name}>
                      {values.file.name}
                    </span>
                    <span className="pos-file-chip-size">{formatBytes(values.file.size)}</span>
                    <button
                      type="button"
                      className="cg-action-btn is-close"
                      title="Remove file"
                      disabled={isSubmitting}
                      onClick={() => {
                        pickFile(null);
                        if (inputRef.current) inputRef.current.value = '';
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null}
                <MasterFieldError name="file" />
              </MasterSection>

              {result ? (
                <MasterSection icon={<CheckCircle2 size={15} />} title="Last Upload">
                  <div className="alert alert-success py-2 px-3 mb-2 small" role="status">
                    POS data uploaded successfully.
                  </div>
                  <dl className="pos-result">
                    <dt>Upload ID</dt>
                    <dd>{result.uploadId}</dd>
                    <dt>File</dt>
                    <dd>
                      {result.fileName} ({formatBytes(result.size)})
                    </dd>
                    <dt>Stored at</dt>
                    <dd>{result.filePath}</dd>
                    <dt>Uploaded</dt>
                    <dd>{result.at}</dd>
                  </dl>
                </MasterSection>
              ) : null}

              {status ? (
                <div className="sc-section pt-0">
                  <div className="alert alert-danger py-2 mb-0">{status}</div>
                </div>
              ) : null}
              <footer className="sc-actions sc-actions--wrap">
                <button
                  type="button"
                  className="sc-btn sc-btn--ghost"
                  disabled={isSubmitting}
                  onClick={() => navigate(HUB_PATH)}
                >
                  <X size={15} />
                  Close
                </button>
                <button type="submit" className="sc-btn sc-btn--success" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 size={15} className="pos-spin" /> : <Upload size={15} />}
                  {isSubmitting ? 'Uploading…' : 'Upload & Update Data'}
                </button>
              </footer>
            </Form>
          );
        }}
      </Formik>
    </MasterFormShell>
  );
}
