/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission bill form page for the agent commission bills.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarRange, Layers, ReceiptText, Search, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  agentCommissionBillApi,
  buildAgentCommissionBillPayload,
  emptyAgentCommissionBillForm,
  recalcBillTotals,
  recalcLineTds,
  recordToAgentCommissionBillForm,
  type AgentCommissionAgentLookup,
  type AgentCommissionBillFormValues,
  type AgentCommissionBillLine,
} from '../../services/agentCommissionBillService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/member-receipt.css';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/agents/agent-commission-bill-entry-list';
const PERCENT_RE = /^\d{1,3}(\.\d{1,2})?$/;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the notFuture type.
*/
const notFuture = (label: string) =>
  Yup.string()
    .required(`${label} is required`)
    .test('not-future', `${label} cannot be in the future`, (value) =>
      !value ? true : value <= todayIso()
    );

const clearedLines: Partial<AgentCommissionBillFormValues> = {
  lines: [],
  totalBillAmount: '0',
  tdsAmount: '0',
  finalBillAmount: '0',
};

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  agentId: Yup.string().required('Agent is required'),
  voucherSeries: Yup.string()
    .trim()
    .max(10, 'Max 10 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  voucherNo: Yup.string()
    .trim()
    .max(10, 'Max 10 digits')
    .matches(/^\d*$/, 'Voucher number must be digits only'),
  billingDate: notFuture('Billing date'),
  businessFrom: notFuture('Business from'),
  businessTo: notFuture('Business to')
    .test('after-from', 'Business to cannot be before business from', function (value) {
      const from = this.parent.businessFrom as string;
      return !value || !from || value >= from;
    })
    .test('before-billing', 'Business to cannot be after the billing date', function (value) {
      const billing = this.parent.billingDate as string;
      return !value || !billing || value <= billing;
    }),
  tdsPercent: Yup.string()
    .trim()
    .required('TDS % is required')
    .matches(PERCENT_RE, 'Enter a valid percentage (max 2 decimals)')
    .test('max-100', 'TDS % cannot exceed 100', (value) => num(value) <= 100),
  totalBillAmount: moneyField('Bill amount').test(
    'gt0',
    'Bill amount must be greater than 0',
    (value) => num(value) > 0
  ),
  lines: Yup.array().test('any-selected', 'Retrieve and select at least one commission line', (lines) =>
    Boolean(lines?.some((line) => (line as AgentCommissionBillLine).selected))
  ),
});

/*
 * This function is used to define the lineRef type.
*/
const lineRef = (line: AgentCommissionBillLine) =>
  line.chitRef || [line.groupCode, line.ticketNumber].filter(Boolean).join(' ') || '—';

