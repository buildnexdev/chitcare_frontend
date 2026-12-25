/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form approval form page for the surety form approvals.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { ShieldCheck, Ticket } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { LoadingSpinner } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import type { SuretyGuarantorLine } from '../../services/suretyFormIssueService';
import {
  buildSuretyFormApprovalPayload,
  emptySuretyFormApprovalForm,
  recordToSuretyFormApprovalForm,
  suretyFormApprovalApi,
  type SuretyFormApprovalFormValues,
} from '../../services/suretyFormApprovalService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { todayIso } from '../member-receipts/receiptFormUtils';
import SuretyGuarantorLines from '../surety-form-issues/SuretyGuarantorLines';

const LIST_PATH = '/transactions/guarantors/surety-forms-approval-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the notFuture type.
*/
const notFuture = (label: string) =>
  Yup.string().test('not-future', `${label} cannot be in the future`, (value) =>
    !value ? true : value <= todayIso()
  );

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  submissionDate: notFuture('Submission date').test(
    'after-issue',
    'Submission date cannot be before the issue date',
    function (value) {
      const issued = this.parent.issueDate as string;
      return !value || !issued || value >= issued;
    }
  ),
  approvalDate: notFuture('Approval date')
    .required('Approval date is required')
    .test('after-submission', 'Approval date cannot be before the submission date', function (value) {
      const submitted = this.parent.submissionDate as string;
      return !value || !submitted || value >= submitted;
    }),
  guarantors: Yup.array().min(1, 'Add at least one guarantor'),
});

const createSchema = editSchema.shape({
  prizedSubscriber: Yup.string()
    .trim()
    .required('Subscriber could not be loaded for this ticket'),
});

const clearedPreview = {
  prizedSubscriber: '',
  issueDate: '',
  submissionDate: '',
};

/*
 * This function is used to define the SuretyFormApprovalFormPage type.
*/
export default function SuretyFormApprovalFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const approvalId = id ? Number(id) : null;
  const isEdit = approvalId !== null && !Number.isNaN(approvalId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SuretyFormApprovalFormValues>(
    emptySuretyFormApprovalForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [hasSubmission, setHasSubmission] = useState(false);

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
    if (!isEdit || approvalId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suretyFormApprovalApi.get(approvalId);
        if (cancelled) return;
        const form = recordToSuretyFormApprovalForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load approval.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, approvalId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    patch: (next: Partial<SuretyFormApprovalFormValues>) => void,
    replaceGuarantors: boolean
  ) => {
    setPreviewError(null);
    setHasSubmission(false);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    setLoadingPreview(true);
    try {
      const preview = await suretyFormApprovalApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      const submitted = Boolean(preview.sourceSubmissionId);
      setHasSubmission(submitted);
      if (!submitted && !isEdit) {
        setPreviewError(
          'No surety form submission found for this ticket. Enter the Surety Form Submission first.'
        );
      }
      patch({
        prizedSubscriber: (preview.prizedSubscriber as string) || '',
        issueDate: (preview.issueDate as string) || '',
        submissionDate: (preview.submissionDate as string) || '',
        ...(replaceGuarantors && Array.isArray(preview.guarantors)
          ? { guarantors: preview.guarantors as SuretyGuarantorLine[] }
          : {}),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load approval preview.'));
      patch(clearedPreview);
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: SuretyFormApprovalFormValues, helpers: FormikHelpers<SuretyFormApprovalFormValues>) => {
    const blank = emptySuretyFormApprovalForm();
    const next: SuretyFormApprovalFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      approvalDate: values.approvalDate || blank.approvalDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setHasSubmission(false);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuretyFormApprovalFormValues,
    helpers: FormikHelpers<SuretyFormApprovalFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    if (!isEdit && !hasSubmission) {
      helpers.setStatus(
        'No surety form submission found for this ticket. Enter the Surety Form Submission first.'
      );
      helpers.setSubmitting(false);
      return;
    }
    try {
      const payload = buildSuretyFormApprovalPayload(values);
      if (isEdit && approvalId) {
        await suretyFormApprovalApi.update(approvalId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Surety form approval updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suretyFormApprovalApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Surety form approval saved for ${values.prizedSubscriber}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save approval.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit P.S. Surety Form Approval' : 'P.S. Surety Form Approval';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading surety form approval…" size="sm" />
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
        validationSchema={isEdit ? editSchema : createSchema}
        onSubmit={handleSubmit}
      >
        {({ values, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<SuretyFormApprovalFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const group = allGroups.find((item) => String(item.groupId) === values.groupId);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ShieldCheck size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="suretyApproval" label="Surety Code" recordId={approvalId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-surety-stack">
                <section>
                  <h3 className="cg-entry-section-head">
                    <Ticket size={15} aria-hidden="true" />
                    P.S. Surety Form Approval
                  </h3>
                  <div className="rc-surety-grid">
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
                              ...clearedPreview,
                            });
                            setTickets([]);
                            setPreviewError(null);
                            setHasSubmission(false);
                          }}
                        >
                          <option value="">Select branch</option>
                          {branches.map((item) => (
                            <option key={item.branchID} value={String(item.branchID)}>
                              {item.branchName}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Chit Reference" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '', ...clearedPreview });
                              setPreviewError(null);
                              setHasSubmission(false);
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'Select group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((item) => (
                              <option key={item.groupId} value={String(item.groupId)}>
                                {item.groupCode}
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
                                list="surety-approval-tickets"
                                onChange={(event) => {
                                  const ticketNumber = event.target.value;
                                  field.onChange(event);
                                  patch({ ticketNumber, ...clearedPreview });
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    ticketNumber,
                                    patch,
                                    !isEdit
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch,
                                    !isEdit
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="surety-approval-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber && !loadingPreview ? (
                          <EntryError name="prizedSubscriber" />
                        ) : null}
                      </EntryRow>
                      <EntryRow label="Prized Subscriber">
                        <input
                          type="text"
                          value={loadingPreview ? 'Loading…' : values.prizedSubscriber}
                          readOnly
                          aria-label="Prized Subscriber"
                        />
                      </EntryRow>
                    </div>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Issue Date">
                        <DateField name="issueDate" disabled />
                      </EntryRow>
                      <EntryRow label="Submission Date">
                        <DateField name="submissionDate" />
                        <EntryError name="submissionDate" />
                      </EntryRow>
                      <EntryRow label="Approval Date" required>
                        <DateField name="approvalDate" />
                        <EntryError name="approvalDate" />
                      </EntryRow>
                    </div>
                  </div>
                </section>

                <SuretyGuarantorLines title="Guarantors Selection" dateLabel="Verify Date" />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('P.S. Surety Form Approval', [
                    [
                      'Branch',
                      branches.find((row) => String(row.branchID) === values.branchId)?.branchName || '',
                    ],
                    ['Chit Reference', `${group?.groupCode || ''} ${values.ticketNumber}`.trim()],
                    ['Prized Subscriber', values.prizedSubscriber],
                    ['Issue Date', formatDate(values.issueDate)],
                    ['Submission Date', formatDate(values.submissionDate)],
                    ['Approval Date', formatDate(values.approvalDate)],
                    [
                      'Guarantors',
                      values.guarantors.map((row) => row.guarantorName).filter(Boolean).join(', '),
                    ],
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
