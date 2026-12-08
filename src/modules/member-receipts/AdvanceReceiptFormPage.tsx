import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  ADVANCE_MODES,
  CHEQUE_MODES,
  buildReceiptPayload,
  emptyMemberReceiptForm,
  memberReceiptApi,
  recordToForm,
  type MemberReceiptFormValues,
} from '../../services/memberReceiptService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/advance-receipt-entry-list';
const RECEIPT_TYPE = 'Advance' as const;

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '0.00'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const num = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export default function AdvanceReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        collectionAtBranchId: Yup.string().required('Collection At is required'),
        mode: Yup.string().required('Mode is required'),
        receiptDate: Yup.string().required('Receipt date is required'),
        subscriberName: Yup.string().required('Subscriber name is required'),
        receiptAmount: Yup.string()
          .required('Receipt amount is required')
          .test('gt0', 'Receipt amount must be greater than 0', (value) => num(value || '') > 0),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(
    emptyMemberReceiptForm(RECEIPT_TYPE)
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [memberOptions, setMemberOptions] = useState<MemberListRecord[]>([]);
  const [memberId, setMemberId] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [totalCollected, setTotalCollected] = useState(0);
  const [adjustedAmount, setAdjustedAmount] = useState(0);
  const [balanceAmount, setBalanceAmount] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState('');

  const title = isEdit ? 'Edit Advance Receipts Entry' : 'Advance Receipts Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, agentResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        agentApi.list({ page: 1, pageSize: 200 }),
      ]);
      setBranches(branchResult.data);
      setAgents(agentResult.data ?? []);
    } catch {
      setBranches([]);
      setAgents([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || receiptId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await memberReceiptApi.get(receiptId);
        if (cancelled) return;
        const form = recordToForm(record);
        form.receiptType = RECEIPT_TYPE;
        setInitialValues(form);
        setMemberSearch(form.subscriberName);
        setBalanceAmount(Number(record.receiptAmount ?? 0));
        setTotalCollected(Number(record.receiptAmount ?? 0));
        setAdjustedAmount(0);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load advance receipt.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, receiptId]);

  const searchMembers = async (term: string) => {
    const q = term.trim();
    if (q.length < 2) {
      setMemberOptions([]);
      return;
    }
    try {
      const result = await memberApi.list({ page: 1, pageSize: 20, search: q });
      setMemberOptions(result.data ?? []);
    } catch {
      setMemberOptions([]);
    }
  };

  const applyMember = async (
    member: MemberListRecord,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setMemberId(member.memberId);
    setMemberSearch(member.memberName);
    void setFieldValue('subscriberName', member.memberName);
    void setFieldValue('subscriberCode', member.memberCode || '');
    setMemberOptions([]);
    try {
      const detail = await memberApi.get(member.memberId);
      const current =
        detail.addresses?.find((item) => item.addressType === 'Current') ??
        detail.addresses?.[0];
      const parts = [
        current?.addressLine1,
        current?.addressLine2,
        current?.city,
        current?.district,
        current?.state,
        current?.pincode,
      ].filter(Boolean);
      setAddress(parts.join(', '));
    } catch {
      setAddress('');
    }
    setTotalCollected(0);
    setAdjustedAmount(0);
    setBalanceAmount(0);
  };

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading receipt…" />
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
        description="Transactions → Members → Advance Receipts Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildReceiptPayload({
            ...values,
            receiptType: RECEIPT_TYPE,
            collectionAtBranchId: values.collectionAtBranchId || values.branchId,
            groupId: '',
            groupMemberId: '',
            ticketNumber: '',
          });
          try {
            if (isEdit && receiptId) {
              await memberReceiptApi.update(receiptId, payload);
              setSuccessMessage('Advance Receipt Entry is updated successfully');
              helpers.setSubmitting(false);
              return;
            }
            await memberReceiptApi.create(payload);
            setSuccessMessage('Advance Receipt Entry is inserted successfully');
            helpers.resetForm({ values: emptyMemberReceiptForm(RECEIPT_TYPE) });
            setMemberId(null);
            setMemberSearch('');
            setAddress('');
            setTotalCollected(0);
            setAdjustedAmount(0);
            setBalanceAmount(0);
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save advance receipt.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty, submitForm }) => {
          const showCheque = CHEQUE_MODES.has(values.mode);

          return (
            <Form className="member-receipt-form">
              {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
              {successMessage ? (
                <div className="alert alert-success py-2 mb-0">{successMessage}</div>
              ) : null}

              <div className="row g-3 align-items-start">
                <div className="col-12 col-xl-7">
                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Advance Receipts</h6>
                    <div className="row g-2">
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Collection At <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="collectionAtBranchId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('collectionAtBranchId', event.target.value);
                            if (!values.branchId) {
                              void setFieldValue('branchId', event.target.value);
                            }
                          }}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="collectionAtBranchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Branch <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branchId = event.target.value;
                            void setFieldValue('branchId', branchId);
                            if (!values.collectionAtBranchId) {
                              void setFieldValue('collectionAtBranchId', branchId);
                            }
                          }}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="branchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Mode <span className="text-danger">*</span>
                        </label>
                        <Field as="select" name="mode" className="form-select">
                          {ADVANCE_MODES.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </Field>
                      </div>

                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Date Of Receipt <span className="text-danger">*</span>
                        </label>
                        <Field name="receiptDate" type="date" className="form-control" />
                        <ErrorMessage
                          name="receiptDate"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">Receipt No</label>
                        <Field name="receiptSeries" className="form-control" placeholder="Series" />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-2">
                        <label className="form-label">&nbsp;</label>
                        <Field name="receiptNo" className="form-control" placeholder="No" />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">TR. No.</label>
                        <Field name="trNo" className="form-control" />
                      </div>

                      <div className="col-12">
                        <label className="form-label">
                          Subscriber <span className="text-danger">*</span>
                        </label>
                        <Field
                          name="subscriberName"
                          className="form-control"
                          value={memberSearch || values.subscriberName}
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const value = event.target.value;
                            setMemberSearch(value);
                            setMemberId(null);
                            void setFieldValue('subscriberName', value);
                            void setFieldValue('subscriberCode', '');
                            void searchMembers(value);
                          }}
                          placeholder="Type subscriber name (lookup optional)"
                        />
                        <ErrorMessage
                          name="subscriberName"
                          component="div"
                          className="text-danger small"
                        />
                        {memberOptions.length > 0 ? (
                          <div className="list-group mt-1 shadow-sm">
                            {memberOptions.map((member) => (
                              <button
                                key={member.memberId}
                                type="button"
                                className="list-group-item list-group-item-action py-1 px-2 small"
                                onClick={() => void applyMember(member, setFieldValue)}
                              >
                                {member.memberCode ? `${member.memberCode} — ` : ''}
                                {member.memberName}
                              </button>
                            ))}
                          </div>
                        ) : null}
                        {memberId ? (
                          <div className="text-muted small mt-1">Linked member #{memberId}</div>
                        ) : null}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label">Collection Agent</label>
                        <Field as="select" name="collectionAgentId" className="form-select">
                          <option value="">Select agent</option>
                          {agents.map((agent) => (
                            <option key={agent.agentId} value={String(agent.agentId)}>
                              {agent.agentName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label">
                          Debit To <span className="text-danger">*</span>
                        </label>
                        <Field name="debitToLabel" className="form-control" />
                      </div>
                    </div>
                  </div>

                  <div className="member-receipt-panel mt-3">
                    <h6 className="member-receipt-panel-title">Receipt Amount</h6>
                    <div className="row g-2">
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Receipt Amount <span className="text-danger">*</span>
                        </label>
                        <Field
                          name="receiptAmount"
                          className="form-control"
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const amount = event.target.value;
                            void setFieldValue('receiptAmount', amount);
                            setBalanceAmount(num(amount));
                            setTotalCollected(num(amount));
                          }}
                        />
                        <ErrorMessage
                          name="receiptAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-2 justify-content-center mt-3">
                    <button
                      type="button"
                      className="btn btn-success d-inline-flex align-items-center gap-2"
                      disabled={isSubmitting}
                      onClick={() => void submitForm()}
                    >
                      <Save size={15} />
                      Save &amp; New
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                      disabled={isSubmitting}
                      onClick={() => {
                        if (dirty && !window.confirm('Discard changes?')) return;
                        resetForm({ values: emptyMemberReceiptForm(RECEIPT_TYPE) });
                        setMemberId(null);
                        setMemberSearch('');
                        setAddress('');
                        setSuccessMessage(null);
                        navigate(LIST_PATH);
                      }}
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
                </div>

                <div className="col-12 col-xl-5">
                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Subscriber Information</h6>
                    <div className="member-receipt-summary">
                      <div className="label">Address</div>
                      <div className="value">{address || '—'}</div>
                      <div className="label">Subscriber</div>
                      <div className="value is-danger">{values.subscriberName || '—'}</div>
                      <div className="label">Total Collected Amount</div>
                      <div className="value">{money(totalCollected)}</div>
                      <div className="label">Adjusted Amount</div>
                      <div className="value">{money(adjustedAmount)}</div>
                      <div className="label">Balance Amount</div>
                      <div className="value">{money(balanceAmount)}</div>
                    </div>
                  </div>

                  {showCheque ? (
                    <div className="member-receipt-panel mt-3">
                      <h6 className="member-receipt-panel-title">Cheque / DD / RTGS / NEFT Details</h6>
                      <div className="row g-2">
                        <div className="col-6">
                          <label className="form-label">Number</label>
                          <Field name="chequeNumber" className="form-control" />
                        </div>
                        <div className="col-6">
                          <label className="form-label">Date</label>
                          <Field name="chequeDate" type="date" className="form-control" />
                        </div>
                        <div className="col-6">
                          <label className="form-label">Bank</label>
                          <Field name="chequeBank" className="form-control" />
                        </div>
                        <div className="col-6">
                          <label className="form-label">Place</label>
                          <Field name="chequePlace" className="form-control" />
                        </div>
                        <div className="col-12 d-flex flex-wrap gap-3">
                          <label className="form-check">
                            <Field
                              type="checkbox"
                              name="chequeNonLocal"
                              className="form-check-input"
                            />
                            <span className="form-check-label">Non Local</span>
                          </label>
                          <label className="form-check">
                            <Field type="checkbox" name="sameCheque" className="form-check-input" />
                            <span className="form-check-label">Same Cheque</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
