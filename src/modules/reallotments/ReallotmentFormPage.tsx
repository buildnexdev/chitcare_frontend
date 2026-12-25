/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the reallotment form page for the reallotments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Repeat, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import { LoadingSpinner } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildReallotmentPayload,
  emptyReallotmentForm,
  reallotmentApi,
  recordToReallotmentForm,
  type ReallotmentFormValues,
} from '../../services/reallotmentService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/re-allotment-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the dateOnly type.
*/
const dateOnly = (value: unknown) => (value ? String(value).slice(0, 10) : '');

const clearedPosition: Partial<ReallotmentFormValues> = {
  groupMemberId: '',
  subscriberName: '',
  enrollmentDate: '',
  memberAddress: '',
  removedDate: '',
  removalId: '',
  removalAuthorizedBy: '',
  removalReasons: '',
  removalSubscriptionAmount: '0',
  removalCharges: '0',
  removalBoc: '0',
  removalNetPayable: '0',
  runningInstallment: '',
  subPayable: '0',
  paidAmount: '0',
  balancePayable: '0',
  prevOtherCharges: '0',
  netPayable: '0',
  paidUpTo: '',
  memberStatus: '',
};

/*
 * This function is used to define the previewToForm type.
*/
const previewToForm = (preview: Record<string, unknown>): Partial<ReallotmentFormValues> => ({
  groupMemberId: String(preview.groupMemberId ?? ''),
  subscriberName: (preview.subscriberName as string) || '',
  enrollmentDate: dateOnly(preview.enrollmentDate),
  memberAddress: (preview.memberAddress as string) || '',
  removedDate: dateOnly(preview.removedDate),
  removalId: preview.removalId ? String(preview.removalId) : '',
  removalAuthorizedBy: (preview.removalAuthorizedBy as string) || '',
  removalReasons: (preview.removalReasons as string) || '',
  removalSubscriptionAmount: String(preview.removalSubscriptionAmount ?? 0),
  removalCharges: String(preview.removalCharges ?? 0),
  removalBoc: String(preview.removalBoc ?? 0),
  removalNetPayable: String(preview.removalNetPayable ?? 0),
  runningInstallment: (preview.runningInstallment as string) || '',
  subPayable: String(preview.subPayable ?? 0),
  paidAmount: String(preview.paidAmount ?? 0),
  balancePayable: String(preview.balancePayable ?? 0),
  prevOtherCharges: String(preview.prevOtherCharges ?? 0),
  netPayable: String(preview.netPayable ?? 0),
  paidUpTo: (preview.paidUpTo as string) || '',
  memberStatus: (preview.memberStatus as string) || '',
  ...(preview.branchId ? { branchId: String(preview.branchId) } : {}),
});

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isEdit: boolean) =>
  Yup.object({
    branchId: Yup.string().required('Branch is required'),
    groupId: Yup.string().required('Group is required'),
    ticketNumber: Yup.string().trim().required('Ticket is required').max(40, 'Max 40 characters'),
    groupMemberId: isEdit
      ? Yup.string()
      : Yup.string().required('Removal details could not be loaded for this ticket'),
    reallotmentDate: Yup.string()
      .required('Re-allotment date is required')
      .test('not-future', 'Re-allotment date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      )
      .test('after-removal', 'Re-allotment date cannot be before the removal date', function (value) {
        const removed = String(this.parent.removedDate ?? '');
        return !value || !removed || value >= removed;
      })
      .test('after-enrol', 'Re-allotment date cannot be before the enrollment date', function (value) {
        const enrolled = String(this.parent.enrollmentDate ?? '');
        return !value || !enrolled || value >= enrolled;
      }),
    authorizedBy: Yup.string()
      .trim()
      .max(60, 'Max 60 characters')
      .matches(/^[A-Za-z .'-]*$/, "Only letters, spaces and . ' -"),
    remarks: Yup.string().trim().max(250, 'Max 250 characters'),
  });

/*
 * This function is used to define the ReallotmentFormPage type.
*/
export default function ReallotmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reallotmentId = id ? Number(id) : null;
  const isEdit = reallotmentId !== null && !Number.isNaN(reallotmentId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<ReallotmentFormValues>(emptyReallotmentForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const schema = useMemo(() => buildSchema(isEdit), [isEdit]);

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

  useEffect(() => {
    if (!isEdit || reallotmentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await reallotmentApi.get(reallotmentId);
        if (cancelled) return;
        const form = recordToReallotmentForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load re-allotment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, reallotmentId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<ReallotmentFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await reallotmentApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      setValues(previewToForm(preview));
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load removal details.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: ReallotmentFormValues, helpers: FormikHelpers<ReallotmentFormValues>) => {
    const blank = emptyReallotmentForm();
    const next: ReallotmentFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      reallotmentDate: values.reallotmentDate || blank.reallotmentDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: ReallotmentFormValues,
    helpers: FormikHelpers<ReallotmentFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildReallotmentPayload(values);
      if (isEdit && reallotmentId) {
        await reallotmentApi.update(reallotmentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Re-allotment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await reallotmentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Subscriber ${values.subscriberName} (ticket ${values.ticketNumber}) re-allotted successfully.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save re-allotment.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Re Allotment Entry' : 'Re Allotment Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading re-allotment…" size="sm" />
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
          const patch = (next: Partial<ReallotmentFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.groupMemberId) && !loadingPreview;
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Repeat size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity="reallotment"
                  label="Reallotment Code"
                  recordId={reallotmentId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Repeat size={15} aria-hidden="true" />
                      Re Allotment
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                            disabled={isEdit || !values.branchId}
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
                            {({
                              field,
                            }: {
                              field: {
                                name: string;
                                value: string;
                                onChange: (event: ChangeEvent<HTMLInputElement>) => void;
                                onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                              };
                            }) => (
                              <input
                                {...field}
                                type="text"
                                disabled={isEdit || !values.groupId || loadingTickets}
                                aria-label="Ticket number"
                                list="reallotment-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="reallotment-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? (
                                <option key={ticket.groupMemberId} value={value} />
                              ) : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber ? <EntryError name="groupMemberId" /> : null}
                      </EntryRow>
                      <EntryRow label="Subscriber">
                        <input
                          readOnly
                          value={loadingPreview ? 'Loading…' : values.subscriberName}
                          aria-label="Subscriber"
                        />
                      </EntryRow>
                      <EntryRow label="Reallotment Date" required>
                        <DateField name="reallotmentDate" />
                        <EntryError name="reallotmentDate" />
                      </EntryRow>
                      <EntryRow label="Authorized By">
                        <Field name="authorizedBy" maxLength={60} />
                        <EntryError name="authorizedBy" />
                      </EntryRow>
                      <EntryRow label="Remarks">
                        <Field name="remarks" as="textarea" rows={3} maxLength={250} />
                        <EntryError name="remarks" />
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
                        <span>Name</span>
                        <strong>{loadingPreview ? 'Loading…' : values.subscriberName || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong style={{ whiteSpace: 'pre-wrap' }}>
                          {values.memberAddress || '—'}
                        </strong>
                      </div>
                    </div>
                  </section>
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Removal Details
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Date Of Enrol</span>
                        <strong>{loaded ? formatDate(values.enrollmentDate) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Date Of Removed</span>
                        <strong>{loaded ? formatDate(values.removedDate) : '—'}</strong>
                      </div>
                    </div>
                  </section>
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Member Status
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Runn. Inst</span>
                        <strong>{loaded ? values.runningInstallment || '—' : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Sub. Payable</span>
                        <strong>{amountText(values.subPayable)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Paid Amount</span>
                        <strong>{amountText(values.paidAmount)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Balance Payable</span>
                        <strong>{amountText(values.balancePayable)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Prev.OtherCharges</span>
                        <strong>{amountText(values.prevOtherCharges)}</strong>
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
              printEntry.current = () => printTransactionSlip('Re Allotment Entry', [
                    ['Reallotment Date', formatDate(values.reallotmentDate)],
                    ['Ticket', values.ticketNumber],
                    ['Subscriber', values.subscriberName],
                    ['Authorized By', values.authorizedBy],
                    ['Remarks', values.remarks],
                    ['Net Payable', loaded ? money(num(values.netPayable)) : '—'],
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
