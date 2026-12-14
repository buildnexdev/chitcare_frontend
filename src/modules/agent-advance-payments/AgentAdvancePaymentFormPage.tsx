/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent advance payment form page for the agent advance payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, UserRound, Users, Wallet } from 'lucide-react';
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
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  agentAdvancePaymentApi,
  buildAgentAdvancePaymentPayload,
  emptyAgentAdvancePaymentForm,
  recordToAgentAdvancePaymentForm,
  type AgentAdvanceAgentLookup,
  type AgentAdvancePaymentFormValues,
} from '../../services/agentAdvancePaymentService';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/member-receipt.css';
import { loadAgentPosition, type AgentPosition } from '../agent-commission-payments/agentPosition';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/agents/agent-advance-payment-entry-list';
const CODE_RE = /^[A-Za-z0-9/-]*$/;

/*
 * This function is used to define the Values type.
*/
type Values = AgentAdvancePaymentFormValues;

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  agentId: Yup.string().required('Agent is required'),
  paymentSeries: Yup.string()
    .trim()
    .required('Series is required')
    .max(40, 'Max 40 characters')
    .matches(CODE_RE, 'Only letters, digits, / and -'),
  paymentNo: Yup.string()
    .trim()
    .max(9, 'Max 9 digits')
    .matches(/^\d*$/, 'Payment number must be digits only'),
  paymentDate: Yup.string()
    .required('Transaction date is required')
    .test('not-future', 'Transaction date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  accountId: Yup.string().required('Bank / other account is required'),
  narration: Yup.string().max(500, 'Max 500 characters'),
  tdsDeduction: moneyField('TDS deduction'),
  receiptAdj: moneyField('Receipt adjustment'),
  amount: moneyField('Amount')
    .required('Amount is required')
    .test('positive', 'Amount must be greater than zero', (value) => num(value) > 0),
  chequeNumber: Yup.string()
    .trim()
    .required('Cheque number is required')
    .max(60, 'Max 60 characters')
    .matches(CODE_RE, 'Only letters, digits, / and -'),
  chequeDate: Yup.string().required('Cheque date is required'),
});

