/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid offer letter form page for the bid offer letters.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Mail, NotebookPen, Ticket, UserRound, UsersRound } from 'lucide-react';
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
  bidOfferLetterApi,
  buildBidOfferPayload,
  emptyBidOfferLetterForm,
  recordToBidOfferForm,
  type BidOfferLetterFormValues,
} from '../../services/bidOfferLetterService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/member-receipt.css';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/bid-offer-letter-entry-list';

const clearedSubscriber = { groupMemberId: '', subscriberName: '' };

/*
 * This function is used to define the auctionField type.
*/
const auctionField = (label: string) =>
  Yup.string()
    .trim()
    .required(`${label} is required`)
    .matches(/^\d{1,3}$/, `${label} must be a number (max 3 digits)`)
    .test('min', `${label} must be at least 1`, (value) => !value || num(value) >= 1);

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (group: ChitGroupListRecord | undefined) => {
  const chitValue = num(group?.totalChitValue);
  const duration = num(group?.chitDurationMonths);
  return Yup.object({
    branchId: Yup.string().required('Branch is required'),
    groupId: Yup.string().required('Group is required'),
    ticketNumber: Yup.string().trim().required('Ticket is required'),
    groupMemberId: Yup.string().required('Subscriber could not be found for this ticket'),
    receivedDate: Yup.string()
      .required('Received date is required')
      .test('not-future', 'Received date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      ),
    bidOfferAmount: moneyField('Bid offer amount')
      .required('Bid offer amount is required')
      .test('gt0', 'Bid offer amount must be greater than zero', (value) => num(value) > 0)
      .test(
        'lte-chit',
        `Bid offer amount cannot exceed the chit value (₹${money(chitValue)})`,
        (value) => chitValue <= 0 || num(value) <= chitValue
      ),
    auctionsFrom: auctionField('Auctions from').test(
      'lte-duration',
      `Auctions from cannot exceed the group duration (${duration})`,
      (value) => duration <= 0 || num(value) <= duration
    ),
    auctionsTo: auctionField('Auctions to')
      .test('gte-from', 'Auctions to cannot be before auctions from', function (value) {
        return !value || num(value) >= num(this.parent.auctionsFrom);
      })
      .test(
        'lte-duration',
        `Auctions to cannot exceed the group duration (${duration})`,
        (value) => duration <= 0 || num(value) <= duration
      ),
    participantPresence: Yup.string()
      .oneOf(['Prized Bidder', 'Proxy'], 'Select participant presence')
      .required(),
    participantName: Yup.string()
      .trim()
      .max(60, 'Max 60 characters')
      .matches(/^[A-Za-z .'-]*$/, "Only letters, spaces and . ' -")
      .when('participantPresence', ([presence], field) =>
        presence === 'Proxy'
          ? field.required('Participant name is required for Proxy').min(2, 'Enter a valid name')
          : field
      ),
    remarks: Yup.string().trim().max(250, 'Max 250 characters'),
  });
};

/*
 * This function is used to define the BidOfferLetterFormPage type.
*/
export default function BidOfferLetterFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bidOfferId = id ? Number(id) : null;
  const isEdit = bidOfferId !== null && !Number.isNaN(bidOfferId);

  const [initialValues, setInitialValues] = useState<BidOfferLetterFormValues>(
    emptyBidOfferLetterForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState('');

  const selectedGroup = useMemo(
    () => allGroups.find((group) => String(group.groupId) === selectedGroupId),
    [allGroups, selectedGroupId]
  );
  const schema = useMemo(() => buildSchema(selectedGroup), [selectedGroup]);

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
    if (!isEdit || bidOfferId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await bidOfferLetterApi.get(bidOfferId);
        if (cancelled) return;
        const form = recordToBidOfferForm(record);
        setInitialValues(form);
        setSelectedGroupId(form.groupId);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bid offer letter.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, bidOfferId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<BidOfferLetterFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedSubscriber);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await bidOfferLetterApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      setValues({
        groupMemberId: String(preview.groupMemberId),
        subscriberName: preview.subscriberName || '',
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load subscriber.'));
      setValues(clearedSubscriber);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: BidOfferLetterFormValues,
    helpers: FormikHelpers<BidOfferLetterFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildBidOfferPayload(values);
      if (isEdit && bidOfferId) {
        await bidOfferLetterApi.update(bidOfferId, payload);
        navigate(LIST_PATH, { state: { flash: 'Bid offer letter updated successfully.' } });
        return;
      }
      await bidOfferLetterApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Bid offer letter saved for ${values.subscriberName}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bid offer letter.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Mail size={18} />}
      title={isEdit ? 'Edit Bid Offer Letter' : 'New Bid Offer Letter'}
      subtitle="Transactions → Members → Bid Offer Letter Entry"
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
            const invalid = (name: keyof BidOfferLetterFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<BidOfferLetterFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const digitsOnly =
              (name: keyof BidOfferLetterFormValues) => (event: ChangeEvent<HTMLInputElement>) =>
                void setFieldValue(name, event.target.value.replace(/\D/g, '').slice(0, 3));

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
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              patch({
                                branchId: event.target.value,
                                groupId: '',
                                ticketNumber: '',
                                ...clearedSubscriber,
                              });
                              setSelectedGroupId('');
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
                          <ReqLabel required htmlFor="groupId">Chit Group</ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={!values.branchId}
                            className={`form-select${invalid('groupId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '', ...clearedSubscriber });
                              setSelectedGroupId(groupId);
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
                            disabled={!values.groupId || loadingTickets}
                            className={`form-select${invalid('ticketNumber') || invalid('groupMemberId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const ticketNumber = event.target.value;
                              void setFieldValue('ticketNumber', ticketNumber);
                              void loadPreview(values.branchId, values.groupId, ticketNumber, patch);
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
                        <div className="col-12">
                          <ReqLabel htmlFor="subscriberName">N.P. Subscriber</ReqLabel>
                          <Field
                            id="subscriberName"
                            name="subscriberName"
                            readOnly
                            placeholder={loadingPreview ? 'Loading subscriber…' : 'Auto-filled from ticket'}
                            className="form-control"
                          />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Mail size={15} />} title="Bid Offer">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-3">
                          <ReqLabel required htmlFor="receivedDate">Received Date</ReqLabel>
                          <Field
                            id="receivedDate"
                            name="receivedDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('receivedDate')}`}
                          />
                          <MasterFieldError name="receivedDate" />
                        </div>
                        <div className="col-12 col-md-3">
                          <ReqLabel required htmlFor="bidOfferAmount">Bid Offer Amount (₹)</ReqLabel>
                          <Field
                            id="bidOfferAmount"
                            name="bidOfferAmount"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('bidOfferAmount')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('bidOfferAmount', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="bidOfferAmount" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel required htmlFor="auctionsFrom">Auctions From</ReqLabel>
                          <Field
                            id="auctionsFrom"
                            name="auctionsFrom"
                            inputMode="numeric"
                            maxLength={3}
                            className={`form-control text-end${invalid('auctionsFrom')}`}
                            onChange={digitsOnly('auctionsFrom')}
                          />
                          <MasterFieldError name="auctionsFrom" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel required htmlFor="auctionsTo">Auctions To</ReqLabel>
                          <Field
                            id="auctionsTo"
                            name="auctionsTo"
                            inputMode="numeric"
                            maxLength={3}
                            className={`form-control text-end${invalid('auctionsTo')}`}
                            onChange={digitsOnly('auctionsTo')}
                          />
                          <MasterFieldError name="auctionsTo" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<UsersRound size={15} />} title="Participant">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required>Participant Presence</ReqLabel>
                          <div className="mc-choice-group">
                            {(['Prized Bidder', 'Proxy'] as const).map((option) => (
                              <label key={option} className="mc-choice">
                                <input
                                  type="radio"
                                  name="participantPresence"
                                  checked={values.participantPresence === option}
                                  onChange={() =>
                                    patch(
                                      option === 'Proxy'
                                        ? { participantPresence: option }
                                        : { participantPresence: option, participantName: '' }
                                    )
                                  }
                                />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required={values.participantPresence === 'Proxy'} htmlFor="participantName">
                            Participant Name
                          </ReqLabel>
                          <Field
                            id="participantName"
                            name="participantName"
                            maxLength={60}
                            disabled={values.participantPresence !== 'Proxy'}
                            placeholder={
                              values.participantPresence === 'Proxy'
                                ? 'Enter proxy name'
                                : 'Required when Proxy is selected'
                            }
                            className={`form-control${invalid('participantName')}`}
                          />
                          <MasterFieldError name="participantName" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Remarks">
                      <Field
                        id="remarks"
                        name="remarks"
                        as="textarea"
                        rows={3}
                        maxLength={250}
                        placeholder="Optional note about this bid offer"
                        className={`form-control${invalid('remarks')}`}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name="remarks" />
                        <small className="text-muted ms-auto">{values.remarks.length}/250</small>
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
                              ? `${selectedGroup?.groupCode ?? 'Group'} · Ticket ${values.ticketNumber}`
                              : 'Pick a group and ticket to see the subscriber'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Chit Value</span>
                          <strong>₹{money(num(selectedGroup?.totalChitValue))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Subscription</span>
                          <strong>₹{money(num(selectedGroup?.monthlySubscriptionAmount))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Bid Offer</span>
                        <strong>₹{money(num(values.bidOfferAmount))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Duration</dt>
                        <dd>
                          {selectedGroup?.chitDurationMonths
                            ? `${selectedGroup.chitDurationMonths} months`
                            : '—'}
                        </dd>
                        <dt>Members</dt>
                        <dd>{selectedGroup?.numberOfMembers ?? '—'}</dd>
                        <dt>Auctions</dt>
                        <dd>
                          {values.auctionsFrom && values.auctionsTo
                            ? `${values.auctionsFrom} to ${values.auctionsTo}`
                            : '—'}
                        </dd>
                        <dt>Presence</dt>
                        <dd>
                          {values.participantPresence === 'Proxy'
                            ? `Proxy${values.participantName ? ` — ${values.participantName}` : ''}`
                            : 'Prized Bidder'}
                        </dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Letter' : 'Save Letter'}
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