/*
 * This function is used to define the AgentCommissionBillFormPage type.
*/
export default function AgentCommissionBillFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const billId = id ? Number(id) : null;
  const isEdit = billId !== null && !Number.isNaN(billId);

  const [initialValues, setInitialValues] = useState<AgentCommissionBillFormValues>(
    emptyAgentCommissionBillForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentCommissionAgentLookup[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [retrieving, setRetrieving] = useState(false);
  const [retrieveError, setRetrieveError] = useState<string | null>(null);
  const [retrieveInfo, setRetrieveInfo] = useState<string | null>(null);

  const loadAgents = useCallback(async (branchId: string, includeStaff: boolean) => {
    if (!branchId) {
      setAgents([]);
      return [] as AgentCommissionAgentLookup[];
    }
    setLoadingAgents(true);
    try {
      const data = await agentCommissionBillApi.agentsLookup(Number(branchId), includeStaff);
      setAgents(data);
      return data;
    } catch {
      setAgents([]);
      return [] as AgentCommissionAgentLookup[];
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then(async (result) => {
        setBranches(result.data);
        if (isEdit || result.data.length !== 1) return;
        const only = String(result.data[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
        void loadAgents(only, false);
        try {
          const next = await agentCommissionBillApi.nextNumber(Number(only));
          setInitialValues((current) => ({
            ...current,
            voucherSeries: next.voucherSeries || current.voucherSeries,
            voucherNo: String(next.voucherNo),
          }));
        } catch {
          // Voucher number is assigned by the server when left blank.
        }
      })
      .catch(() => setBranches([]));
  }, [isEdit, loadAgents]);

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
        if (cancelled) return;
        setInitialValues(recordToAgentCommissionBillForm(record));
        void loadAgents(String(record.branchId), record.includeStaff);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load commission bill.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, billId, loadAgents]);

  const handleSubmit = async (
    values: AgentCommissionBillFormValues,
    helpers: FormikHelpers<AgentCommissionBillFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildAgentCommissionBillPayload(values);
      if (isEdit && billId) {
        await agentCommissionBillApi.update(billId, payload);
        navigate(LIST_PATH, { state: { flash: 'Agent commission bill updated successfully.' } });
        return;
      }
      await agentCommissionBillApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Commission bill of ₹${money(num(values.finalBillAmount))} saved for ${values.agentName || 'the agent'}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save commission bill.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ReceiptText size={18} />}
      title={isEdit ? 'Edit Agent Commission Bill' : 'New Agent Commission Bill'}
      subtitle="Transactions → Agents → Agent Commission Bill Entry"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={handleSubmit}
        >
          {({
            values,
            errors,
            touched,
            submitCount,
            setValues,
            setTouched,
            validateForm,
            isSubmitting,
            status,
          }) => {
            const invalid = (name: keyof AgentCommissionBillFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<AgentCommissionBillFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const resetRetrieve = () => {
              setRetrieveError(null);
              setRetrieveInfo(null);
            };
            const withTotals = (lines: AgentCommissionBillLine[]) =>
              recalcBillTotals(lines, num(values.tdsPercent));

            const changeBranch = (branchId: string) => {
              patch({ branchId, agentId: '', agentName: '', agentPan: '', ...clearedLines });
              resetRetrieve();
              void loadAgents(branchId, values.includeStaff);
              if (isEdit || !branchId) return;
              void agentCommissionBillApi
                .nextNumber(Number(branchId), values.voucherSeries || undefined)
                .then((next) =>
                  patch({ voucherSeries: next.voucherSeries, voucherNo: String(next.voucherNo) })
                )
                .catch(() => patch({ voucherNo: '' }));
            };

            const changeAgent = (agentId: string) => {
              const agent = agents.find((row) => String(row.agentId) === agentId);
              patch({
                agentId,
                agentName: agent?.agentName ?? '',
                agentPan: agent?.agentPan ?? '',
                ...clearedLines,
              });
              resetRetrieve();
            };

            const changeIncludeStaff = (includeStaff: boolean) => {
              patch({ includeStaff });
              void loadAgents(values.branchId, includeStaff).then((list) => {
                if (values.agentId && !list.some((row) => String(row.agentId) === values.agentId)) {
                  patch({ agentId: '', agentName: '', agentPan: '', ...clearedLines });
                  resetRetrieve();
                }
              });
            };

            const changePeriod = (field: 'businessFrom' | 'businessTo', value: string) => {
              patch({ [field]: value, ...(values.lines.length ? clearedLines : {}) });
              resetRetrieve();
            };

            const changeTds = (raw: string) => {
              const tdsPercent = sanitizeMoney(raw).slice(0, 6);
              const lines = values.lines.map((line) => recalcLineTds(line, num(tdsPercent)));
              patch({ tdsPercent, ...recalcBillTotals(lines, num(tdsPercent)) });
            };

            const toggleLine = (index: number) =>
              patch(
                withTotals(
                  values.lines.map((line, i) =>
                    i === index ? { ...line, selected: !line.selected } : line
                  )
                )
              );

            const toggleAll = (selected: boolean) =>
              patch(withTotals(values.lines.map((line) => ({ ...line, selected }))));

            const retrieve = async () => {
              resetRetrieve();
              const required = ['branchId', 'agentId', 'businessFrom', 'businessTo', 'tdsPercent'] as const;
              const found = await validateForm();
              void setTouched(
                { ...touched, ...Object.fromEntries(required.map((key) => [key, true])) },
                false
              );
              if (required.some((key) => found[key])) {
                setRetrieveError('Fix the highlighted fields before retrieving commission lines.');
                return;
              }
              setRetrieving(true);
              try {
                const result = await agentCommissionBillApi.retrieve(
                  Number(values.branchId),
                  Number(values.agentId),
                  values.businessFrom,
                  values.businessTo,
                  num(values.tdsPercent),
                  values.includeStaff
                );
                const lines = (result.lines ?? []).map((line) => ({
                  ...line,
                  selected: line.selected !== false,
                }));
                patch(withTotals(lines));
                setRetrieveInfo(
                  lines.length
                    ? null
                    : 'No billable receipts were found for this agent in the selected period.'
                );
              } catch (err: unknown) {
                setRetrieveError(getApiMessage(err, 'Unable to retrieve billable lines.'));
              } finally {
                setRetrieving(false);
              }
            };

            const branch = branches.find((row) => String(row.branchID) === values.branchId);
            const agent = agents.find((row) => String(row.agentId) === values.agentId);
            const selectedCount = values.lines.filter((line) => line.selected).length;
            const allSelected = values.lines.length > 0 && selectedCount === values.lines.length;
            const linesError =
              submitCount > 0 && typeof errors.lines === 'string' ? errors.lines : null;
            const totalError =
              !linesError && submitCount > 0 && errors.totalBillAmount ? errors.totalBillAmount : null;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<UserRound size={15} />} title="Agent">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                              changeBranch(event.target.value)
                            }
                          >
                            <option value="">Select branch</option>
                            {branches.map((row) => (
                              <option key={row.branchID} value={String(row.branchID)}>
                                {row.branchName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-5">
                          <ReqLabel required htmlFor="agentId">Agent</ReqLabel>
                          <Field
                            as="select"
                            id="agentId"
                            name="agentId"
                            disabled={!values.branchId || loadingAgents}
                            className={`form-select${invalid('agentId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                              changeAgent(event.target.value)
                            }
                          >
                            <option value="">
                              {!values.branchId
                                ? 'Select branch first'
                                : loadingAgents
                                  ? 'Loading agents…'
                                  : agents.length
                                    ? 'Select agent'
                                    : 'No agents in this branch'}
                            </option>
                            {values.agentId && !agent ? (
                              <option value={values.agentId}>{values.agentName || `Agent #${values.agentId}`}</option>
                            ) : null}
                            {agents.map((row) => (
                              <option key={row.agentId} value={String(row.agentId)}>
                                {row.agentCode ? `${row.agentName} (${row.agentCode})` : row.agentName}
                                {row.isStaff ? ' · Staff' : ''}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="agentId" />
                        </div>
                        <div className="col-12 col-md-3 d-flex align-items-end">
                          <div className="form-check form-switch mb-2">
                            <input
                              id="includeStaff"
                              type="checkbox"
                              className="form-check-input"
                              checked={values.includeStaff}
                              disabled={!values.branchId}
                              onChange={(event) => changeIncludeStaff(event.target.checked)}
                            />
                            <label className="form-check-label" htmlFor="includeStaff">
                              Include staff
                            </label>
                          </div>
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel htmlFor="agentName">Agent Name</ReqLabel>
                          <Field
                            id="agentName"
                            name="agentName"
                            readOnly
                            placeholder="Filled from agent"
                            className="form-control"
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="agentPan">Agent PAN</ReqLabel>
                          <Field
                            id="agentPan"
                            name="agentPan"
                            readOnly
                            placeholder="—"
                            className="form-control"
                          />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<CalendarRange size={15} />}
                      title="Bill Details"
                      hint="Pick the business period and TDS %, then retrieve the agent's billable receipts."
                    >
                      <div className="row g-2 g-md-3 align-items-start">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="voucherSeries">Voucher Series &amp; No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="voucherSeries"
                              name="voucherSeries"
                              readOnly
                              className={`form-control${invalid('voucherSeries')}`}
                              style={{ maxWidth: 100 }}
                            />
                            <Field
                              id="voucherNo"
                              name="voucherNo"
                              readOnly
                              placeholder="Auto"
                              className={`form-control${invalid('voucherNo')}`}
                            />
                          </div>
                          <MasterFieldError name="voucherSeries" />
                          <MasterFieldError name="voucherNo" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="billingDate">Billing Date</ReqLabel>
                          <Field
                            id="billingDate"
                            name="billingDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('billingDate')}`}
                          />
                          <MasterFieldError name="billingDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="tdsPercent">TDS %</ReqLabel>
                          <Field
                            id="tdsPercent"
                            name="tdsPercent"
                            inputMode="decimal"
                            maxLength={6}
                            placeholder="0.00"
                            className={`form-control text-end${invalid('tdsPercent')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              changeTds(event.target.value)
                            }
                          />
                          <MasterFieldError name="tdsPercent" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="businessFrom">Business From</ReqLabel>
                          <Field
                            id="businessFrom"
                            name="businessFrom"
                            type="date"
                            max={values.businessTo || todayIso()}
                            className={`form-control${invalid('businessFrom')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              changePeriod('businessFrom', event.target.value)
                            }
                          />
                          <MasterFieldError name="businessFrom" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="businessTo">Business To</ReqLabel>
                          <Field
                            id="businessTo"
                            name="businessTo"
                            type="date"
                            min={values.businessFrom || undefined}
                            max={values.billingDate || todayIso()}
                            className={`form-control${invalid('businessTo')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              changePeriod('businessTo', event.target.value)
                            }
                          />
                          <MasterFieldError name="businessTo" />
                        </div>
                        <div className="col-12 col-md-4">
                          <span className="form-label branch-form-label d-none d-md-block">&nbsp;</span>
                          <button
                            type="button"
                            className="sc-btn sc-btn--soft-primary w-100 justify-content-center"
                            disabled={retrieving}
                            onClick={() => void retrieve()}
                          >
                            <Search size={15} />
                            {retrieving ? 'Retrieving…' : 'Retrieve Lines'}
                          </button>
                        </div>
                        {retrieveError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{retrieveError}</div>
                          </div>
                        ) : null}
                        {retrieveInfo ? (
                          <div className="col-12">
                            <div className="alert alert-info py-2 mb-0 small">{retrieveInfo}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Layers size={15} />}
                      title="Commission Lines"
                      hint="Untick a line to leave it out of this bill."
                    >
                      <div className="cg-table-wrap rc-lines-wrap">
                        <table className="cg-table enr-table rc-lines-table" style={{ minWidth: 0 }}>
                          <thead>
                            <tr>
                              <th className="is-center">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  aria-label="Select all lines"
                                  checked={allSelected}
                                  disabled={!values.lines.length}
                                  onChange={(event) => toggleAll(event.target.checked)}
                                />
                              </th>
                              <th>Chit Ref.</th>
                              <th>Member</th>
                              <th>Rect. Date</th>
                              <th>Rect. No</th>
                              <th>Mode</th>
                              <th className="is-num">Chit Amt</th>
                              <th>Part</th>
                              <th className="is-num">Commission</th>
                              <th className="is-num">TDS</th>
                            </tr>
                          </thead>
                          <tbody>
                            {!values.lines.length ? (
                              <tr className={linesError ? 'rc-line-error' : undefined}>
                                <td colSpan={10} className="cg-table-state">
                                  {retrieving ? 'Retrieving lines…' : 'Click Retrieve Lines to load billable receipts.'}
                                </td>
                              </tr>
                            ) : (
                              values.lines.map((line, index) => (
                                <tr
                                  key={`${lineRef(line)}-${line.rectSrNo ?? ''}-${index}`}
                                  className={line.selected ? undefined : 'rc-row-cancelled'}
                                >
                                  <td className="is-center">
                                    <input
                                      type="checkbox"
                                      className="form-check-input"
                                      checked={Boolean(line.selected)}
                                      onChange={() => toggleLine(index)}
                                      aria-label={`Select line ${index + 1}`}
                                    />
                                  </td>
                                  <td className="fw-semibold">{lineRef(line)}</td>
                                  <td>{line.memberName || '—'}</td>
                                  <td>{formatDate(line.rectDate || line.receiptDate)}</td>
                                  <td>{line.rectSrNo || '—'}</td>
                                  <td>{line.mode || '—'}</td>
                                  <td className="is-num">{money(num(line.chitAmt ?? line.chitAmount))}</td>
                                  <td>{line.part ?? line.partNo ?? '—'}</td>
                                  <td className="is-num">{money(num(line.amount))}</td>
                                  <td className="is-num">{money(num(line.tds ?? line.tdsAmount))}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                          {values.lines.length ? (
                            <tfoot>
                              <tr>
                                <th colSpan={8}>
                                  Selected {selectedCount} of {values.lines.length}
                                </th>
                                <th className="is-num">{money(num(values.totalBillAmount))}</th>
                                <th className="is-num">{money(num(values.tdsAmount))}</th>
                              </tr>
                            </tfoot>
                          ) : null}
                        </table>
                      </div>
                      {linesError ? <div className="gr-field-error">{linesError}</div> : null}
                      {totalError ? <div className="gr-field-error">{totalError}</div> : null}

                      <div className="row g-2 g-md-3 mt-1">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="totalBillAmount">Total Bill Amount (₹)</ReqLabel>
                          <Field
                            id="totalBillAmount"
                            name="totalBillAmount"
                            readOnly
                            className="form-control text-end"
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="tdsAmount">TDS Amount (₹)</ReqLabel>
                          <Field id="tdsAmount" name="tdsAmount" readOnly className="form-control text-end" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="finalBillAmount">Final Bill Amount (₹)</ReqLabel>
                          <Field
                            id="finalBillAmount"
                            name="finalBillAmount"
                            readOnly
                            className="form-control text-end fw-semibold"
                          />
                        </div>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <UserRound size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">{values.agentName || 'No agent selected'}</div>
                          <div className="rc-side-sub">
                            {values.agentId
                              ? [agent?.agentCode, values.agentPan ? `PAN ${values.agentPan}` : null, agent?.isStaff ? 'Staff' : null]
                                  .filter(Boolean)
                                  .join(' · ') || 'Agent'
                              : 'Pick a branch and agent to start the bill'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Lines</span>
                          <strong>
                            {selectedCount}/{values.lines.length}
                          </strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>TDS %</span>
                          <strong>{num(values.tdsPercent).toFixed(2)}%</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Commission</span>
                          <strong>₹{money(num(values.totalBillAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>TDS</span>
                          <strong>₹{money(num(values.tdsAmount))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.finalBillAmount))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Branch</dt>
                        <dd>{branch?.branchName || '—'}</dd>
                        <dt>Voucher</dt>
                        <dd>{[values.voucherSeries, values.voucherNo || 'Auto'].join(' ')}</dd>
                        <dt>Billing date</dt>
                        <dd>{formatDate(values.billingDate)}</dd>
                        <dt>Business period</dt>
                        <dd>
                          {values.businessFrom || values.businessTo
                            ? `${formatDate(values.businessFrom)} – ${formatDate(values.businessTo)}`
                            : '—'}
                        </dd>
                        <dt>Include staff</dt>
                        <dd>{values.includeStaff ? 'Yes' : 'No'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Bill' : 'Save Bill'}
                  onCancel={() => navigate(LIST_PATH)}
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
