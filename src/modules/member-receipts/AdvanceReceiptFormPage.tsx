/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the advance receipt form page for the member receipts.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  IndianRupee,
  Landmark,
  NotebookPen,
  ReceiptText,
  Search,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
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
import { notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  ADVANCE_MODES,
  buildReceiptPayload,
  emptyMemberReceiptForm,
  memberReceiptApi,
  recordToForm,
  type MemberReceiptFormValues,
} from '../../services/memberReceiptService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import '../../styles/member-receipt.css';
import {
  isChequeMode,
  money,
  moneyField,
  num,
  receiptBaseRules,
  sanitizeMoney,
  todayIso,
} from './receiptFormUtils';

const LIST_PATH = '/transactions/members/advance-receipt-entry-list';
const RECEIPT_TYPE = 'Advance' as const;

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = () => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { groupId, groupMemberId, ...base } = receiptBaseRules(ADVANCE_MODES);
  return Yup.object({
    ...base,
    subscriberName: Yup.string()
      .trim()
      .required('Subscriber is required')
      .min(3, 'Enter at least 3 characters')
      .max(100, 'Max 100 characters'),
    debitToLabel: Yup.string().trim().required('Debit To is required').max(100, 'Max 100 characters'),
    chequeAmount: moneyField('Instrument amount'),
    reason: Yup.string().trim().max(250, 'Max 250 characters'),
  });
};

