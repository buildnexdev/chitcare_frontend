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
  Eye,
  FileText,
  List,
  Loader2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import TxnWhatsAppButton from '../../components/transactions/TxnWhatsAppButton';
import { notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { fileToBase64, posApi, type PosAgentRecord } from '../../services/posService';
import { EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import { SuitFileEntrySide, SuitFileEntryTitle } from '../suiteFileMasters/suitFileEntry';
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
  const { canSave } = useEntryPermission();
  const inputRef = useRef<HTMLInputElement>(null);
  const agentSeq = useRef(0);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<PosAgentRecord[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);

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
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik initialValues={EMPTY} validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, errors, touched, setValues, setFieldValue, setFieldTouched, isSubmitting, status, setStatus }) => {
          const fileError = touched.file && errors.file ? String(errors.file) : null;
          const branchName =
            branches.find((branch) => String(branch.branchID) === values.branchId)?.branchName ?? '';
          const agentName =
            agents.find((agent) => String(agent.agentId) === values.agentId)?.agentName ?? '';

          const pickFile = (file: File | null) => {
            setStatus(null);
            setPreviewText(null);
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
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle icon={<Upload size={18} aria-hidden="true" />} title="POS Update Data" />

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      POS Upload Data
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch">
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isSubmitting}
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
                      </EntryRow>
                      <EntryRow label="Collection Agent">
                        <Field
                          as="select"
                          name="agentId"
                          disabled={!values.branchId || loadingAgents || isSubmitting}
                        >
                          <option value="">
                            {!values.branchId
                              ? 'Select branch first'
                              : loadingAgents
                                ? 'Loading agents…'
                                : 'Not specified'}
                          </option>
                          {agents.map((agent) => (
                            <option key={agent.agentId} value={String(agent.agentId)}>
                              {agent.agentName}
                              {agent.agentCode ? ` (${agent.agentCode})` : ''}
                            </option>
                          ))}
                        </Field>
                      </EntryRow>
                      <EntryRow label="Upload File" required>
                        <div>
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
                                className="cc-upload-btn"
                                disabled={isSubmitting}
                                onClick={() => {
                                  if (previewText !== null) {
                                    setPreviewText(null);
                                    return;
                                  }
                                  void values.file
                                    ?.slice(0, 12000)
                                    .text()
                                    .then((text) => setPreviewText(text || 'This file is empty.'))
                                    .catch(() => setPreviewText('Preview is not available for this file.'));
                                }}
                              >
                                <Eye size={13} />
                                {previewText !== null ? 'Hide' : 'Preview'}
                              </button>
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
                          {previewText !== null ? (
                            <div className="pos-file-preview">
                              <pre>{previewText}</pre>
                            </div>
                          ) : null}
                          <EntryError name="file" />
                        </div>
                      </EntryRow>
                    </div>
                  </section>
                </div>

                <SuitFileEntrySide
                  sections={[
                    {
                      title: 'Upload Information',
                      lines: [
                        ['Branch', branchName],
                        ['Collection Agent', agentName],
                        ['Selected File', values.file?.name ?? ''],
                        ['Upload ID', result ? String(result.uploadId) : ''],
                        ['Stored At', result?.filePath ?? ''],
                        ['Uploaded', result?.at ?? ''],
                      ],
                    },
                  ]}
                >
                  {result ? (
                    <section>
                      <h3 className="cg-entry-section-head">
                        <CheckCircle2 size={15} aria-hidden="true" />
                        Last Upload
                      </h3>
                      <div className="rc-side-card rc-refund-info">
                        <div className="rc-refund-line">
                          <span>File</span>
                          <strong>
                            {result.fileName} ({formatBytes(result.size)})
                          </strong>
                        </div>
                      </div>
                    </section>
                  ) : null}
                </SuitFileEntrySide>
              </div>

              <div className="cg-entry-actions">
                <div className="cg-entry-buttons">
                  {canSave ? (
                  <button type="submit" className="cg-entry-save" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 size={15} className="pos-spin" /> : <Upload size={15} />}
                    {isSubmitting ? 'Uploading…' : 'Upload & Update Data'}
                  </button>
                  ) : null}
                  <TxnWhatsAppButton kind="entry" />
                  <button type="button" className="cg-entry-cancel" onClick={() => navigate(HUB_PATH)}>
                    <X size={15} />
                    Cancel
                  </button>
                  <button type="button" className="cg-entry-list" onClick={() => navigate(HUB_PATH)}>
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
