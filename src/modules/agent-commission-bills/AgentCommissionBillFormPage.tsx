/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission bill form page for the agent commission bills.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Layers, ReceiptText, UserRound } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { LoadingSpinner } from '../../components/ui';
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
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: AgentCommissionBillFormValues, helpers: FormikHelpers<AgentCommissionBillFormValues>) => {
    const blank = emptyAgentCommissionBillForm();
    const next: AgentCommissionBillFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      billingDate: values.billingDate || blank.billingDate,
      voucherSeries: values.voucherSeries || blank.voucherSeries,
    };
    if (next.branchId) {
      try {
        const numbered = await agentCommissionBillApi.nextNumber(Number(next.branchId), next.voucherSeries || undefined);
        next.voucherSeries = numbered.voucherSeries || next.voucherSeries;
        next.voucherNo = String(numbered.voucherNo);
      } catch {
        next.voucherNo = '';
      }
      void loadAgents(next.branchId, false);
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setRetrieveInfo(null);
  };

  const handleSubmit = async (
    values: AgentCommissionBillFormValues,
    helpers: FormikHelpers<AgentCommissionBillFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildAgentCommissionBillPayload(values);
      if (isEdit && billId) {
        await agentCommissionBillApi.update(billId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Agent commission bill updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await agentCommissionBillApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Commission bill of ₹${money(num(values.finalBillAmount))} saved for ${values.agentName || 'the agent'}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save commission bill.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Agent Commission Bill Preparation' : 'Agent Commission Bill Preparation';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading commission bill…" size="sm" />
          </div>
        ) : (
          <div className="cg-entry-alert">{loadError}</div>
        )}
      </div>
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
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
          submitForm,
          status,
        }) => {
          const patch = (next: Partial<AgentCommissionBillFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const resetRetrieve = () => {
            setRetrieveError(null);
            setRetrieveInfo(null);
          };
          const withTotals = (lines: AgentCommissionBillLine[]) =>
            recalcBillTotals(lines, num(values.tdsPercent));
          const loaded = values.lines.length > 0;
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');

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

          const agent = agents.find((row) => String(row.agentId) === values.agentId);
          const selectedCount = values.lines.filter((line) => line.selected).length;
          const allSelected = values.lines.length > 0 && selectedCount === values.lines.length;
          const linesError =
            submitCount > 0 && typeof errors.lines === 'string' ? errors.lines : null;
          const totalError =
            !linesError && submitCount > 0 && errors.totalBillAmount ? errors.totalBillAmount : null;

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ReceiptText size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="commissionBill" label="Bill Code" recordId={billId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {retrieveError ? <div className="cg-entry-alert">{retrieveError}</div> : null}
              {retrieveInfo ? <div className="cg-entry-alert">{retrieveInfo}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <UserRound size={15} aria-hidden="true" />
                  Agent Commission Bill Preparation
                </h3>
                <div className="rc-agent-bill-grid">
                  <div className="cg-entry-col rc-refund-form">
                    <EntryRow label="Branch" required>
                      <Field
                        as="select"
                        name="branchId"
                        disabled={isEdit}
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
                      <EntryError name="branchId" />
                    </EntryRow>
                    <EntryRow label="Billing Date" required>
                      <DateField name="billingDate" />
                      <EntryError name="billingDate" />
                    </EntryRow>
                    <EntryRow label="Business From" required>
                      <DateField
                        name="businessFrom"
                        onValueChange={(value) => changePeriod('businessFrom', value)}
                      />
                      <EntryError name="businessFrom" />
                    </EntryRow>
                    <EntryRow label="T.D.S. (%)" required>
                      <Field name="tdsPercent">
                        {({
                          field,
                        }: {
                          field: {
                            name: string;
                            value: string;
                            onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                          };
                        }) => (
                          <input
                            {...field}
                            className="is-amount"
                            inputMode="decimal"
                            maxLength={6}
                            onChange={(event) => changeTds(event.target.value)}
                          />
                        )}
                      </Field>
                      <EntryError name="tdsPercent" />
                    </EntryRow>
                    <EntryRow label="T.D.S. Amount">
                      <input
                        className="is-amount"
                        readOnly
                        value={amountText(values.tdsAmount)}
                        aria-label="T.D.S. Amount"
                      />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col rc-refund-form">
                    <EntryRow label="Agent" required>
                      <span className="rc-agent-pick">
                        <Field
                          as="select"
                          name="agentId"
                          disabled={!values.branchId || loadingAgents}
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
                            <option value={values.agentId}>
                              {values.agentName || `Agent #${values.agentId}`}
                            </option>
                          ) : null}
                          {agents.map((row) => (
                            <option key={row.agentId} value={String(row.agentId)}>
                              {row.agentCode ? `${row.agentName} (${row.agentCode})` : row.agentName}
                              {row.isStaff ? ' · Staff' : ''}
                            </option>
                          ))}
                        </Field>
                        <label className="cg-entry-check">
                          <input
                            type="checkbox"
                            checked={values.includeStaff}
                            disabled={!values.branchId}
                            onChange={(event) => changeIncludeStaff(event.target.checked)}
                          />
                          <span className="cg-entry-check-text">Include Staff</span>
                        </label>
                      </span>
                      <EntryError name="agentId" />
                    </EntryRow>
                    <EntryRow label="Voch. Series & No.">
                      <span className="rc-series-pair">
                        <Field name="voucherSeries" readOnly maxLength={10} />
                        <Field name="voucherNo" readOnly placeholder="Auto" />
                      </span>
                      <EntryError name="voucherSeries" />
                      <EntryError name="voucherNo" />
                    </EntryRow>
                    <EntryRow label="To" required>
                      <DateField
                        name="businessTo"
                        onValueChange={(value) => changePeriod('businessTo', value)}
                      />
                      <EntryError name="businessTo" />
                    </EntryRow>
                    <EntryRow label="Total Bill Amount">
                      <input
                        className="is-amount"
                        readOnly
                        value={amountText(values.totalBillAmount)}
                        aria-label="Total Bill Amount"
                      />
                    </EntryRow>
                    <EntryRow label="Final Bill Amount">
                      <input
                        className="is-amount"
                        readOnly
                        value={amountText(values.finalBillAmount)}
                        aria-label="Final Bill Amount"
                      />
                    </EntryRow>
                  </div>
                </div>
                <div className="rc-agent-retrieve">
                  <p>Click Here Retrieve To be Billed Business Transaction of Selected Agent</p>
                  <button type="button" disabled={retrieving} onClick={() => void retrieve()}>
                    {retrieving ? 'Retrieving…' : 'Retrieve'}
                  </button>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Layers size={15} aria-hidden="true" />
                  Billed Business Transaction
                </h3>
                <div className="rc-agent-bill-table-wrap">
                  <table className="rc-surety-table">
                    <thead>
                      <tr>
                        <th className="is-center">S.No</th>
                        <th>
                          <input
                            type="checkbox"
                            aria-label="Select all lines"
                            checked={allSelected}
                            disabled={!values.lines.length}
                            onChange={(event) => toggleAll(event.target.checked)}
                          />
                        </th>
                        <th>ChitRef</th>
                        <th>Member Name</th>
                        <th>Rect Date</th>
                        <th>Rect Sr No</th>
                        <th>Mode</th>
                        <th className="is-num">Chit Amt</th>
                        <th>Part</th>
                        <th className="is-num">Amount</th>
                        <th className="is-num">TDS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!values.lines.length ? (
                        <tr className={linesError ? 'rc-line-error' : undefined}>
                          <td colSpan={11} className="cg-table-state">
                            {retrieving
                              ? 'Retrieving lines…'
                              : 'Click Retrieve to load billable receipts.'}
                          </td>
                        </tr>
                      ) : (
                        values.lines.map((line, index) => (
                          <tr
                            key={`${lineRef(line)}-${line.rectSrNo ?? ''}-${index}`}
                            className={line.selected ? undefined : 'rc-row-cancelled'}
                          >
                            <td className="is-center">{index + 1}</td>
                            <td>
                              <input
                                type="checkbox"
                                checked={Boolean(line.selected)}
                                onChange={() => toggleLine(index)}
                                aria-label={`Select line ${index + 1}`}
                              />
                            </td>
                            <td>{lineRef(line)}</td>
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
                          <th colSpan={9}>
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
              </section>

              {(() => {
              printEntry.current = () => printTransactionSlip('Agent Commission Bill Preparation', [
                    [
                      'Branch',
                      branches.find((row) => String(row.branchID) === values.branchId)?.branchName ||
                        '',
                    ],
                    ['Agent', values.agentName],
                    ['Voucher', `${values.voucherSeries} ${values.voucherNo}`.trim()],
                    ['Billing Date', formatDate(values.billingDate)],
                    [
                      'Business Period',
                      `${formatDate(values.businessFrom)} – ${formatDate(values.businessTo)}`,
                    ],
                    ['TDS %', values.tdsPercent],
                    ['Total Bill Amount', amountText(values.totalBillAmount)],
                    ['TDS Amount', amountText(values.tdsAmount)],
                    ['Final Bill Amount', amountText(values.finalBillAmount)],
                  ]);
              return null;
            })()}
              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update' : 'Save'}
                listPath={LIST_PATH}
                onPrint={() => printEntry.current()}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
              />
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
