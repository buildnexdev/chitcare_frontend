/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit pledge form page for the chit pledges.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { HandCoins, Layers, Ticket } from 'lucide-react';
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
import {
  buildChitPledgePayload,
  chitPledgeApi,
  emptyChitPledgeForm,
  recordToChitPledgeForm,
  type ChitPledgeFormValues,
  type ChitPledgeLine,
} from '../../services/chitPledgeService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  MAX_AMOUNT,
  money,
  num,
  sanitizeMoney,
  todayIso,
} from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/guarantors/chit-pledge-information-entry-list';
const PLEDGE_TYPES = ['Chit'];
const NAME_MAX = 180;
const DETAIL_MAX = 180;
const TICKET_MAX = 40;
const MONEY_RE = /^\d+(\.\d{1,2})?$/;
const TICKET_RE = /^[A-Za-z0-9/-]*$/;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  subscriberName: Yup.string()
    .trim()
    .required('Subscriber is required')
    .max(NAME_MAX, `Max ${NAME_MAX} characters`),
  pledgeDate: Yup.string()
    .required('Pledge date is required')
    .test('not-future', 'Pledge date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  pledgeType: Yup.string()
    .oneOf(PLEDGE_TYPES, 'Select a valid pledge type')
    .required('Pledge type is required'),
  lines: Yup.array().min(1, 'Add at least one pledge'),
});

const clearedLine = {
  holderSubscriberName: '',
  holderGroupId: '',
  holderGroupCode: '',
  holderTicket: '',
  lineDetail: '',
  linePledgeValue: '',
};