/*
 * This function is used to define the AdvanceReceiptFormPage type.
*/
export default function AdvanceReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const schema = useMemo(buildSchema, []);
  const searchTimer = useRef<number | undefined>(undefined);

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(
    emptyMemberReceiptForm(RECEIPT_TYPE)
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [memberOptions, setMemberOptions] = useState<MemberListRecord[]>([]);
  const [searching, setSearching] = useState(false);
  const [linkedMember, setLinkedMember] = useState<MemberListRecord | null>(null);
  const [address, setAddress] = useState('');

  const loadLookups = useCallback(async () => {
    const [branchResult, agentResult] = await Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      agentApi.list({ page: 1, pageSize: 200 }),
    ]);
    const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
    setBranches(branchRows);
    setAgents(agentResult.status === 'fulfilled' ? agentResult.value.data ?? [] : []);
    if (!isEdit && branchRows.length === 1) {
      const only = String(branchRows[0].branchID);
      setInitialValues((current) => ({
        ...current,
        branchId: current.branchId || only,
        collectionAtBranchId: current.collectionAtBranchId || only,
      }));
    }
  }, [isEdit]);

  useEffect(() => {
    void loadLookups();
    return () => window.clearTimeout(searchTimer.current);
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

  const searchMembers = (term: string) => {
    window.clearTimeout(searchTimer.current);
    const q = term.trim();
    if (q.length < 2) {
      setMemberOptions([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    searchTimer.current = window.setTimeout(async () => {
      try {
        const result = await memberApi.list({ page: 1, pageSize: 10, search: q });
        setMemberOptions(result.data ?? []);
      } catch {
        setMemberOptions([]);
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const applyMember = async (
    member: MemberListRecord,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    setLinkedMember(member);
    setMemberOptions([]);
    void setFieldValue('subscriberName', member.memberName);
    void setFieldValue('subscriberCode', member.memberCode || '');
    try {
      const detail = await memberApi.get(member.memberId);
      const current =
        detail.addresses?.find((item) => item.addressType === 'Current') ?? detail.addresses?.[0];
      setAddress(
        [
          current?.addressLine1,
          current?.addressLine2,
          current?.city,
          current?.district,
          current?.state,
          current?.pincode,
        ]
          .filter(Boolean)
          .join(', ')
      );
    } catch {
      setAddress('');
    }
  };

  const handleSubmit = async (
    values: MemberReceiptFormValues,
    helpers: FormikHelpers<MemberReceiptFormValues>
  ) => {
    helpers.setStatus(null);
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
        navigate(LIST_PATH, { state: { flash: 'Advance receipt updated successfully.' } });
        return;
      }
      const created = await memberReceiptApi.create(payload);
      notifySuccess(
        `Advance receipt ${created.receiptNumber ?? ''} saved successfully.`.replace('  ', ' ')
      );
      helpers.resetForm({
        values: {
          ...emptyMemberReceiptForm(RECEIPT_TYPE),
          branchId: values.branchId,
          collectionAtBranchId: values.collectionAtBranchId,
          receiptDate: values.receiptDate,
          collectionAgentId: values.collectionAgentId,
        },
      });
      setLinkedMember(null);
      setAddress('');
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save advance receipt.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ReceiptText size={18} />}
      title={isEdit ? 'Edit Advance Receipt' : 'New Advance Receipt'}
      subtitle="Transactions → Members → Advance Receipts"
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
          {({ values, errors, touched, setFieldValue, isSubmitting, status }) => {
            const showCheque = isChequeMode(values.mode);
            const invalid = (name: keyof MemberReceiptFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const amount = num(values.receiptAmount);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Receipt Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="collectionAtBranchId">Collection At</ReqLabel>
                          <Field
                            as="select"
                            id="collectionAtBranchId"
                            name="collectionAtBranchId"
                            className={`form-select${invalid('collectionAtBranchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              void setFieldValue('collectionAtBranchId', event.target.value);
                              if (!values.branchId) void setFieldValue('branchId', event.target.value);
                            }}
                          >
                            <option value="">Select branch</option>
                            {branches.map((branch) => (
                              <option key={branch.branchID} value={String(branch.branchID)}>
                                {branch.branchName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="collectionAtBranchId" />
                        </div>
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              void setFieldValue('branchId', event.target.value);
                              if (!values.collectionAtBranchId) {
                                void setFieldValue('collectionAtBranchId', event.target.value);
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
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="mode">Mode</ReqLabel>
                          <Field
                            as="select"
                            id="mode"
                            name="mode"
                            className={`form-select${invalid('mode')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const mode = event.target.value;
                              void setFieldValue('mode', mode);
                              if (mode === 'Cash') {
                                void setFieldValue('debitToLabel', 'CASH ON HAND');
                                void setFieldValue('chequeNumber', '');
                                void setFieldValue('chequeDate', '');
                                void setFieldValue('chequeBank', '');
                                void setFieldValue('chequePlace', '');
                                void setFieldValue('chequeAmount', '');
                              } else if (values.debitToLabel === 'CASH ON HAND') {
                                void setFieldValue('debitToLabel', '');
                              }
                            }}
                          >
                            {ADVANCE_MODES.map((mode) => (
                              <option key={mode} value={mode}>
                                {mode}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="mode" />
                        </div>
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="receiptDate">Date Of Receipt</ReqLabel>
                          <Field
                            id="receiptDate"
                            name="receiptDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('receiptDate')}`}
                          />
                          <MasterFieldError name="receiptDate" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="receiptSeries">Receipt Series</ReqLabel>
                          <Field
                            id="receiptSeries"
                            name="receiptSeries"
                            maxLength={10}
                            placeholder="e.g. A"
                            className={`form-control${invalid('receiptSeries')}`}
                          />
                          <MasterFieldError name="receiptSeries" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="receiptNo">Receipt No</ReqLabel>
                          <Field
                            id="receiptNo"
                            name="receiptNo"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="Auto if blank"
                            className={`form-control${invalid('receiptNo')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptNo', event.target.value.replace(/\D/g, ''))
                            }
                          />
                          <MasterFieldError name="receiptNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="trNo">TR No</ReqLabel>
                          <Field
                            id="trNo"
                            name="trNo"
                            maxLength={20}
                            className={`form-control${invalid('trNo')}`}
                          />
                          <MasterFieldError name="trNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel required={Boolean(values.trNo.trim())} htmlFor="trDate">
                            TR Date
                          </ReqLabel>
                          <Field
                            id="trDate"
                            name="trDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('trDate')}`}
                          />
                          <MasterFieldError name="trDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<UserRound size={15} />}
                      title="Subscriber"
                      hint="Type at least 2 letters to search existing members, or enter a new name."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12">
                          <ReqLabel required htmlFor="subscriberName">Subscriber</ReqLabel>
                          <div className="rc-lookup">
                            <Search size={15} className="rc-lookup-icon" aria-hidden="true" />
                            <Field
                              id="subscriberName"
                              name="subscriberName"
                              autoComplete="off"
                              maxLength={100}
                              placeholder="Search member name or code"
                              className={`form-control${invalid('subscriberName')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                const value = event.target.value;
                                setLinkedMember(null);
                                setAddress('');
                                void setFieldValue('subscriberName', value);
                                void setFieldValue('subscriberCode', '');
                                searchMembers(value);
                              }}
                              onBlur={() => window.setTimeout(() => setMemberOptions([]), 200)}
                            />
                            {searching || memberOptions.length ? (
                              <div className="rc-lookup-menu" role="listbox">
                                {searching ? (
                                  <div className="rc-lookup-empty">Searching…</div>
                                ) : (
                                  memberOptions.map((member) => (
                                    <button
                                      key={member.memberId}
                                      type="button"
                                      role="option"
                                      aria-selected={false}
                                      className="rc-lookup-item"
                                      onMouseDown={(event) => event.preventDefault()}
                                      onClick={() => void applyMember(member, setFieldValue)}
                                    >
                                      <strong>{member.memberName}</strong>
                                      {member.memberCode ? <span>{member.memberCode}</span> : null}
                                    </button>
                                  ))
                                )}
                              </div>
                            ) : null}
                          </div>
                          <MasterFieldError name="subscriberName" />
                          {linkedMember ? (
                            <span className="mc-badge is-success mt-2 d-inline-block">
                              Linked to member {linkedMember.memberCode || `#${linkedMember.memberId}`}
                            </span>
                          ) : null}
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="collectionAgentId">Collection Agent</ReqLabel>
                          <Field
                            as="select"
                            id="collectionAgentId"
                            name="collectionAgentId"
                            className="form-select"
                          >
                            <option value="">Select agent</option>
                            {agents.map((agent) => (
                              <option key={agent.agentId} value={String(agent.agentId)}>
                                {agent.agentName}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="debitToLabel">Debit To</ReqLabel>
                          <Field
                            id="debitToLabel"
                            name="debitToLabel"
                            maxLength={100}
                            placeholder={showCheque ? 'Bank account' : 'CASH ON HAND'}
                            className={`form-control${invalid('debitToLabel')}`}
                          />
                          <MasterFieldError name="debitToLabel" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<IndianRupee size={15} />} title="Receipt Amount">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6 col-lg-4">
                          <ReqLabel required htmlFor="receiptAmount">Receipt Amount (₹)</ReqLabel>
                          <Field
                            id="receiptAmount"
                            name="receiptAmount"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('receiptAmount')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptAmount', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="receiptAmount" />
                        </div>
                      </div>
                    </MasterSection>

                    {showCheque ? (
                      <MasterSection
                        icon={<Landmark size={15} />}
                        title={values.mode === 'RTGS/NEFT' ? 'RTGS / NEFT Details' : 'Cheque / DD Details'}
                      >
                        <div className="row g-2 g-md-3">
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel required htmlFor="chequeNumber">
                              {values.mode === 'RTGS/NEFT' ? 'UTR / Reference No' : 'Cheque / DD No'}
                            </ReqLabel>
                            <Field
                              id="chequeNumber"
                              name="chequeNumber"
                              maxLength={values.mode === 'RTGS/NEFT' ? 22 : 6}
                              inputMode={values.mode === 'RTGS/NEFT' ? 'text' : 'numeric'}
                              className={`form-control${invalid('chequeNumber')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue(
                                  'chequeNumber',
                                  values.mode === 'RTGS/NEFT'
                                    ? event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                                    : event.target.value.replace(/\D/g, '')
                                )
                              }
                            />
                            <MasterFieldError name="chequeNumber" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel required htmlFor="chequeDate">
                              {values.mode === 'RTGS/NEFT' ? 'Transfer Date' : 'Cheque / DD Date'}
                            </ReqLabel>
                            <Field
                              id="chequeDate"
                              name="chequeDate"
                              type="date"
                              className={`form-control${invalid('chequeDate')}`}
                            />
                            <MasterFieldError name="chequeDate" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel required htmlFor="chequeBank">Bank</ReqLabel>
                            <Field
                              id="chequeBank"
                              name="chequeBank"
                              maxLength={100}
                              className={`form-control${invalid('chequeBank')}`}
                            />
                            <MasterFieldError name="chequeBank" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-4">
                            <ReqLabel htmlFor="chequePlace">Place</ReqLabel>
                            <Field
                              id="chequePlace"
                              name="chequePlace"
                              maxLength={60}
                              className={`form-control${invalid('chequePlace')}`}
                            />
                            <MasterFieldError name="chequePlace" />
                          </div>
                          {values.mode === 'DD/Cheque' ? (
                            <div className="col-12 col-lg-8 d-flex align-items-end">
                              <div className="mc-choice-group">
                                <label className="mc-choice">
                                  <Field type="checkbox" name="chequeNonLocal" />
                                  <span>Non Local</span>
                                </label>
                                <label className="mc-choice">
                                  <Field type="checkbox" name="sameCheque" />
                                  <span>Same Cheque</span>
                                </label>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </MasterSection>
                    ) : null}

                    <MasterSection icon={<NotebookPen size={15} />} title="Remarks">
                      <Field
                        id="reason"
                        name="reason"
                        as="textarea"
                        rows={2}
                        maxLength={250}
                        placeholder="Reason / remarks (optional)"
                        className={`form-control${invalid('reason')}`}
                      />
                      <MasterFieldError name="reason" />
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <UserRound size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {values.subscriberName.trim() || 'No subscriber entered'}
                          </div>
                          <div className="rc-side-sub">
                            {linkedMember
                              ? `Member ${linkedMember.memberCode || `#${linkedMember.memberId}`}`
                              : values.subscriberName.trim()
                                ? 'Not linked to a member record'
                                : 'Search and pick a member'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>This Receipt</span>
                          <strong>₹{money(amount)}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Total Collected</span>
                          <strong>₹{money(amount)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Adjusted</span>
                          <strong>₹{money(0)}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Balance</span>
                          <strong>₹{money(amount)}</strong>
                        </div>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Mode</dt>
                        <dd>{values.mode || '—'}</dd>
                        <dt>Debit To</dt>
                        <dd>{values.debitToLabel || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{address || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Receipt' : 'Save & New'}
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
