/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bad debit declaration form page for the bad debit declarations.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarCheck, NotebookPen, ShieldAlert, Ticket, UserRound } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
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
import '../../styles/member-receipt.css';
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
const buildSchema = (isEdit: boolean) => Yup.object({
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
    .matches(/^[A-Za-z .'-]*$/, 'Only letters, spaces and . \' -')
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
        if (!cancelled) setInitialValues(recordToBadDebitDeclarationForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bad debtor declaration.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, declarationId]);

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

  const handleSubmit = async (
    values: BadDebitDeclarationFormValues,
    helpers: FormikHelpers<BadDebitDeclarationFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildBadDebitDeclarationPayload(values);
      if (isEdit && declarationId) {
        await badDebitDeclarationApi.update(declarationId, payload);
        navigate(LIST_PATH, { state: { flash: 'Bad debtor declaration updated successfully.' } });
        return;
      }
      await badDebitDeclarationApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Bad debtor declaration saved for ${values.subscriberName}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bad debtor declaration.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ShieldAlert size={18} />}
      title={isEdit ? 'Edit Bad Debtor Declaration' : 'New Bad Debtor Declaration'}
      subtitle="Transactions → Members → Bad Debtor Declaration"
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
          {({ values, errors, touched, setFieldValue, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof BadDebitDeclarationFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<BadDebitDeclarationFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Ticket">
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
                                {group.groupCode} — {group.groupName}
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
                            className={`form-select${invalid('ticketNumber') || invalid('groupMemberId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              void setFieldValue('ticketNumber', ticketNumber);
                              void loadPreview(values.groupId, ticketNumber, patch);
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
                          {values.ticketNumber && !previewError ? (
                            <MasterFieldError name="groupMemberId" />
                          ) : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarCheck size={15} />} title="Declaration Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="declareDate">Declare Date</ReqLabel>
                          <Field
                            id="declareDate"
                            name="declareDate"
                            type="date"
                            max={todayIso()}
                            min={values.enrollmentDate || undefined}
                            className={`form-control${invalid('declareDate')}`}
                          />
                          <MasterFieldError name="declareDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required={values.makePayment} htmlFor="authorizedBy">
                            Authorized By
                          </ReqLabel>
                          <Field
                            id="authorizedBy"
                            name="authorizedBy"
                            maxLength={120}
                            placeholder="Approver name"
                            className={`form-control${invalid('authorizedBy')}`}
                          />
                          <MasterFieldError name="authorizedBy" />
                        </div>
                        <div className="col-12 col-md-4 d-flex align-items-end">
                          <div className="mc-choice-group">
                            <label className="mc-choice">
                              <Field type="checkbox" name="makePayment" />
                              <span>Make payment for this transaction</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Reason">
                      <ReqLabel required htmlFor="reasons">Reasons</ReqLabel>
                      <Field
                        id="reasons"
                        name="reasons"
                        as="textarea"
                        rows={3}
                        maxLength={500}
                        placeholder="Why is this subscriber being declared a bad debtor?"
                        className={`form-control${invalid('reasons')}`}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name="reasons" />
                        <small className="text-muted ms-auto">{values.reasons.length}/500</small>
                      </div>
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
                              : values.subscriberName || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.groupMemberId
                              ? `Ticket ${values.ticketNumber} · Enrolled ${formatDate(values.enrollmentDate)}`
                              : 'Pick a group and ticket to see the position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Subscription</span>
                          <strong>₹{money(num(values.subscriptionAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Charges</span>
                          <strong>₹{money(num(values.charges))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>BOC</span>
                          <strong>₹{money(num(values.boc))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Fortified</span>
                          <strong>₹{money(num(values.fortified))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Payable</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Paid up to</dt>
                        <dd>{values.paidUpTo || '—'}</dd>
                        <dt>Enrolled on</dt>
                        <dd>{formatDate(values.enrollmentDate)}</dd>
                        <dt>UCPL</dt>
                        <dd>{values.ucpl || '—'}</dd>
                        <dt>MRCL</dt>
                        <dd>{values.mrcl || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Declaration' : 'Save Declaration'}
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