/*
 * This function is used to define the AgentAdvancePaymentFormPage type.
*/
export default function AgentAdvancePaymentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = id ? Number(id) : null;
  const isEdit = paymentId !== null && !Number.isNaN(paymentId);

  const [initialValues, setInitialValues] = useState<Values>(emptyAgentAdvancePaymentForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentAdvanceAgentLookup[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [position, setPosition] = useState<AgentPosition | null>(null);
  const [loadingPosition, setLoadingPosition] = useState(false);

  const loadAgents = useCallback(async (branchId: string) => {
    if (!branchId) {
      setAgents([]);
      return;
    }
    setLoadingAgents(true);
    try {
      setAgents(await agentAdvancePaymentApi.agentsLookup(Number(branchId), true));
    } catch {
      setAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  const loadPosition = useCallback(async (branchId: string, agentId: string) => {
    setPosition(null);
    if (!branchId || !agentId) return;
    setLoadingPosition(true);
    try {
      setPosition(await loadAgentPosition(Number(branchId), Number(agentId)));
    } catch {
      setPosition(null);
    } finally {
      setLoadingPosition(false);
    }
  }, []);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
    ]).then(async ([branchResult, accountResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAccounts(accountResult.status === 'fulfilled' ? accountResult.value.data : []);
      if (isEdit || branchRows.length !== 1) return;
      const only = String(branchRows[0].branchID);
      void loadAgents(only);
      const next = await agentAdvancePaymentApi.nextNumber(Number(only)).catch(() => null);
      setInitialValues((current) =>
        current.branchId
          ? current
          : {
              ...current,
              branchId: only,
              ...(next
                ? { paymentSeries: next.paymentSeries, paymentNo: String(next.paymentNo) }
                : {}),
            }
      );
    });
  }, [isEdit, loadAgents]);

  useEffect(() => {
    if (!isEdit || paymentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await agentAdvancePaymentApi.get(paymentId);
        if (cancelled) return;
        const values = recordToAgentAdvancePaymentForm(record);
        setInitialValues(values);
        void loadAgents(values.branchId);
        void loadPosition(values.branchId, values.agentId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load advance payment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, paymentId, loadAgents, loadPosition]);

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    try {
      const payload = buildAgentAdvancePaymentPayload(values);
      if (isEdit && paymentId) {
        await agentAdvancePaymentApi.update(paymentId, payload);
        navigate(LIST_PATH, { state: { flash: 'Agent advance payment updated successfully.' } });
        return;
      }
      await agentAdvancePaymentApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Advance of ₹${money(num(values.amount))} saved for ${values.agentName || 'the agent'}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save advance payment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<HandCoins size={18} />}
      title={isEdit ? 'Edit Agent Advance Payment' : 'New Agent Advance Payment'}
      subtitle="Transactions → Agents → Agent Advance Payment Entry"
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
          {({ values, errors, touched, setFieldValue, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof Values) => (touched[name] && errors[name] ? ' is-invalid' : '');
            const patch = (next: Partial<Values>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const agent = agents.find((row) => String(row.agentId) === values.agentId) ?? null;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Users size={15} />} title="Agent">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const branchId = event.target.value;
                              patch({ branchId, agentId: '', agentName: '', paymentNo: '' });
                              setPosition(null);
                              void loadAgents(branchId);
                              if (branchId) {
                                void agentAdvancePaymentApi
                                  .nextNumber(Number(branchId), values.paymentSeries.trim() || undefined)
                                  .then((next) =>
                                    patch({
                                      paymentSeries: next.paymentSeries,
                                      paymentNo: String(next.paymentNo),
                                    })
                                  )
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="agentId">Agent</ReqLabel>
                          <Field
                            as="select"
                            id="agentId"
                            name="agentId"
                            disabled={!values.branchId || loadingAgents}
                            className={`form-select${invalid('agentId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const agentId = event.target.value;
                              const picked = agents.find((row) => String(row.agentId) === agentId);
                              patch({ agentId, agentName: picked?.agentName ?? '' });
                              void loadPosition(values.branchId, agentId);
                            }}
                          >
                            <option value="">
                              {!values.branchId
                                ? 'Select branch first'
                                : loadingAgents
                                  ? 'Loading agents…'
                                  : agents.length
                                    ? 'Select agent'
                                    : 'No active agents in this branch'}
                            </option>
                            {values.agentId && !agent && !loadingAgents ? (
                              <option value={values.agentId}>{values.agentName || `Agent #${values.agentId}`}</option>
                            ) : null}
                            {agents.map((row) => (
                              <option key={row.agentId} value={String(row.agentId)}>
                                {row.agentCode ? `${row.agentCode} — ${row.agentName}` : row.agentName}
                                {row.isStaff ? ' (Staff)' : ''}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="agentId" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Wallet size={15} />} title="Payment Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="paymentSeries">Series &amp; No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="paymentSeries"
                              name="paymentSeries"
                              readOnly
                              maxLength={40}
                              className={`form-control${invalid('paymentSeries')}`}
                              style={{ maxWidth: 90 }}
                            />
                            <Field
                              id="paymentNo"
                              name="paymentNo"
                              readOnly
                              placeholder="Auto"
                              className={`form-control${invalid('paymentNo')}`}
                            />
                          </div>
                          <MasterFieldError name="paymentSeries" />
                          <MasterFieldError name="paymentNo" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="paymentDate">Transaction Date</ReqLabel>
                          <Field
                            id="paymentDate"
                            name="paymentDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('paymentDate')}`}
                          />
                          <MasterFieldError name="paymentDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="amount">Amount (₹)</ReqLabel>
                          <Field
                            id="amount"
                            name="amount"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('amount')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('amount', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="amount" />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel required htmlFor="accountId">Bank / Other A/C</ReqLabel>
                          <Field
                            as="select"
                            id="accountId"
                            name="accountId"
                            className={`form-select${invalid('accountId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const accountId = event.target.value;
                              const account = accounts.find((row) => String(row.accountId) === accountId);
                              patch({ accountId, accountName: account?.accountName ?? '' });
                            }}
                          >
                            <option value="">Select account</option>
                            {accounts.map((account) => (
                              <option key={account.accountId} value={String(account.accountId)}>
                                {account.accountName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="accountId" />
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="tdsDeduction">TDS</ReqLabel>
                          <Field
                            id="tdsDeduction"
                            name="tdsDeduction"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('tdsDeduction')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('tdsDeduction', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="tdsDeduction" />
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="receiptAdj">Receipt Adj</ReqLabel>
                          <Field
                            id="receiptAdj"
                            name="receiptAdj"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('receiptAdj')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptAdj', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="receiptAdj" />
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="narration">Narration</ReqLabel>
                          <Field
                            id="narration"
                            name="narration"
                            as="textarea"
                            rows={2}
                            maxLength={500}
                            placeholder="Optional note for this advance"
                            className={`form-control${invalid('narration')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="narration" />
                            <small className="text-muted ms-auto">{values.narration.length}/500</small>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CreditCard size={15} />} title="Cheque Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="chequeNumber">Cheque Number</ReqLabel>
                          <Field
                            id="chequeNumber"
                            name="chequeNumber"
                            maxLength={60}
                            className={`form-control${invalid('chequeNumber')}`}
                          />
                          <MasterFieldError name="chequeNumber" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="chequeDate">Cheque Date</ReqLabel>
                          <Field
                            id="chequeDate"
                            name="chequeDate"
                            type="date"
                            className={`form-control${invalid('chequeDate')}`}
                          />
                          <MasterFieldError name="chequeDate" />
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
                              ? [agent?.agentCode, agent?.isStaff ? 'Staff' : 'Agent']
                                  .filter(Boolean)
                                  .join(' · ')
                              : 'Pick an agent to see the commission position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Commission Billed</span>
                          <strong>₹{money(position?.billed ?? 0)}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Commission Paid</span>
                          <strong>₹{money(position?.paid ?? 0)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Advances Paid</span>
                          <strong>₹{money(position?.advances ?? 0)}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Outstanding</span>
                          <strong>₹{money(position?.outstanding ?? 0)}</strong>
                        </div>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>This advance</dt>
                        <dd>₹{money(num(values.amount))}</dd>
                        <dt>Bills / payments</dt>
                        <dd>
                          {loadingPosition
                            ? 'Loading…'
                            : position
                              ? `${position.billCount} / ${position.paymentCount}`
                              : '—'}
                        </dd>
                        <dt>Advances count</dt>
                        <dd>{position ? position.advanceCount : '—'}</dd>
                        <dt>PAN</dt>
                        <dd>{agent?.panLast4 ? `XXXXXX${agent.panLast4}` : '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Advance' : 'Save Advance'}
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
