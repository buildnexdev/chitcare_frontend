/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the subscription refund form page for the subscription refunds.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Building2, Undo2, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildRefundPayload,
  emptySubscriptionRefundForm,
  recordToRefundForm,
  subscriptionRefundApi,
  type SubscriptionRefundFormValues,
} from '../../services/subscriptionRefundService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/subscription-refund-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  groupMemberId: Yup.string().required('Member position could not be loaded for this ticket'),
  refundDate: Yup.string()
    .required('Refund date is required')
    .test('not-future', 'Refund date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-enrol', 'Refund date cannot be before the enrollment date', function (value) {
      const enrolled = String(this.parent.enrollmentDate ?? '').slice(0, 10);
      return !value || !enrolled || value >= enrolled;
    }),
  makePayment: Yup.boolean(),
  authorizedBy: Yup.string()
    .trim()
    .max(60, 'Max 60 characters')
    .matches(/^[A-Za-z .'-]*$/, 'Only letters, spaces and . \' -')
    .when('makePayment', ([makePayment], field) =>
      makePayment ? field.required('Authorized By is required to make payment').min(2, 'Enter a valid name') : field
    ),
  reasons: Yup.string()
    .trim()
    .required('Reason for refund is required')
    .min(5, 'Enter at least 5 characters')
    .max(250, 'Max 250 characters'),
  netPayable: Yup.string().test(
    'payable',
    'Net payable is zero — there is nothing to refund',
    function (value) {
      return !this.parent.makePayment || !this.parent.groupMemberId || num(value) > 0;
    }
  ),
});

const clearedPosition = {
  groupMemberId: '',
  subscriberName: '',
  fatherHusbandName: '',
  enrollmentDate: '',
  paidUpTo: '',
  subscriptionAmount: '0',
  charges: '0',
  netPayable: '0',
  memberAddress: '',
};

/*
 * This function is used to define the SubscriptionRefundFormPage type.
*/
export default function SubscriptionRefundFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const refundId = id ? Number(id) : null;
  const isEdit = refundId !== null && !Number.isNaN(refundId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SubscriptionRefundFormValues>(
    emptySubscriptionRefundForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const loadTickets = useCallback(async (groupId: string) => {
    if (!groupId) {
      setTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const result = await memberReceiptApi.groupMembers(Number(groupId));
      setTickets(result.data ?? []);
    } catch {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
    ]).then(([branchResult, groupResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
      if (!isEdit && branchRows.length === 1) {
        const only = String(branchRows[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
      }
    });
  }, [isEdit]);

  const loadPreview = async (
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<SubscriptionRefundFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await subscriptionRefundApi.preview(Number(groupId), ticketNumber.trim());
      setValues({
        groupMemberId: String(preview.groupMemberId),
        subscriberName: preview.subscriberName || '',
        fatherHusbandName: preview.fatherHusbandName || '',
        enrollmentDate: preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '',
        paidUpTo: preview.paidUpTo || '',
        subscriptionAmount: String(preview.subscriptionAmount ?? 0),
        charges: String(preview.charges ?? 0),
        netPayable: String(preview.netPayable ?? 0),
        memberAddress: preview.memberAddress || '',
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  useEffect(() => {
    if (!isEdit || refundId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await subscriptionRefundApi.get(refundId);
        if (cancelled) return;
        const form = recordToRefundForm(record);
        if (form.groupId && form.ticketNumber) {
          try {
            const preview = await subscriptionRefundApi.preview(Number(form.groupId), form.ticketNumber);
            form.fatherHusbandName = preview.fatherHusbandName || '';
            form.memberAddress = preview.memberAddress || form.memberAddress;
          } catch {
            form.fatherHusbandName = '';
          }
        }
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load subscription refund.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, refundId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );


  const resetForNew = async (values: SubscriptionRefundFormValues, helpers: FormikHelpers<SubscriptionRefundFormValues>) => {
    const blank = emptySubscriptionRefundForm();
    const next: SubscriptionRefundFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      refundDate: values.refundDate || blank.refundDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SubscriptionRefundFormValues,
    helpers: FormikHelpers<SubscriptionRefundFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildRefundPayload(values);
      if (isEdit && refundId) {
        await subscriptionRefundApi.update(refundId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Subscription refund updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await subscriptionRefundApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Subscription refund saved for ${values.subscriberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save subscription refund.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Subscription Refund' : 'New Subscription Refund';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading refund…" size="sm" />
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
        {({ values, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<SubscriptionRefundFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.groupMemberId);
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Undo2 size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="subscriptionRefund" label="Refund Code" recordId={refundId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      Subscription Refunds
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            patch({
                              branchId: event.target.value,
                              groupId: '',
                              ticketNumber: '',
                              ...clearedPosition,
                            });
                            setTickets([]);
                            setPreviewError(null);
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
                      <EntryRow label="Group & Ticket" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={!values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '', ...clearedPosition });
                              setPreviewError(null);
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'Select group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((group) => (
                              <option key={group.groupId} value={String(group.groupId)}>
                                {group.groupCode}
                              </option>
                            ))}
                          </Field>
                          <Field name="ticketNumber">
                            {({ field }: { field: { name: string; value: string; onChange: (event: ChangeEvent<HTMLInputElement>) => void; onBlur: (event: ChangeEvent<HTMLInputElement>) => void } }) => (
                              <input
                                {...field}
                                type="text"
                                disabled={!values.groupId || loadingTickets}
                                aria-label="Ticket number"
                                list="subscription-refund-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  void loadPreview(values.groupId, event.target.value, patch);
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadPreview(values.groupId, event.target.value, patch);
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="subscription-refund-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber ? <EntryError name="groupMemberId" /> : null}
                      </EntryRow>
                      <EntryRow label="Subscriber">
                        <input
                          type="text"
                          value={loadingPreview ? 'Loading…' : values.subscriberName}
                          readOnly
                          aria-label="Subscriber"
                        />
                      </EntryRow>
                      <EntryRow label="Refund Date" required>
                        <DateField name="refundDate" />
                        <EntryError name="refundDate" />
                      </EntryRow>
                      <EntryRow label="Payment">
                        <label className="cg-entry-check">
                          <Field type="checkbox" name="makePayment" />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">Make Payment for this Transaction</span>
                        </label>
                      </EntryRow>
                      <EntryRow label="Authorized By" required={values.makePayment}>
                        <Field name="authorizedBy" type="text" maxLength={60} />
                        <EntryError name="authorizedBy" />
                      </EntryRow>
                      <EntryRow label="Reasons" required>
                        <Field name="reasons" as="textarea" rows={3} maxLength={250} />
                        <EntryError name="reasons" />
                        <EntryError name="netPayable" />
                      </EntryRow>
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Member Information
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Enrol On</span>
                        <strong>{formatDate(values.enrollmentDate)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong>
                          {values.subscriberName || '—'}
                          {values.fatherHusbandName ? (
                            <>
                              <br />
                              {values.fatherHusbandName}
                            </>
                          ) : null}
                        </strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong>{values.memberAddress || '—'}</strong>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Position
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Paid Up To</span>
                        <strong>{values.paidUpTo || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Subscription</span>
                        <strong>{amountText(values.subscriptionAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Charges</span>
                        <strong>{amountText(values.charges)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Net Payable</span>
                        <strong>{amountText(values.netPayable)}</strong>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => window.print();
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
