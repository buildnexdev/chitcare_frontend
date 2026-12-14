/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auction entry form page for the auction entries.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarClock, Gavel, IndianRupee, Ticket, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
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
  applyAuctionCalcToForm,
  auctionEntryApi,
  buildAuctionPayload,
  emptyAuctionEntryForm,
  recordToAuctionForm,
  type AuctionEntryFormValues,
  type AuctionEntryPreview,
} from '../../services/auctionEntryService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import '../../styles/member-receipt.css';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/auction-entry-list';

const PARTICIPANT_TYPES = ['Prized Bidder', 'Bid Offered', 'Proxy'] as const;

const clearedBidder = {
  groupMemberId: '',
  bidderName: '',
  prizedSubscriberName: '',
  prizedSubscriberAddress: '',
};

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  groupMemberId: Yup.string().required('Bidder could not be found for this ticket'),
  auctionNo: Yup.string()
    .trim()
    .required('Auction number is required')
    .matches(/^\d{1,3}$/, 'Auction number must be digits only (max 3)')
    .test('gt0', 'Auction number must be at least 1', (value) => !value || num(value) >= 1)
    .test('lte-installments', 'Auction number cannot exceed the group duration', function (value) {
      const installments = num(this.parent.installments);
      return !value || installments <= 0 || num(value) <= installments;
    }),
  auctionDate: Yup.string()
    .required('Auction date is required')
    .test('not-future', 'Auction date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  dueDate: Yup.string().required('Due date is required'),
  nextAuctionDate: Yup.string()
    .required('Next auction date is required')
    .test('after-auction', 'Next auction date must be after the auction date', function (value) {
      return !value || !this.parent.auctionDate || value > this.parent.auctionDate;
    }),
  minutesFilingDate: Yup.string()
    .test('after-auction', 'Minutes filing date cannot be before the auction date', function (value) {
      return !value || !this.parent.auctionDate || value >= this.parent.auctionDate;
    })
    .test('not-future', 'Minutes filing date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  bidAmount: moneyField('Bid amount')
    .required('Bid amount is required')
    .test('lte-chit', 'Bid amount cannot exceed the chit value', function (value) {
      const chitValue = num(this.parent.chitValue);
      return chitValue <= 0 || num(value) <= chitValue;
    }),
  listOrder: Yup.string()
    .trim()
    .matches(/^\d{0,4}$/, 'List order must be digits only (max 4)'),
  participantType: Yup.string()
    .oneOf([...PARTICIPANT_TYPES], 'Select a valid participant type')
    .required('Participant type is required'),
});

/*
 * This function is used to define the previewToPatch type.
*/
const previewToPatch = (
  preview: AuctionEntryPreview,
  current: AuctionEntryFormValues,
  keepAuctionNo: boolean
): Partial<AuctionEntryFormValues> => {
  const financials: Partial<AuctionEntryFormValues> = {
    chitValue: String(preview.chitValue ?? 0),
    subscriptionAmount: String(preview.subscriptionAmount ?? 0),
    memberCount: String(preview.memberCount ?? 0),
    installments: String(preview.installments ?? 0),
    commissionPercentage: String(preview.commissionPercentage ?? 0),
    foremanCommission: String(preview.foremanCommission ?? 0),
  };
  const merged = { ...current, ...financials };
  return {
    ...financials,
    ...(keepAuctionNo
      ? {}
      : {
          auctionNo: String(preview.auctionNo ?? ''),
          installmentNo: String(preview.installmentNo ?? preview.auctionNo ?? ''),
        }),
    ...(preview.groupMemberId
      ? {
          groupMemberId: String(preview.groupMemberId),
          bidderName: preview.bidderName || '',
          prizedSubscriberName: preview.prizedSubscriberName || '',
          prizedSubscriberAddress: preview.prizedSubscriberAddress || '',
        }
      : {}),
    ...applyAuctionCalcToForm(merged, merged.bidAmount || '0'),
  };
};

