/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pos download file page.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  CheckCircle2,
  Download,
  FileBox,
  FileJson,
  FileSpreadsheet,
  FileText,
  FileType,
  Info,
  Loader2,
  NotebookText,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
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
import { posApi, type PosAgentRecord } from '../../services/posService';
import { exportPosFile, POS_FORMATS, posFileName, type PosFileFormat } from './posExport';
import './pos.css';

const HUB_PATH = '/hub/transactions/pos';

const FORMAT_ICONS: Record<PosFileFormat, ReactNode> = {
  json: <FileJson size={18} />,
  excel: <FileSpreadsheet size={18} />,
  csv: <FileText size={18} />,
  pdf: <FileType size={18} />,
  txt: <NotebookText size={18} />,
};

/*
 * This function is used to define the Values type.
*/
type Values = { branchId: string; agentId: string; format: PosFileFormat };

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  agentId: Yup.string().required('Select a collection agent'),
  format: Yup.string()
    .oneOf(POS_FORMATS.map((f) => f.value), 'Select a file format')
    .required('Select a file format'),
});

/*
 * This function is used to define the PosDownloadFilePage type.
*/
export default function PosDownloadFilePage() {
  const navigate = useNavigate();
  const agentSeq = useRef(0);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<PosAgentRecord[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [initialValues, setInitialValues] = useState<Values>({ branchId: '', agentId: '', format: 'json' });
  const [lastDownload, setLastDownload] = useState<{ agent: string; at: string; file: string } | null>(null);

  const loadAgents = useCallback(async (branchId: string) => {
    const seq = ++agentSeq.current;
    setAgents([]);
    if (!branchId) {
      setLoadingAgents(false);
      return [] as PosAgentRecord[];
    }
    setLoadingAgents(true);
    try {
      const rows = await posApi.listAgents(Number(branchId));
      if (seq !== agentSeq.current) return [];
      setAgents(rows);
      return rows;
    } catch (err: unknown) {
      if (seq === agentSeq.current) notifyError('Unable to load agents', getApiMessage(err, 'Unable to load collection agents.'));
      return [];
    } finally {
      if (seq === agentSeq.current) setLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const result = await branchApi.list({ page: 1, pageSize: 200 });
        setBranches(result.data);
        if (result.data.length === 1) {
          const only = String(result.data[0].branchID);
          setInitialValues((cur) => ({ ...cur, branchId: only, agentId: '' }));
          const rows = await loadAgents(only);
          if (rows.length === 1) setInitialValues((cur) => ({ ...cur, branchId: only, agentId: String(rows[0].agentId) }));
        }
      } catch {
        setBranches([]);
      }
    })();
  }, [loadAgents]);

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    try {
      const payload = await posApi.fetchOutstanding(Number(values.branchId), Number(values.agentId));
      const branchName = branches.find((row) => String(row.branchID) === values.branchId)?.branchName ?? '';
      if (!exportPosFile(payload, values.format, branchName)) {
        const message = 'Unable to open the print dialog for the PDF. Please try again.';
        helpers.setStatus(message);
        notifyError('PDF failed', message);
        return;
      }
      const agent = agents.find((row) => String(row.agentId) === values.agentId);
      setLastDownload({
        agent: agent ? agent.agentName : `Agent #${values.agentId}`,
        at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        file: posFileName(values.agentId, values.format),
      });
      notifySuccess(
        values.format === 'pdf'
          ? 'PDF report opened — choose "Save as PDF" in the print dialog.'
          : 'Outstanding file generated and downloaded.'
      );
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to generate POS download file.');
      helpers.setStatus(message);
      notifyError('Download failed', message);
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Download size={18} />}
      title="Download File (POS)"
      subtitle="Transactions → POS → Collection agent wise outstanding file"
      listPath={HUB_PATH}
      listLabel="POS Menu"
    >
      <Formik initialValues={initialValues} enableReinitialize validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, errors, touched, setValues, isSubmitting, status }) => {
          const invalid = (name: keyof Values) => (touched[name] && errors[name] ? ' is-invalid' : '');
          const selectedAgent = agents.find((row) => String(row.agentId) === values.agentId);
          return (
            <Form noValidate>
              <MasterSection
                icon={<UserRound size={15} />}
                title="Collection Agent"
                hint="Choose the branch and the agent whose outstanding list should be loaded on the POS device."
              >
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6">
                    <ReqLabel required htmlFor="branchId">
                      Branch
                    </ReqLabel>
                    <Field
                      as="select"
                      id="branchId"
                      name="branchId"
                      disabled={isSubmitting}
                      className={`form-select${invalid('branchId')}`}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        const branchId = event.target.value;
                        void setValues((cur) => ({ ...cur, branchId, agentId: '' }));
                        setLastDownload(null);
                        void loadAgents(branchId);
                      }}
                    >
                      <option value="">Select branch</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={String(branch.branchID)}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="branchId" />
                  </div>
                  <div className="col-12 col-md-6">
                    <ReqLabel required htmlFor="agentId">
                      Collection Agent
                    </ReqLabel>
                    <Field
                      as="select"
                      id="agentId"
                      name="agentId"
                      disabled={!values.branchId || loadingAgents || isSubmitting}
                      className={`form-select${invalid('agentId')}`}
                    >
                      <option value="">
                        {!values.branchId
                          ? 'Select branch first'
                          : loadingAgents
                            ? 'Loading agents…'
                            : agents.length
                              ? 'Select collection agent'
                              : 'No active agents in this branch'}
                      </option>
                      {agents.map((agent) => (
                        <option key={agent.agentId} value={String(agent.agentId)}>
                          {agent.agentName}
                          {agent.agentCode ? ` (${agent.agentCode})` : ''}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="agentId" />
                  </div>
                </div>
              </MasterSection>

              <MasterSection
                icon={<FileBox size={15} />}
                title="File Format"
                hint="JSON is the format the POS device reads. Use the others for reports, sharing or printing."
              >
                <div className="pos-format-grid" role="radiogroup" aria-label="File format">
                  {POS_FORMATS.map((option) => {
                    const active = values.format === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`pos-format${active ? ' is-active' : ''}${isSubmitting ? ' is-disabled' : ''}`}
                      >
                        <Field type="radio" name="format" value={option.value} disabled={isSubmitting} />
                        <span className={`pos-format-icon pos-format-icon--${option.value}`}>
                          {FORMAT_ICONS[option.value]}
                        </span>
                        <span>
                          <span className="pos-format-label">{option.label}</span>
                          <span className="pos-format-hint">{option.hint}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <MasterFieldError name="format" />
              </MasterSection>

              <MasterSection icon={<FileJson size={15} />} title="What will be included">
                <ul className="pos-info-list">
                  <li>
                    <CheckCircle2 size={15} />
                    <span>
                      Outstanding dues of subscribers assigned to{' '}
                      <strong>{selectedAgent ? selectedAgent.agentName : 'the selected agent'}</strong>.
                    </span>
                  </li>
                  <li>
                    <CheckCircle2 size={15} />
                    <span>Agent code, name, branch and the time the file was generated.</span>
                  </li>
                  <li>
                    <CheckCircle2 size={15} />
                    <span>
                      {values.format === 'pdf' ? 'Printed / saved as ' : 'Saved as '}
                      <code>{posFileName(values.agentId || '<agent>', values.format)}</code>
                      {values.format === 'json'
                        ? ' — copy it to the POS device.'
                        : values.format === 'pdf'
                          ? ' — choose "Save as PDF" in the print dialog.'
                          : ' — for reports and sharing (not loaded on the POS device).'}
                    </span>
                  </li>
                </ul>
                {lastDownload ? (
                  <div className="alert alert-success py-2 px-3 mt-3 mb-0 small d-flex align-items-center gap-2" role="status">
                    <CheckCircle2 size={15} />
                    <span>
                      <code>{lastDownload.file}</code> for <strong>{lastDownload.agent}</strong> generated at {lastDownload.at}.
                    </span>
                  </div>
                ) : (
                  <div className="alert alert-info py-2 px-3 mt-3 mb-0 small d-flex align-items-center gap-2">
                    <Info size={15} />
                    Generating the file does not change any records.
                  </div>
                )}
              </MasterSection>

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
                <button type="submit" className="sc-btn sc-btn--success" disabled={isSubmitting || loadingAgents}>
                  {isSubmitting ? <Loader2 size={15} className="pos-spin" /> : <Download size={15} />}
                  {isSubmitting
                    ? 'Generating…'
                    : `Download ${POS_FORMATS.find((f) => f.value === values.format)?.label ?? ''}`}
                </button>
              </footer>
            </Form>
          );
        }}
      </Formik>
    </MasterFormShell>
  );
}
