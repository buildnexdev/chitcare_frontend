/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form submission form page for the surety form submissions.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileCheck2, Ticket } from 'lucide-react';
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
  buildSuretyFormSubmissionPayload,
  emptySuretyFormSubmissionForm,
  recordToSuretyFormSubmissionForm,
  suretyFormSubmissionApi,
  type SuretyFormSubmissionFormValues,
} from '../../services/suretyFormSubmissionService';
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

const LIST_PATH = '/transactions/guarantors/surety-forms-submission-entry-list';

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
  prizedSubscriber: Yup.string().trim().max(150, 'Max 150 characters'),
  issueDate: notFuture('Issue date'),
  submissionDate: notFuture('Submission date')
    .required('Submission date is required')
    .test('after-issue', 'Submission date cannot be before the issue date', function (value) {
      const issued = String(this.parent.issueDate ?? '').slice(0, 10);
      return !value || !issued || value >= issued;
    }),
  approvalDate: notFuture('Approval date').test(
    'after-submission',
    'Approval date cannot be before the submission date',
    function (value) {
      const submitted = String(this.parent.submissionDate ?? '');
      return !value || !submitted || value >= submitted;
    }
  ),
  guarantors: Yup.array().min(1, 'Add at least one guarantor'),
});

const createSchema = editSchema.shape({
  prizedSubscriber: Yup.string()
    .trim()
    .max(150, 'Max 150 characters')
    .required('Prized subscriber could not be loaded for this ticket'),
});

/*
 * This function is used to define the SourceIssue type.
*/
type SourceIssue = { issueId: number | null; loaded: boolean };

/*
 * This function is used to define the SuretyFormSubmissionFormPage type.
*/
export default function SuretyFormSubmissionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const submissionId = id ? Number(id) : null;
  const isEdit = submissionId !== null && !Number.isNaN(submissionId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SuretyFormSubmissionFormValues>(() => ({
    ...emptySuretyFormSubmissionForm(),
    submissionDate: todayIso(),
  }));
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [source, setSource] = useState<SourceIssue>({ issueId: null, loaded: false });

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
    if (!isEdit || submissionId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suretyFormSubmissionApi.get(submissionId);
        if (cancelled) return;
        const form = recordToSuretyFormSubmissionForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load submission.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, submissionId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    patch: (next: Partial<SuretyFormSubmissionFormValues>) => void,
    replaceGuarantors: boolean
  ) => {
    setPreviewError(null);
    setSource({ issueId: null, loaded: false });
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    setLoadingPreview(true);
    try {
      const preview = await suretyFormSubmissionApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      patch({
        prizedSubscriber: (preview.prizedSubscriber as string) || '',
        issueDate: preview.issueDate ? String(preview.issueDate).slice(0, 10) : '',
        ...(replaceGuarantors && Array.isArray(preview.guarantors)
          ? { guarantors: preview.guarantors as SuretyGuarantorLine[] }
          : {}),
      });
      setSource({
        issueId: preview.sourceIssueId != null ? Number(preview.sourceIssueId) : null,
        loaded: true,
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load submission preview.'));
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: SuretyFormSubmissionFormValues, helpers: FormikHelpers<SuretyFormSubmissionFormValues>) => {
    const blank = emptySuretyFormSubmissionForm();
    const next: SuretyFormSubmissionFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      submissionDate: values.submissionDate || blank.submissionDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setSource({ issueId: null, loaded: false });
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuretyFormSubmissionFormValues,
    helpers: FormikHelpers<SuretyFormSubmissionFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSuretyFormSubmissionPayload(values);
      if (isEdit && submissionId) {
        await suretyFormSubmissionApi.update(submissionId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Surety form submission updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suretyFormSubmissionApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Surety form submission saved for ${values.prizedSubscriber || `ticket ${values.ticketNumber}`}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save submission.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit P.S. Surety Form Submission' : 'P.S. Surety Form Submission';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading surety form submission…" size="sm" />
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
          const patch = (next: Partial<SuretyFormSubmissionFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const group = allGroups.find((row) => String(row.groupId) === values.groupId);
          const clearTicket = { ticketNumber: '', prizedSubscriber: '', issueDate: '', guarantors: [] };

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <FileCheck2 size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="suretySubmission" label="Surety Code" recordId={submissionId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}
              {!isEdit && source.loaded && source.issueId === null ? (
                <div className="cg-entry-alert">
                  No active surety form issue was found for this ticket — add the guarantors manually
                  below.
                </div>
              ) : null}

              <div className="rc-surety-stack">
                <section>
                  <h3 className="cg-entry-section-head">
                    <Ticket size={15} aria-hidden="true" />
                    P.S. Surety Form Submission
                  </h3>
                  <div className="rc-surety-grid">
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            patch({ branchId: event.target.value, groupId: '', ...clearTicket });
                            setTickets([]);
                            setPreviewError(null);
                            setSource({ issueId: null, loaded: false });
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
                      <EntryRow label="Chit Reference" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ...clearTicket });
                              setPreviewError(null);
                              setSource({ issueId: null, loaded: false });
                              void loadTickets(groupId);
                            }}
                          >
                            <option value="">
                              {values.branchId ? 'Select group' : 'Select branch first'}
                            </option>
                            {groupsForBranch(values.branchId).map((row) => (
                              <option key={row.groupId} value={String(row.groupId)}>
                                {row.groupCode}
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
                                list="surety-submission-tickets"
                                onChange={(event) => {
                                  const ticketNumber = event.target.value;
                                  field.onChange(event);
                                  patch({
                                    ticketNumber,
                                    prizedSubscriber: '',
                                    issueDate: '',
                                    ...(isEdit ? {} : { guarantors: [] }),
                                  });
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
                          <datalist id="surety-submission-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                      </EntryRow>
                      <EntryRow label="Prized Subscriber" required={!isEdit}>
                        <input
                          type="text"
                          value={loadingPreview ? 'Loading…' : values.prizedSubscriber}
                          readOnly
                          aria-label="Prized Subscriber"
                        />
                        {values.ticketNumber ? <EntryError name="prizedSubscriber" /> : null}
                      </EntryRow>
                    </div>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Issue Date">
                        <DateField name="issueDate" disabled />
                        <EntryError name="issueDate" />
                      </EntryRow>
                      <EntryRow label="Submission Date" required>
                        <DateField name="submissionDate" />
                        <EntryError name="submissionDate" />
                      </EntryRow>
                      <EntryRow label="Approval Date">
                        <DateField name="approvalDate" />
                        <EntryError name="approvalDate" />
                      </EntryRow>
                    </div>
                  </div>
                </section>

                <SuretyGuarantorLines title="Guarantors Selection" dateLabel="Verify Date" />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('P.S. Surety Form Submission', [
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