/*
 * This function is used to define the AuctionEntryFormPage type.
*/
export default function AuctionEntryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auctionEntryId = id ? Number(id) : null;
  const isEdit = auctionEntryId !== null && !Number.isNaN(auctionEntryId);

  const [initialValues, setInitialValues] = useState<AuctionEntryFormValues>(
    emptyAuctionEntryForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const previewSeq = useRef(0);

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
    if (!isEdit || auctionEntryId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await auctionEntryApi.get(auctionEntryId);
        if (cancelled) return;
        const form = recordToAuctionForm(record);
        const preview = await auctionEntryApi.preview(
          record.branchId,
          record.groupId,
          record.ticketNumber ?? undefined
        );
        if (cancelled) return;
        form.memberCount = String(preview.memberCount ?? 0);
        form.installments = String(preview.installments ?? 0);
        form.commissionPercentage = String(preview.commissionPercentage ?? 0);
        form.foremanCommission = String(preview.foremanCommission ?? 0);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load auction entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, auctionEntryId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadPreview = async (
    values: AuctionEntryFormValues,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<AuctionEntryFormValues>) => void
  ) => {
    const seq = ++previewSeq.current;
    setPreviewError(null);
    if (!values.branchId || !groupId) {
      setLoadingPreview(false);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await auctionEntryApi.preview(
        Number(values.branchId),
        Number(groupId),
        ticketNumber.trim() || undefined
      );
      if (seq !== previewSeq.current) return;
      setValues(
        previewToPatch(
          preview,
          { ...values, groupId, ticketNumber },
          isEdit && groupId === initialValues.groupId
        )
      );
    } catch (err: unknown) {
      if (seq !== previewSeq.current) return;
      setPreviewError(
        getApiMessage(err, ticketNumber ? 'Unable to load bidder.' : 'Unable to load group financials.')
      );
    } finally {
      if (seq === previewSeq.current) setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: AuctionEntryFormValues,
    helpers: FormikHelpers<AuctionEntryFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildAuctionPayload(values);
      if (isEdit && auctionEntryId) {
        await auctionEntryApi.update(auctionEntryId, payload);
        navigate(LIST_PATH, { state: { flash: 'Auction entry updated successfully.' } });
        return;
      }
      await auctionEntryApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Auction ${values.auctionNo} saved for ${values.bidderName || 'bidder'}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save auction entry.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Gavel size={18} />}
      title={isEdit ? 'Edit Auction Entry' : 'New Auction Entry'}
      subtitle="Transactions → Members → Auction Entry"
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
            const invalid = (name: keyof AuctionEntryFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<AuctionEntryFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const belowCommission =
              num(values.chitValue) > 0 && num(values.bidAmount) < num(values.companyCommission);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Ticket size={15} />} title="Group & Bidder">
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
                                ...clearedBidder,
                              });
                              previewSeq.current += 1;
                              setLoadingPreview(false);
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
                              patch({ groupId, ticketNumber: '', ...clearedBidder });
                              void loadTickets(groupId);
                              void loadPreview(values, groupId, '', patch);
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
                              patch({ ticketNumber, ...clearedBidder });
                              if (ticketNumber) {
                                void loadPreview(values, values.groupId, ticketNumber, patch);
                              } else {
                                previewSeq.current += 1;
                                setLoadingPreview(false);
                              }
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
                          {values.ticketNumber && !previewError && !loadingPreview ? (
                            <MasterFieldError name="groupMemberId" />
                          ) : null}
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel htmlFor="bidderName">Bidder</ReqLabel>
                          <Field
                            id="bidderName"
                            name="bidderName"
                            readOnly
                            placeholder={loadingPreview ? 'Loading…' : 'Auto-filled from ticket'}
                            className="form-control"
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="participantType">PB / BO / Proxy</ReqLabel>
                          <Field
                            as="select"
                            id="participantType"
                            name="participantType"
                            className={`form-select${invalid('participantType')}`}
                          >
                            {PARTICIPANT_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="participantType" />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarClock size={15} />} title="Auction Schedule">
                      <div className="row g-2 g-md-3">
                        <div className="col-6 col-md-3">
                          <ReqLabel required htmlFor="auctionNo">Auction No</ReqLabel>
                          <Field
                            id="auctionNo"
                            name="auctionNo"
                            inputMode="numeric"
                            maxLength={3}
                            className={`form-control text-end${invalid('auctionNo')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('auctionNo', event.target.value.replace(/\D/g, '').slice(0, 3))
                            }
                          />
                          <MasterFieldError name="auctionNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="installmentNo">Installment</ReqLabel>
                          <Field
                            id="installmentNo"
                            name="installmentNo"
                            readOnly
                            placeholder="Auto"
                            className="form-control text-end"
                          />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="listOrder">List Order</ReqLabel>
                          <Field
                            id="listOrder"
                            name="listOrder"
                            inputMode="numeric"
                            maxLength={4}
                            className={`form-control text-end${invalid('listOrder')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('listOrder', event.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                          />
                          <MasterFieldError name="listOrder" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel required htmlFor="auctionDate">Auction Date</ReqLabel>
                          <Field
                            id="auctionDate"
                            name="auctionDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('auctionDate')}`}
                          />
                          <MasterFieldError name="auctionDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="dueDate">Due Date</ReqLabel>
                          <Field
                            id="dueDate"
                            name="dueDate"
                            type="date"
                            className={`form-control${invalid('dueDate')}`}
                          />
                          <MasterFieldError name="dueDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="nextAuctionDate">Next Auction Date</ReqLabel>
                          <Field
                            id="nextAuctionDate"
                            name="nextAuctionDate"
                            type="date"
                            min={values.auctionDate || undefined}
                            className={`form-control${invalid('nextAuctionDate')}`}
                          />
                          <MasterFieldError name="nextAuctionDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="minutesFilingDate">Minutes Filing Date</ReqLabel>
                          <Field
                            id="minutesFilingDate"
                            name="minutesFilingDate"
                            type="date"
                            min={values.auctionDate || undefined}
                            max={todayIso()}
                            className={`form-control${invalid('minutesFilingDate')}`}
                          />
                          <MasterFieldError name="minutesFilingDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<IndianRupee size={15} />}
                      title="Bid"
                      hint="Bid loss, commission, dividend and net installment are calculated from the bid amount."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="bidAmount">Bid Amount (₹)</ReqLabel>
                          <Field
                            id="bidAmount"
                            name="bidAmount"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('bidAmount')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              const bidAmount = sanitizeMoney(event.target.value);
                              patch({ bidAmount, ...applyAuctionCalcToForm(values, bidAmount || '0') });
                            }}
                          />
                          <MasterFieldError name="bidAmount" />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel>Bid Payable (₹)</ReqLabel>
                          <div className="form-control text-end bg-light">{money(num(values.bidPayable))}</div>
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel>Dividend Payable (₹)</ReqLabel>
                          <div className="form-control text-end bg-light">
                            {money(num(values.dividendPayable))}
                          </div>
                        </div>
                        {belowCommission ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">
                              Bid amount is below the company commission (₹
                              {money(num(values.companyCommission))}); the dividend will be negative.
                            </div>
                          </div>
                        ) : null}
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
                              ? 'Loading…'
                              : values.prizedSubscriberName || values.bidderName || 'No bidder selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.groupMemberId
                              ? `Ticket ${values.ticketNumber} · Auction ${values.auctionNo || '—'}`
                              : 'Pick a group and ticket to see the prized subscriber'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Chit Value</span>
                          <strong>₹{money(num(values.chitValue))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Bid Loss</span>
                          <strong>₹{money(num(values.bidLoss))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Comp. Comm.</span>
                          <strong>₹{money(num(values.companyCommission))}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Dividend</span>
                          <strong>₹{money(num(values.dividend))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Net Installment</span>
                        <strong>₹{money(num(values.netPayable))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Subscription</dt>
                        <dd>₹{money(num(values.subscriptionAmount))}</dd>
                        <dt>Bid payable</dt>
                        <dd>₹{money(num(values.bidPayable))}</dd>
                        <dt>Members</dt>
                        <dd>{num(values.memberCount) || '—'}</dd>
                        <dt>Duration</dt>
                        <dd>{num(values.installments) ? `${values.installments} months` : '—'}</dd>
                        <dt>Address</dt>
                        <dd style={{ whiteSpace: 'pre-wrap' }}>{values.prizedSubscriberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Auction' : 'Save Auction'}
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
