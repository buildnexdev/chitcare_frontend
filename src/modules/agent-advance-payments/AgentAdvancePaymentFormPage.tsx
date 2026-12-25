/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent advance payment form page for the agent advance payments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CreditCard, HandCoins, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { LoadingSpinner } from '../../components/ui';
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
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { loadAgentPosition, type AgentPosition } from '../agent-commission-payments/agentPosition';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/agents/agent-advance-payment-entry-list';
const CODE_RE = /^[A-Za-z0-9/-]*$/;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: Values, helpers: FormikHelpers<Values>) => {
    const blank = emptyAgentAdvancePaymentForm();
    const next: Values = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      paymentDate: values.paymentDate || blank.paymentDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      const numbered = await agentAdvancePaymentApi.nextNumber(Number(next.branchId), next.paymentSeries || undefined).catch(() => null);
      if (numbered) {
        next.paymentSeries = numbered.paymentSeries;
        next.paymentNo = String(numbered.paymentNo);
      }
      void loadAgents(next.branchId);
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setPosition(null);
  };

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildAgentAdvancePaymentPayload(values);
      if (isEdit && paymentId) {
        await agentAdvancePaymentApi.update(paymentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Agent advance payment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await agentAdvancePaymentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Advance of ₹${money(num(values.amount))} saved for ${values.agentName || 'the agent'}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save advance payment.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Payments Entry' : 'Payments Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading advance payment…" size="sm" />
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
        {({ values, setFieldValue, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<Values>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const agent = agents.find((row) => String(row.agentId) === values.agentId) ?? null;
          const loaded = Boolean(position);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <HandCoins size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="agentAdvance" label="Advance Code" recordId={paymentId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Agent Commission Advance
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Series & No" required>
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly maxLength={40} />
                          <Field name="paymentNo" readOnly placeholder="Auto" />
                        </span>
                        <EntryError name="paymentSeries" />
                        <EntryError name="paymentNo" />
                      </EntryRow>
                      <EntryRow label="Agent Name" required>
                        <Field
                          as="select"
                          name="agentId"
                          disabled={!values.branchId || loadingAgents}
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
                            <option value={values.agentId}>
                              {values.agentName || `Agent #${values.agentId}`}
                            </option>
                          ) : null}
                          {agents.map((row) => (
                            <option key={row.agentId} value={String(row.agentId)}>
                              {row.agentCode ? `${row.agentCode} — ${row.agentName}` : row.agentName}
                              {row.isStaff ? ' (Staff)' : ''}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="agentId" />
                      </EntryRow>
                      <EntryRow label="Trans.Date" required>
                        <DateField name="paymentDate" />
                        <EntryError name="paymentDate" />
                      </EntryRow>
                      <EntryRow label="Bank/Other A/C" required>
                        <Field
                          as="select"
                          name="accountId"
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
                        <EntryError name="accountId" />
                      </EntryRow>
                      <EntryRow label="Narration">
                        <Field name="narration" as="textarea" rows={2} maxLength={500} />
                        <EntryError name="narration" />
                      </EntryRow>
                      <EntryRow label="TDS Deduction">
                        <Field name="tdsDeduction">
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
                              onChange={(event) =>
                                void setFieldValue('tdsDeduction', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="tdsDeduction" />
                      </EntryRow>
                      <EntryRow label="Receipt Adj">
                        <Field name="receiptAdj">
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
                              onChange={(event) =>
                                void setFieldValue('receiptAdj', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="receiptAdj" />
                      </EntryRow>
                      <EntryRow label="Amount" required>
                        <Field name="amount">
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
                              onChange={(event) =>
                                void setFieldValue('amount', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="amount" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <CreditCard size={15} aria-hidden="true" />
                      Cheque / D.D. Details
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Number" required>
                        <Field name="chequeNumber" maxLength={60} />
                        <EntryError name="chequeNumber" />
                      </EntryRow>
                      <EntryRow label="Cheque Date" required>
                        <DateField name="chequeDate" />
                        <EntryError name="chequeDate" />
                      </EntryRow>
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Agent Information
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong className="rc-side-name is-agent">
                          {values.agentName ? `: ${values.agentName}` : '—'}
                        </strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Commission billed</span>
                        <strong>
                          {loadingPosition ? 'Loading…' : loaded ? money(position?.billed ?? 0) : '—'}
                        </strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Commission paid</span>
                        <strong>{loaded ? money(position?.paid ?? 0) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Advances paid</span>
                        <strong>{loaded ? money(position?.advances ?? 0) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Outstanding</span>
                        <strong>{loaded ? money(position?.outstanding ?? 0) : '—'}</strong>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('Agent Advance Payment', [
                    [
                      'Branch',
                      branches.find((row) => String(row.branchID) === values.branchId)?.branchName ||
                        '',
                    ],
                    ['Series & No', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Agent', values.agentName],
                    ['Trans. Date', formatDate(values.paymentDate)],
                    ['Bank/Other A/C', values.accountName],
                    ['Amount', values.amount ? money(num(values.amount)) : ''],
                    ['Cheque Number', values.chequeNumber],
                    ['Cheque Date', formatDate(values.chequeDate)],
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
