/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid offer letter form page for the bid offer letters.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Mail } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../components/ui';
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
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: BidOfferLetterFormValues, helpers: FormikHelpers<BidOfferLetterFormValues>) => {
    const blank = emptyBidOfferLetterForm();
    const next: BidOfferLetterFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      receivedDate: values.receivedDate || blank.receivedDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: BidOfferLetterFormValues,
    helpers: FormikHelpers<BidOfferLetterFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildBidOfferPayload(values);
      if (isEdit && bidOfferId) {
        await bidOfferLetterApi.update(bidOfferId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Bid offer letter updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await bidOfferLetterApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Bid offer letter saved for ${values.subscriberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save bid offer letter.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Bid Offer Letter Entry' : 'New Bid Offer Letter Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading bid offer letter…" size="sm" />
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
        {({ values, setFieldValue, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<BidOfferLetterFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Mail size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="bidOffer" label="Offer Code" recordId={bidOfferId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--single">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Mail size={15} aria-hidden="true" />
                      General Information
                    </h3>
                    <div className="cg-entry-col rc-refund-form rc-bid-offer-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Chit Group,Ticket No" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={!values.branchId}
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
                                disabled={!values.groupId || loadingTickets}
                                aria-label="Ticket number"
                                list="bid-offer-tickets"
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
                          <datalist id="bid-offer-tickets">
                            {tickets.map((ticket) => {
                              const value = ticket.ticketNumber || ticket.chitNumber || '';
                              return value ? <option key={ticket.groupMemberId} value={value} /> : null;
                            })}
                          </datalist>
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                        {values.ticketNumber && !previewError ? (
                          <EntryError name="groupMemberId" />
                        ) : null}
                      </EntryRow>
                      <EntryRow label="N.P. Subscriber" required>
                        <input
                          type="text"
                          value={loadingPreview ? 'Loading…' : values.subscriberName}
                          readOnly
                          aria-label="N.P. Subscriber"
                        />
                      </EntryRow>
                      <EntryRow label="Received Date" required>
                        <DateField name="receivedDate" />
                        <EntryError name="receivedDate" />
                      </EntryRow>
                      <EntryRow label="Bid Offer Amount" required>
                        <Field name="bidOfferAmount">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              className="is-amount"
                              inputMode="decimal"
                              onChange={(event) =>
                                void setFieldValue('bidOfferAmount', sanitizeMoney(event.target.value))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="bidOfferAmount" />
                      </EntryRow>
                      <EntryRow label="Auctions From" required>
                        <span className="rc-auction-range">
                          <Field name="auctionsFrom">
                            {({
                              field,
                            }: {
                              field: {
                                name: string;
                                value: string;
                                onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                              };
                            }) => (
                              <input
                                {...field}
                                inputMode="numeric"
                                maxLength={3}
                                aria-label="Auctions From"
                                onChange={(event) =>
                                  void setFieldValue(
                                    'auctionsFrom',
                                    event.target.value.replace(/\D/g, '').slice(0, 3)
                                  )
                                }
                              />
                            )}
                          </Field>
                          <em>To</em>
                          <Field name="auctionsTo">
                            {({
                              field,
                            }: {
                              field: {
                                name: string;
                                value: string;
                                onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                              };
                            }) => (
                              <input
                                {...field}
                                inputMode="numeric"
                                maxLength={3}
                                aria-label="Auctions To"
                                onChange={(event) =>
                                  void setFieldValue(
                                    'auctionsTo',
                                    event.target.value.replace(/\D/g, '').slice(0, 3)
                                  )
                                }
                              />
                            )}
                          </Field>
                        </span>
                        <EntryError name="auctionsFrom" />
                        <EntryError name="auctionsTo" />
                      </EntryRow>
                      <EntryRow label="Participant Presence" required>
                        <span className="rc-choice-row">
                          {(['Prized Bidder', 'Proxy'] as const).map((option) => (
                            <label key={option}>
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
                        </span>
                      </EntryRow>
                      <EntryRow
                        label="Participant Name"
                        required={values.participantPresence === 'Proxy'}
                      >
                        <Field
                          name="participantName"
                          maxLength={60}
                          disabled={values.participantPresence !== 'Proxy'}
                        />
                        <EntryError name="participantName" />
                      </EntryRow>
                      <EntryRow label="Remarks">
                        <Field name="remarks" as="textarea" rows={3} maxLength={250} />
                        <EntryError name="remarks" />
                      </EntryRow>
                    </div>
                  </section>
                </div>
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
