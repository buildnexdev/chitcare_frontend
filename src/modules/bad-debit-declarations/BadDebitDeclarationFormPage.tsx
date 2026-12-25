/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bad debit declaration form page for the bad debit declarations.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { ShieldAlert, UserRound, Wallet } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import { LoadingSpinner } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  badDebitDeclarationApi,
  buildBadDebitDeclarationPayload,
  emptyBadDebitDeclarationForm,
  recordToBadDebitDeclarationForm,
  type BadDebitDeclarationFormValues,
} from '../../services/badDebitDeclarationService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/bad-debit-declaration-entry-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const clearedPosition = {
  groupMemberId: '',
  subscriberName: '',
  enrollmentDate: '',
  memberAddress: '',
  paidUpTo: '',
  subscriptionAmount: '0',
  charges: '0',
  boc: '0',
  fortified: '0',
  netPayable: '0',
  ucpl: '',
  mrcl: '',
};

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
      : Yup.string().required('Subscriber position could not be loaded for this ticket'),
    declareDate: Yup.string()
      .required('Declare date is required')
      .test('not-future', 'Declare date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      )
      .test('after-enrol', 'Declare date cannot be before the enrollment date', function (value) {
        const enrolled = String(this.parent.enrollmentDate ?? '').slice(0, 10);
        return !value || !enrolled || value >= enrolled;
      }),
    makePayment: Yup.boolean(),
    authorizedBy: Yup.string()
      .trim()
      .max(120, 'Max 120 characters')
      .matches(/^[A-Za-z .'-]*$/, "Only letters, spaces and . ' -")
      .when('makePayment', ([makePayment], field) =>
        makePayment
          ? field.required('Authorized By is required to make payment').min(2, 'Enter a valid name')
          : field
      ),
    reasons: Yup.string()
      .trim()
      .required('Reason for declaring bad debt is required')
      .min(5, 'Enter at least 5 characters')
      .max(500, 'Max 500 characters'),
  });

/*
 * This function is used to define the previewToPatch type.
*/
const previewToPatch = (
  preview: Record<string, unknown>
): Partial<BadDebitDeclarationFormValues> => ({
  groupMemberId: String(preview.groupMemberId ?? ''),
  subscriberName: (preview.subscriberName as string) || '',
  enrollmentDate: preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '',
  memberAddress: (preview.memberAddress as string) || '',
  paidUpTo: (preview.paidUpTo as string) || '',
  subscriptionAmount: String(preview.subscriptionAmount ?? 0),
  charges: String(preview.charges ?? 0),
  boc: String(preview.boc ?? 0),
  fortified: String(preview.fortified ?? 0),
  netPayable: String(preview.netPayable ?? 0),
  ucpl: (preview.ucpl as string) || '',
  mrcl: (preview.mrcl as string) || '',
  ...(preview.branchId ? { branchId: String(preview.branchId) } : {}),
});

/*
 * This function is used to define the BadDebitDeclarationFormPage type.
*/
export default function BadDebitDeclarationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const declarationId = id ? Number(id) : null;
  const isEdit = declarationId !== null && !Number.isNaN(declarationId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<BadDebitDeclarationFormValues>(
    emptyBadDebitDeclarationForm()
  );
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
    if (!isEdit || declarationId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await badDebitDeclarationApi.get(declarationId);
        if (!cancelled) {
          const form = recordToBadDebitDeclarationForm(record);
          setInitialValues(form);
          if (form.groupId) void loadTickets(form.groupId);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bad debtor declaration.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, declarationId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<BadDebitDeclarationFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await badDebitDeclarationApi.preview(Number(groupId), ticketNumber.trim());
      setValues(previewToPatch(preview));
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load subscriber position.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: BadDebitDeclarationFormValues, helpers: FormikHelpers<BadDebitDeclarationFormValues>) => {
    const blank = emptyBadDebitDeclarationForm();
    const next: BadDebitDeclarationFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      declareDate: values.declareDate || blank.declareDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: BadDebitDeclarationFormValues,
    helpers: FormikHelpers<BadDebitDeclarationFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildBadDebitDeclarationPayload(values);
      if (isEdit && declarationId) {
        await badDebitDeclarationApi.update(declarationId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Bad debtor declaration updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await badDebitDeclarationApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Bad debtor declaration saved for ${values.subscriberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bad debtor declaration.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Bad Debtor Declaration' : 'Bad Debtor Declaration Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading bad debtor declaration…" size="sm" />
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
          const patch = (next: Partial<BadDebitDeclarationFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const loaded = Boolean(values.groupMemberId) && !loadingPreview;
          const amountText = (value: string) => (loaded ? money(num(value)) : '—');

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ShieldAlert size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity="badDebit"
                  label="Declaration Code"
                  recordId={declarationId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <ShieldAlert size={15} aria-hidden="true" />
                      Bad Debtor Declaration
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
                                list="bad-debit-tickets"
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
                          <datalist id="bad-debit-tickets">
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
                      <EntryRow label="Declare Date" required>
                        <DateField name="declareDate" />
                        <EntryError name="declareDate" />
                      </EntryRow>
                      <EntryRow label="Payment">
                        <label className="cg-entry-check">
                          <Field type="checkbox" name="makePayment" />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">
                            Make Payment for this Transaction
                          </span>
                        </label>
                        <EntryError name="makePayment" />
                      </EntryRow>
                      <EntryRow label="Authorized By" required={values.makePayment}>
                        <Field name="authorizedBy" maxLength={120} />
                        <EntryError name="authorizedBy" />
                      </EntryRow>
                      <EntryRow label="Reasons" required>
                        <Field name="reasons" as="textarea" rows={3} maxLength={500} />
                        <EntryError name="reasons" />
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
                        <strong>{loaded ? formatDate(values.enrollmentDate) : '—'}</strong>
                      </div>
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
                      <div className="rc-refund-line">
                        <span>UCPL</span>
                        <strong>{values.ucpl || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>MRCL</span>
                        <strong>{values.mrcl || '—'}</strong>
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
                        <span>BOC</span>
                        <strong>{amountText(values.boc)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Fortified</span>
                        <strong>{amountText(values.fortified)}</strong>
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
              printEntry.current = () => printTransactionSlip('Bad Debtor Declaration Entry', [
                    ['Declare Date', formatDate(values.declareDate)],
                    ['Ticket', values.ticketNumber],
                    ['Subscriber', values.subscriberName],
                    ['Authorized By', values.authorizedBy],
                    ['Reasons', values.reasons],
                    ['Paid Up To', values.paidUpTo],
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