/*
 * This function is used to define the ChitPledgeFormPage type.
*/
export default function ChitPledgeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const pledgeId = id ? Number(id) : null;
  const isEdit = pledgeId !== null && !Number.isNaN(pledgeId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<ChitPledgeFormValues>(emptyChitPledgeForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [holderPreviewError, setHolderPreviewError] = useState<string | null>(null);
  const [resolvingHolder, setResolvingHolder] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [lineError, setLineError] = useState<string | null>(null);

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
    if (!isEdit || pledgeId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await chitPledgeApi.get(pledgeId);
        if (cancelled) return;
        const form = recordToChitPledgeForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load chit pledge.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, pledgeId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const groupLabel = (groupId: number | string | null | undefined, fallbackCode?: string | null) => {
    const group = groupId ? allGroups.find((item) => String(item.groupId) === String(groupId)) : null;
    return group?.groupCode || group?.groupName || fallbackCode || '';
  };

  const loadSubscriberPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    patch: (next: Partial<ChitPledgeFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    setLoadingPreview(true);
    try {
      const preview = await chitPledgeApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      patch({ subscriberName: (preview.subscriberName as string) || '' });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load subscriber.'));
      patch({ subscriberName: '' });
    } finally {
      setLoadingPreview(false);
    }
  };

  const resolveHolderName = async (values: ChitPledgeFormValues) => {
    const ticket = values.holderTicket.trim();
    if (!ticket) return values.holderSubscriberName.trim();
    const groupId = values.holderGroupId ? Number(values.holderGroupId) : undefined;
    const groupCode = values.holderGroupCode.trim() || undefined;
    if (!groupId && !groupCode) return values.holderSubscriberName.trim();
    setResolvingHolder(true);
    try {
      setHolderPreviewError(null);
      const preview = await chitPledgeApi.previewHolder({
        groupId,
        groupCode,
        ticketNumber: ticket,
      });
      return (preview.holderName as string) || values.holderSubscriberName.trim();
    } catch (err: unknown) {
      setHolderPreviewError(getApiMessage(err, 'Unable to resolve pledge holder.'));
      return values.holderSubscriberName.trim();
    } finally {
      setResolvingHolder(false);
    }
  };

  const validateLine = (values: ChitPledgeFormValues) => {
    const ticket = values.holderTicket.trim();
    const value = values.linePledgeValue.trim();
    if (values.holderSubscriberName.trim().length > NAME_MAX)
      return `Holder name must be at most ${NAME_MAX} characters.`;
    if (values.holderGroupCode.trim().length > TICKET_MAX)
      return `Group code must be at most ${TICKET_MAX} characters.`;
    if (ticket && !TICKET_RE.test(ticket)) return 'Chit No may contain only letters, digits, / and -.';
    if (ticket.length > TICKET_MAX) return `Chit No must be at most ${TICKET_MAX} characters.`;
    if (ticket && !values.holderGroupId && !values.holderGroupCode.trim())
      return 'Select the group or enter a group code for this Chit No.';
    if (!value) return 'Pledge value is required.';
    if (!MONEY_RE.test(value)) return 'Pledge value must be a valid amount (max 2 decimals).';
    if (num(value) <= 0) return 'Pledge value must be greater than zero.';
    if (num(value) > MAX_AMOUNT) return 'Pledge value is too large.';
    if (values.lineDetail.trim().length > DETAIL_MAX)
      return `Detail must be at most ${DETAIL_MAX} characters.`;
    if (!ticket && !values.holderSubscriberName.trim())
      return 'Enter the holder name, or a group and Chit No to look it up.';
    return null;
  };

  const resetLineState = () => {
    setEditIndex(null);
    setLineError(null);
    setHolderPreviewError(null);
  };

  const resetLineInputs = (patch: (next: Partial<ChitPledgeFormValues>) => void) => {
    patch(clearedLine);
    resetLineState();
  };

  const addPledgeLine = async (
    values: ChitPledgeFormValues,
    patch: (next: Partial<ChitPledgeFormValues>) => void
  ) => {
    const problem = validateLine(values);
    if (problem) {
      setLineError(problem);
      return;
    }
    setLineError(null);
    const holderName = await resolveHolderName(values);
    if (!holderName) {
      setLineError('Holder could not be found — enter the holder name.');
      return;
    }
    const pledgeValue = values.linePledgeValue.trim() ? Number(values.linePledgeValue) : null;
    const line: ChitPledgeLine = {
      pledgeDate: values.pledgeDate || null,
      holderName,
      holderGroupId: values.holderGroupId ? Number(values.holderGroupId) : null,
      holderGroupCode: values.holderGroupCode.trim() || null,
      holderTicket: values.holderTicket.trim() || null,
      detail: values.lineDetail.trim() || null,
      pledgeValue: pledgeValue != null && Number.isFinite(pledgeValue) ? pledgeValue : null,
      pledgeType: values.pledgeType || 'Chit',
      sortOrder: values.lines.length + 1,
    };
    const next = [...values.lines];
    if (editIndex !== null && editIndex >= 0 && editIndex < next.length) {
      next[editIndex] = { ...next[editIndex], ...line, sortOrder: next[editIndex].sortOrder };
    } else {
      next.push(line);
    }
    patch({ lines: next, ...clearedLine });
    resetLineState();
  };

  const lookupHolder = async (
    values: ChitPledgeFormValues,
    patch: (next: Partial<ChitPledgeFormValues>) => void
  ) => {
    if (!values.holderTicket.trim() || (!values.holderGroupId && !values.holderGroupCode.trim())) {
      return;
    }
    const name = await resolveHolderName(values);
    if (name) patch({ holderSubscriberName: name });
  };


  const resetForNew = async (values: ChitPledgeFormValues, helpers: FormikHelpers<ChitPledgeFormValues>) => {
    const blank = emptyChitPledgeForm();
    const next: ChitPledgeFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      pledgeDate: values.pledgeDate || blank.pledgeDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
    setEditIndex(null);
  };

  const handleSubmit = async (
    values: ChitPledgeFormValues,
    helpers: FormikHelpers<ChitPledgeFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildChitPledgePayload(values);
      if (isEdit && pledgeId) {
        await chitPledgeApi.update(pledgeId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Chit pledge updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await chitPledgeApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Chit pledge saved for ${values.subscriberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save chit pledge.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Chit Pledge Information' : 'Chit Pledge Information';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading chit pledge…" size="sm" />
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
        validationSchema={editSchema}
        onSubmit={handleSubmit}
      >
        {({ values, errors, submitCount, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<ChitPledgeFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const editLine = (next: Partial<ChitPledgeFormValues>) => {
            patch(next);
            setLineError(null);
          };
          const totalValue = values.lines.reduce((sum, row) => sum + Number(row.pledgeValue || 0), 0);
          const group = allGroups.find((item) => String(item.groupId) === values.groupId);
          const linesError =
            submitCount > 0 && typeof errors.lines === 'string' ? errors.lines : null;

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <HandCoins size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="chitPledge" label="Pledge Code" recordId={pledgeId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}
              {holderPreviewError ? <div className="cg-entry-alert">{holderPreviewError}</div> : null}

              <div className="rc-surety-stack">
                <section>
                  <h3 className="cg-entry-section-head">
                    <Ticket size={15} aria-hidden="true" />
                    Subscriber Selection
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
                              subscriberName: '',
                            });
                            setTickets([]);
                            setPreviewError(null);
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
                              patch({ groupId, ticketNumber: '', subscriberName: '' });
                              setPreviewError(null);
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
                                list="chit-pledge-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  patch({ ticketNumber: event.target.value, subscriberName: '' });
                                  void loadSubscriberPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadSubscriberPreview(
                                    values.branchId,
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="chit-pledge-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                      </EntryRow>
                      <EntryRow label="Subscriber" required>
                        <Field
                          name="subscriberName"
                          maxLength={NAME_MAX}
                          placeholder={loadingPreview ? 'Loading…' : 'Filled from ticket'}
                        />
                        <EntryError name="subscriberName" />
                      </EntryRow>
                    </div>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Pledge Date" required>
                        <DateField name="pledgeDate" />
                        <EntryError name="pledgeDate" />
                      </EntryRow>
                      <EntryRow label="Pledge Type" required>
                        <Field as="select" name="pledgeType">
                          {PLEDGE_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="pledgeType" />
                      </EntryRow>
                    </div>
                  </div>
                  <p className="rc-surety-note">
                    Pledge Type means what type of surety is produced by SB
                  </p>
                </section>

                <section>
                  <h3 className="cg-entry-section-head">
                    <Layers size={15} aria-hidden="true" />
                    Pledge Selection
                  </h3>
                  <div className="rc-surety-grid">
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Subscriber">
                        <Field
                          name="holderSubscriberName"
                          maxLength={NAME_MAX}
                          placeholder={resolvingHolder ? 'Looking up…' : 'Subscriber holding the pledge'}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editLine({ holderSubscriberName: event.target.value })
                          }
                        />
                      </EntryRow>
                      <EntryRow label="Pledge Value" required>
                        <Field
                          name="linePledgeValue"
                          inputMode="decimal"
                          placeholder="0.00"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editLine({ linePledgeValue: sanitizeMoney(event.target.value) })
                          }
                        />
                      </EntryRow>
                    </div>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Chit Reference">
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="holderGroupId"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              editLine({
                                holderGroupId: groupId,
                                holderGroupCode: groupId ? groupLabel(groupId) : '',
                              });
                            }}
                          >
                            <option value="">Select group</option>
                            {allGroups.map((item) => (
                              <option key={item.groupId} value={String(item.groupId)}>
                                {item.groupCode}
                              </option>
                            ))}
                          </Field>
                          <Field
                            name="holderTicket"
                            maxLength={TICKET_MAX}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              editLine({
                                holderTicket: event.target.value.replace(/[^A-Za-z0-9/-]/g, ''),
                              })
                            }
                            onBlur={() => void lookupHolder(values, patch)}
                          />
                        </span>
                      </EntryRow>
                      <EntryRow label="Detail">
                        <Field
                          name="lineDetail"
                          maxLength={DETAIL_MAX}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            editLine({ lineDetail: event.target.value })
                          }
                        />
                      </EntryRow>
                    </div>
                  </div>
                  {lineError ? <div className="gr-field-error">{lineError}</div> : null}
                  <div className="rc-surety-actions">
                    <button
                      type="button"
                      disabled={resolvingHolder}
                      onClick={() => void addPledgeLine(values, patch)}
                    >
                      {editIndex !== null ? 'Update Pledge' : 'Add Pledge'}
                    </button>
                    <button type="button" onClick={() => resetLineInputs(patch)}>
                      Clear
                    </button>
                  </div>
                </section>

                <section>
                  <h3 className="cg-entry-section-head">
                    <HandCoins size={15} aria-hidden="true" />
                    Pledge Information
                  </h3>
                  <table className="rc-surety-table">
                    <thead>
                      <tr>
                        <th className="is-center">S.No</th>
                        <th>Operations</th>
                        <th>Pledge Date</th>
                        <th>Holder Name</th>
                        <th>Detail</th>
                        <th className="is-num">Pledge Value</th>
                        <th>Pledge Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!values.lines.length ? (
                        <tr className={linesError ? 'rc-line-error' : undefined}>
                          <td colSpan={7} className="cg-table-state">
                            No pledges added yet.
                          </td>
                        </tr>
                      ) : (
                        values.lines.map((row, index) => {
                          const ref = [
                            groupLabel(row.holderGroupId, row.holderGroupCode),
                            row.holderTicket,
                          ]
                            .filter(Boolean)
                            .join(' / ');
                          return (
                            <tr
                              key={`${row.holderName}-${index}`}
                              className={editIndex === index ? 'table-active' : undefined}
                            >
                              <td className="is-center">{index + 1}</td>
                              <td>
                                <button
                                  type="button"
                                  className="rc-line-link"
                                  onClick={() => {
                                    setEditIndex(index);
                                    setLineError(null);
                                    setHolderPreviewError(null);
                                    patch({
                                      holderSubscriberName: row.holderName,
                                      holderGroupId: row.holderGroupId ? String(row.holderGroupId) : '',
                                      holderGroupCode:
                                        row.holderGroupCode || groupLabel(row.holderGroupId) || '',
                                      holderTicket: row.holderTicket || '',
                                      lineDetail: row.detail || '',
                                      linePledgeValue:
                                        row.pledgeValue != null ? String(row.pledgeValue) : '',
                                    });
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="rc-line-link"
                                  onClick={() => {
                                    const lines = values.lines.filter((_, i) => i !== index);
                                    if (editIndex === index) {
                                      patch({ lines, ...clearedLine });
                                      resetLineState();
                                      return;
                                    }
                                    patch({ lines });
                                    if (editIndex !== null && editIndex > index)
                                      setEditIndex(editIndex - 1);
                                  }}
                                >
                                  Delete
                                </button>
                              </td>
                              <td>{formatDate(row.pledgeDate)}</td>
                              <td>{row.holderName}</td>
                              <td>{row.detail || ref || '—'}</td>
                              <td className="is-num">{money(row.pledgeValue)}</td>
                              <td>{row.pledgeType || 'Chit'}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {values.lines.length > 1 ? (
                      <tfoot>
                        <tr>
                          <th colSpan={5}>Total</th>
                          <th className="is-num">{money(totalValue)}</th>
                          <th />
                        </tr>
                      </tfoot>
                    ) : null}
                  </table>
                  {linesError ? <div className="gr-field-error">{linesError}</div> : null}
                </section>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('Chit Pledge Information', [
                    [
                      'Branch',
                      branches.find((row) => String(row.branchID) === values.branchId)?.branchName || '',
                    ],
                    ['Chit Reference', `${group?.groupCode || ''} ${values.ticketNumber}`.trim()],
                    ['Subscriber', values.subscriberName],
                    ['Pledge Date', formatDate(values.pledgeDate)],
                    ['Pledge Type', values.pledgeType],
                    [
                      'Pledges',
                      values.lines
                        .map(
                          (row) =>
                            `${row.holderName} ${money(row.pledgeValue)} ${row.pledgeType || 'Chit'}`.trim()
                        )
                        .join(', '),
                    ],
                    ['Total', money(totalValue)],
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
