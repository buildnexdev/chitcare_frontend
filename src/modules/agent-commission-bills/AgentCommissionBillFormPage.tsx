import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, Search, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import {
  agentCommissionBillApi,
  buildAgentCommissionBillPayload,
  emptyAgentCommissionBillForm,
  recalcBillTotals,
  recordToAgentCommissionBillForm,
  type AgentCommissionAgentLookup,
  type AgentCommissionBillFormValues,
  type AgentCommissionBillLine,
} from '../../services/agentCommissionBillService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/agents/agent-commission-bill-entry-list';

const money = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
};

export default function AgentCommissionBillFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const billId = id ? Number(id) : null;
  const isEdit = billId !== null && !Number.isNaN(billId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        agentId: Yup.string().required('Agent is required'),
        billingDate: Yup.string().required('Billing date is required'),
        businessFrom: Yup.string().required('Business from is required'),
        businessTo: Yup.string().required('Business to is required'),
        tdsPercent: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('TDS % is required')
          .min(0)
          .required('TDS % is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<AgentCommissionBillFormValues>(
    emptyAgentCommissionBillForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentCommissionAgentLookup[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [retrieveError, setRetrieveError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Agent Commission Bill' : 'Agent Commission Bill Entry';

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadAgents = async (branchId: string, includeStaff: boolean) => {
    if (!branchId) {
      setAgents([]);
      return;
    }
    try {
      const data = await agentCommissionBillApi.agentsLookup(
        Number(branchId),
        includeStaff
      );
      setAgents(data);
    } catch {
      setAgents([]);
    }
  };

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || billId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await agentCommissionBillApi.get(billId);
        if (!cancelled) {
          setInitialValues(recordToAgentCommissionBillForm(record));
          void loadAgents(String(record.branchId), record.includeStaff);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load commission bill.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, billId]);

  const applyAgent = (
    agentId: string,
    agentList: AgentCommissionAgentLookup[],
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const agent = agentList.find((row) => String(row.agentId) === agentId);
    if (!agent) return;
    void setFieldValue('agentName', agent.agentName);
    void setFieldValue('agentPan', agent.agentPan ?? '');
  };

  const toggleLine = (
    index: number,
    values: AgentCommissionBillFormValues,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const lines = values.lines.map((line, lineIndex) =>
      lineIndex === index ? { ...line, selected: !line.selected } : line
    );
    const totals = recalcBillTotals(lines, Number(values.tdsPercent || 0));
    void setFieldValue('lines', totals.lines);
    void setFieldValue('totalBillAmount', totals.totalBillAmount);
    void setFieldValue('tdsAmount', totals.tdsAmount);
    void setFieldValue('finalBillAmount', totals.finalBillAmount);
  };

  const handleRetrieve = async (
    values: AgentCommissionBillFormValues,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setRetrieveError(null);
    if (!values.branchId || !values.agentId || !values.businessFrom || !values.businessTo) {
      setRetrieveError('Branch, agent, and business period are required to retrieve.');
      return;
    }
    try {
      const result = await agentCommissionBillApi.retrieve(
        Number(values.branchId),
        Number(values.agentId),
        values.businessFrom,
        values.businessTo,
        Number(values.tdsPercent || 0),
        values.includeStaff
      );
      const lines = (result.lines ?? []).map((line: AgentCommissionBillLine) => ({
        ...line,
        selected: line.selected !== false,
      }));
      const totals = recalcBillTotals(lines, Number(values.tdsPercent || 0));
      void setFieldValue('lines', totals.lines);
      void setFieldValue('totalBillAmount', totals.totalBillAmount);
      void setFieldValue('tdsAmount', totals.tdsAmount);
      void setFieldValue('finalBillAmount', totals.finalBillAmount);
    } catch (err: unknown) {
      setRetrieveError(getApiMessage(err, 'Unable to retrieve billable lines.'));
    }
  };

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title={title}
        description="Transactions → Agents → Agent Commission Bill Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildAgentCommissionBillPayload(values);
          try {
            if (isEdit && billId) {
              await agentCommissionBillApi.update(billId, payload);
              setSuccessMessage('Agent commission bill updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/agent-commission-bills', payload);
            const envelope = response.data as ApiEnvelope<unknown>;
            setSuccessMessage(
              envelope.message || 'agent commission bill entry is inserted successfully.'
            );
            helpers.resetForm({ values: emptyAgentCommissionBillForm() });
            setAgents([]);
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save commission bill.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}
            {retrieveError ? (
              <div className="alert alert-warning py-2 mb-0">{retrieveError}</div>
            ) : null}

            <div className="member-receipt-panel mb-3">
              <h6 className="member-receipt-panel-title">Bill Header</h6>
              <div className="row g-2">
                <div className="col-12 col-md-4">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Branch
                  </label>
                  <Field
                    as="select"
                    name="branchId"
                    className="form-select form-select-sm"
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      void setFieldValue('branchId', event.target.value);
                      void setFieldValue('agentId', '');
                      void setFieldValue('agentName', '');
                      void setFieldValue('agentPan', '');
                      void loadAgents(event.target.value, values.includeStaff);
                      if (!isEdit && event.target.value) {
                        void agentCommissionBillApi
                          .nextNumber(Number(event.target.value), values.voucherSeries)
                          .then((next) => {
                            void setFieldValue('voucherSeries', next.voucherSeries);
                            void setFieldValue('voucherNo', String(next.voucherNo));
                          })
                          .catch(() => undefined);
                      }
                    }}
                  >
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch.branchID} value={String(branch.branchID)}>
                        {branch.branchName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="branchId" component="div" className="text-danger small" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Agent
                  </label>
                  <Field
                    as="select"
                    name="agentId"
                    className="form-select form-select-sm"
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      void setFieldValue('agentId', event.target.value);
                      applyAgent(event.target.value, agents, setFieldValue);
                    }}
                  >
                    <option value="">Select agent</option>
                    {agents.map((agent) => (
                      <option key={agent.agentId} value={String(agent.agentId)}>
                        {agent.agentName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="agentId" component="div" className="text-danger small" />
                </div>

                <div className="col-12 col-md-4 d-flex align-items-end">
                  <label className="form-check-label small">
                    <Field
                      type="checkbox"
                      name="includeStaff"
                      className="form-check-input me-2"
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        void setFieldValue('includeStaff', event.target.checked);
                        void loadAgents(values.branchId, event.target.checked);
                      }}
                    />
                    Include Staff
                  </label>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label small mb-1">Agent Name</label>
                  <Field name="agentName" className="form-control form-control-sm" readOnly />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small mb-1">Agent PAN</label>
                  <Field name="agentPan" className="form-control form-control-sm" readOnly />
                </div>

                <div className="col-6 col-md-3">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Billing Date
                  </label>
                  <Field type="date" name="billingDate" className="form-control form-control-sm" />
                  <ErrorMessage name="billingDate" component="div" className="text-danger small" />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small mb-1">Voch Series</label>
                  <Field name="voucherSeries" className="form-control form-control-sm" readOnly />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small mb-1">Voch No</label>
                  <Field name="voucherNo" className="form-control form-control-sm" readOnly />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Business From
                  </label>
                  <Field type="date" name="businessFrom" className="form-control form-control-sm" />
                  <ErrorMessage name="businessFrom" component="div" className="text-danger small" />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Business To
                  </label>
                  <Field type="date" name="businessTo" className="form-control form-control-sm" />
                  <ErrorMessage name="businessTo" component="div" className="text-danger small" />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> TDS %
                  </label>
                  <Field
                    name="tdsPercent"
                    className="form-control form-control-sm"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      void setFieldValue('tdsPercent', event.target.value);
                      const totals = recalcBillTotals(
                        values.lines,
                        Number(event.target.value || 0)
                      );
                      void setFieldValue('totalBillAmount', totals.totalBillAmount);
                      void setFieldValue('tdsAmount', totals.tdsAmount);
                      void setFieldValue('finalBillAmount', totals.finalBillAmount);
                    }}
                  />
                  <ErrorMessage name="tdsPercent" component="div" className="text-danger small" />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small mb-1">Total Bill Amount</label>
                  <Field
                    name="totalBillAmount"
                    className="form-control form-control-sm"
                    readOnly
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small mb-1">TDS Amount</label>
                  <Field name="tdsAmount" className="form-control form-control-sm" readOnly />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small mb-1">Final Bill Amount</label>
                  <Field
                    name="finalBillAmount"
                    className="form-control form-control-sm"
                    readOnly
                  />
                </div>
                <div className="col-12 col-md-auto d-flex align-items-end">
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                    onClick={() => void handleRetrieve(values, setFieldValue)}
                  >
                    <Search size={14} />
                    Retrieve
                  </button>
                </div>
              </div>
            </div>

            <div className="member-receipt-panel mb-3">
              <h6 className="member-receipt-panel-title">Commission Lines</h6>
              <div className="table-responsive">
                <table className="table table-sm table-bordered align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: 40 }} />
                      <th>ChitRef</th>
                      <th>Member Name</th>
                      <th>Rect Date</th>
                      <th>Rect Sr-No</th>
                      <th>Mode</th>
                      <th className="text-end">Chit Amt</th>
                      <th>Part</th>
                      <th className="text-end">Amount</th>
                      <th className="text-end">TDS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {values.lines.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="text-center text-muted py-3">
                          Click Retrieve to load billable lines.
                        </td>
                      </tr>
                    ) : (
                      values.lines.map((line, index) => (
                        <tr key={`${line.chitRef ?? ''}-${line.rectSrNo ?? ''}-${index}`}>
                          <td>
                            <input
                              type="checkbox"
                              checked={Boolean(line.selected)}
                              onChange={() => toggleLine(index, values, setFieldValue)}
                              aria-label={`Select line ${index + 1}`}
                            />
                          </td>
                          <td>{line.chitRef || [line.groupCode, line.ticketNumber].filter(Boolean).join(' ') || '—'}</td>
                          <td>{line.memberName || '—'}</td>
                          <td>{line.rectDate || line.receiptDate || '—'}</td>
                          <td>{line.rectSrNo || '—'}</td>
                          <td>{line.mode || '—'}</td>
                          <td className="text-end">{money(line.chitAmt ?? line.chitAmount)}</td>
                          <td>{line.part ?? line.partNo ?? '—'}</td>
                          <td className="text-end">{money(line.amount)}</td>
                          <td className="text-end">{money(line.tds ?? line.tdsAmount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="submit"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
              >
                <Save size={15} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => navigate(LIST_PATH)}
              >
                <X size={15} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              >
                <List size={15} />
                Go To List
              </Link>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}