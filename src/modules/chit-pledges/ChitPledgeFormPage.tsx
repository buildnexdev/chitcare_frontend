/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit pledge form page for the chit pledges.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  HandCoins,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Ticket,
  Trash2,
  UserRound,
} from 'lucide-react';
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
import '../../styles/member-receipt.css';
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

  const handleSubmit = async (
    values: ChitPledgeFormValues,
    helpers: FormikHelpers<ChitPledgeFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildChitPledgePayload(values);
      if (isEdit && pledgeId) {
        await chitPledgeApi.update(pledgeId, payload);
        navigate(LIST_PATH, { state: { flash: 'Chit pledge updated successfully.' } });
        return;
      }
      await chitPledgeApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Chit pledge saved for ${values.subscriberName}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save chit pledge.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<HandCoins size={18} />}
      title={isEdit ? 'Edit Chit Pledge Information' : 'New Chit Pledge Information'}
      subtitle="Transactions → Guarantors → Chit Pledge Information Entry"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={editSchema}
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, submitCount, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof ChitPledgeFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<ChitPledgeFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const editLine = (next: Partial<ChitPledgeFormValues>) => {
              patch(next);
              setLineError(null);
            };
            const totalValue = values.lines.reduce(
              (sum, row) => sum + Number(row.pledgeValue || 0),
              0
            );
            const group = allGroups.find((item) => String(item.groupId) === values.groupId);
            const branch = branches.find((item) => String(item.branchID) === values.branchId);
            const linesError =
              submitCount > 0 && typeof errors.lines === 'string' ? errors.lines : null;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Subscriber">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="groupId">Group</ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            className={`form-select${invalid('groupId')}`}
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
                                {item.groupCode} — {item.groupName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="groupId" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="ticketNumber">Ticket</ReqLabel>
                          <Field
                            as="select"
                            id="ticketNumber"
                            name="ticketNumber"
                            disabled={isEdit || !values.groupId || loadingTickets}
                            className={`form-select${invalid('ticketNumber')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              patch({ ticketNumber, subscriberName: '' });
                              void loadSubscriberPreview(
                                values.branchId,
                                values.groupId,
                                ticketNumber,
                                patch
                              );
                            }}
                          >
                            <option value="">
                              {!values.groupId
                                ? 'Select group first'
                                : loadingTickets
                                  ? 'Loading tickets…'
                                  : tickets.length
                                    ? 'Select ticket'
                                    : 'No tickets in this group'}
                            </option>
                            {values.ticketNumber &&
                            !tickets.some(
                              (t) => (t.ticketNumber || t.chitNumber) === values.ticketNumber
                            ) ? (
                              <option value={values.ticketNumber}>{values.ticketNumber}</option>
                            ) : null}
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? (
                                <option key={ticket.groupMemberId} value={value}>
                                  {value} — {ticket.subscriberName}
                                </option>
                              ) : null;
                            })}
                          </Field>
                          <MasterFieldError name="ticketNumber" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="subscriberName">Subscriber</ReqLabel>
                          <Field
                            id="subscriberName"
                            name="subscriberName"
                            maxLength={NAME_MAX}
                            placeholder={loadingPreview ? 'Loading…' : 'Filled from ticket'}
                            className={`form-control${invalid('subscriberName')}`}
                          />
                          <MasterFieldError name="subscriberName" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="pledgeDate">Pledge Date</ReqLabel>
                          <Field
                            id="pledgeDate"
                            name="pledgeDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('pledgeDate')}`}
                          />
                          <MasterFieldError name="pledgeDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="pledgeType">Pledge Type</ReqLabel>
                          <Field
                            as="select"
                            id="pledgeType"
                            name="pledgeType"
                            className={`form-select${invalid('pledgeType')}`}
                          >
                            {PLEDGE_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="pledgeType" />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Layers size={15} />}
                      title="Pledges"
                      hint="Pick the pledged chit by group and Chit No to auto-fill the holder, or type the holder name."
                    >
                      <div className="row g-2 g-md-3 align-items-end">
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="holderGroupId">Group</ReqLabel>
                          <Field
                            as="select"
                            id="holderGroupId"
                            name="holderGroupId"
                            className="form-select"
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
                                {item.groupCode} — {item.groupName}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="holderGroupCode">Group Code</ReqLabel>
                          <Field
                            id="holderGroupCode"
                            name="holderGroupCode"
                            maxLength={TICKET_MAX}
                            placeholder="Code"
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              editLine({ holderGroupCode: event.target.value, holderGroupId: '' })
                            }
                          />
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="holderTicket">Chit No</ReqLabel>
                          <Field
                            id="holderTicket"
                            name="holderTicket"
                            maxLength={TICKET_MAX}
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              editLine({ holderTicket: event.target.value.replace(/[^A-Za-z0-9/-]/g, '') })
                            }
                            onBlur={() => void lookupHolder(values, patch)}
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="holderSubscriberName">Holder Name</ReqLabel>
                          <Field
                            id="holderSubscriberName"
                            name="holderSubscriberName"
                            maxLength={NAME_MAX}
                            placeholder={resolvingHolder ? 'Looking up…' : 'Subscriber holding the pledge'}
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              editLine({ holderSubscriberName: event.target.value })
                            }
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="linePledgeValue">Pledge Value</ReqLabel>
                          <Field
                            id="linePledgeValue"
                            name="linePledgeValue"
                            inputMode="decimal"
                            placeholder="0.00"
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              editLine({ linePledgeValue: sanitizeMoney(event.target.value) })
                            }
                          />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel htmlFor="lineDetail">Detail</ReqLabel>
                          <Field
                            id="lineDetail"
                            name="lineDetail"
                            maxLength={DETAIL_MAX}
                            className="form-control"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              editLine({ lineDetail: event.target.value })
                            }
                          />
                        </div>
                        {lineError ? (
                          <div className="col-12 mt-1">
                            <div className="gr-field-error">{lineError}</div>
                          </div>
                        ) : null}
                        <div className="col-12 d-flex flex-wrap justify-content-end gap-2">
                          <button
                            type="button"
                            className="sc-btn sc-btn--soft-primary"
                            disabled={resolvingHolder}
                            onClick={() => void addPledgeLine(values, patch)}
                          >
                            {editIndex !== null ? <Pencil size={15} /> : <Plus size={15} />}
                            {editIndex !== null ? 'Update Pledge' : 'Add Pledge'}
                          </button>
                          <button
                            type="button"
                            className="sc-btn sc-btn--ghost"
                            onClick={() => resetLineInputs(patch)}
                          >
                            <RotateCcw size={15} />
                            Clear
                          </button>
                        </div>
                        {holderPreviewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{holderPreviewError}</div>
                          </div>
                        ) : null}
                      </div>

                      <div className="cg-table-wrap rc-lines-wrap mt-3">
                        <table className="cg-table enr-table rc-lines-table" style={{ minWidth: 0 }}>
                          <thead>
                            <tr>
                              <th className="is-center">#</th>
                              <th>Pledge Date</th>
                              <th>Holder</th>
                              <th>Chit Ref.</th>
                              <th>Detail</th>
                              <th className="is-num">Pledge Value</th>
                              <th>Type</th>
                              <th className="is-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {!values.lines.length ? (
                              <tr className={linesError ? 'rc-line-error' : undefined}>
                                <td colSpan={8} className="cg-table-state">
                                  No pledges added yet.
                                </td>
                              </tr>
                            ) : (
                              values.lines.map((row, index) => {
                                const ref = [groupLabel(row.holderGroupId, row.holderGroupCode), row.holderTicket]
                                  .filter(Boolean)
                                  .join(' / ');
                                return (
                                  <tr
                                    key={`${row.holderName}-${index}`}
                                    className={editIndex === index ? 'table-active' : undefined}
                                  >
                                    <td className="is-center">{index + 1}</td>
                                    <td>{formatDate(row.pledgeDate)}</td>
                                    <td className="fw-semibold">{row.holderName}</td>
                                    <td>{ref || '—'}</td>
                                    <td>{row.detail || '—'}</td>
                                    <td className="is-num">{money(row.pledgeValue)}</td>
                                    <td>{row.pledgeType || 'Chit'}</td>
                                    <td className="is-center text-nowrap">
                                      <button
                                        type="button"
                                        className="cg-action-btn is-edit me-1"
                                        title="Edit pledge"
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
                                        <Pencil size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        className="cg-action-btn is-close"
                                        title="Remove pledge"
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
                                        <Trash2 size={14} />
                                      </button>
                                    </td>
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
                                <th colSpan={2} />
                              </tr>
                            </tfoot>
                          ) : null}
                        </table>
                      </div>
                      {linesError ? <div className="gr-field-error">{linesError}</div> : null}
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
                            {loadingPreview
                              ? 'Loading subscriber…'
                              : values.subscriberName.trim() || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.ticketNumber
                              ? `${group?.groupCode || 'Group'} · Ticket ${values.ticketNumber}`
                              : 'Pick a group and ticket to load the subscriber'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Pledges</span>
                          <strong>{values.lines.length}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Type</span>
                          <strong>{values.pledgeType || 'Chit'}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Total Pledge Value</span>
                        <strong>₹{money(totalValue)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Branch</dt>
                        <dd>{branch?.branchName || '—'}</dd>
                        <dt>Group</dt>
                        <dd>{group ? `${group.groupCode} — ${group.groupName}` : '—'}</dd>
                        <dt>Pledge date</dt>
                        <dd>{formatDate(values.pledgeDate)}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Pledge' : 'Save Pledge'}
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
