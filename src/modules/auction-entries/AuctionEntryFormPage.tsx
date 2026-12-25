/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auction entry form page for the auction entries.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Gavel, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../components/ui';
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
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/auction-entry-list';

const PARTICIPANT_TYPES = ['Prized Bidder', 'Bid Offered', 'Proxy'] as const;

const clearedBidder = {
  groupMemberId: '',
  bidderName: '',
  prizedSubscriberName: '',
  prizedSubscriberAddress: '',
};

const clearedFinancials = {
  chitValue: '0',
  subscriptionAmount: '0',
  memberCount: '0',
  installments: '0',
  commissionPercentage: '0',
  foremanCommission: '0',
  bidLoss: '0',
  bidPayable: '0',
  companyCommission: '0',
  dividendPayable: '0',
  dividend: '0',
  netPayable: '0',
  auctionNo: '',
  installmentNo: '',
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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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
  const [previewReady, setPreviewReady] = useState(isEdit);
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
        setPreviewReady(true);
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
      setPreviewReady(false);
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
      setPreviewReady(true);
    } catch (err: unknown) {
      if (seq !== previewSeq.current) return;
      setPreviewReady(false);
      setPreviewError(
        getApiMessage(err, ticketNumber ? 'Unable to load bidder.' : 'Unable to load group financials.')
      );
    } finally {
      if (seq === previewSeq.current) setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: AuctionEntryFormValues, helpers: FormikHelpers<AuctionEntryFormValues>) => {
    const blank = emptyAuctionEntryForm();
    const next: AuctionEntryFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      auctionDate: values.auctionDate || blank.auctionDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewReady(false);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: AuctionEntryFormValues,
    helpers: FormikHelpers<AuctionEntryFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildAuctionPayload(values);
      if (isEdit && auctionEntryId) {
        await auctionEntryApi.update(auctionEntryId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Auction entry updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await auctionEntryApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Auction ${values.auctionNo} saved for ${values.bidderName || 'bidder'}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save auction entry.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Auction Entry' : 'Auction Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading auction entry…" size="sm" />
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
          const patch = (next: Partial<AuctionEntryFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const amountText = (value: string) =>
            previewReady && !loadingPreview ? money(num(value)) : '—';
          const belowCommission =
            previewReady &&
            num(values.chitValue) > 0 &&
            num(values.bidAmount) < num(values.companyCommission);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Gavel size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="auctionEntry" label="Auction Code" recordId={auctionEntryId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}
              {belowCommission ? (
                <div className="cg-entry-alert">
                  Bid amount is below the company commission (₹{money(num(values.companyCommission))});
                  the dividend will be negative.
                </div>
              ) : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Gavel size={15} aria-hidden="true" />
                      Auction Details
                    </h3>
                    <div className="rc-auction-form">
                      <div>
                        <EntryRow label="Branch" required>
                          <Field
                            as="select"
                            name="branchId"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              patch({
                                branchId: event.target.value,
                                groupId: '',
                                ticketNumber: '',
                                ...clearedBidder,
                                ...clearedFinancials,
                              });
                              previewSeq.current += 1;
                              setLoadingPreview(false);
                              setPreviewReady(false);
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
                        <EntryRow label="Bidder & Tkt No" required>
                          <span className="rc-group-ticket">
                            <input
                              type="text"
                              value={loadingPreview ? 'Loading…' : values.bidderName}
                              readOnly
                              aria-label="Bidder"
                            />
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
                                  list="auction-tickets"
                                  onChange={(event) => {
                                    const ticketNumber = event.target.value;
                                    field.onChange(event);
                                    patch({ ticketNumber, ...clearedBidder });
                                    if (ticketNumber) {
                                      void loadPreview(values, values.groupId, ticketNumber, patch);
                                    } else {
                                      previewSeq.current += 1;
                                      setLoadingPreview(false);
                                    }
                                  }}
                                  onBlur={(event) => {
                                    field.onBlur(event);
                                    if (event.target.value) {
                                      void loadPreview(
                                        values,
                                        values.groupId,
                                        event.target.value,
                                        patch
                                      );
                                    }
                                  }}
                                />
                              )}
                            </Field>
                            <datalist id="auction-tickets">
                              {tickets.map((ticket) => {
                                const value = ticket.ticketNumber || ticket.chitNumber || '';
                                return value ? (
                                  <option key={ticket.groupMemberId} value={value} />
                                ) : null;
                              })}
                            </datalist>
                          </span>
                          <EntryError name="ticketNumber" />
                          {values.ticketNumber && !previewError && !loadingPreview ? (
                            <EntryError name="groupMemberId" />
                          ) : null}
                        </EntryRow>
                        <EntryRow label="Auction No" required>
                          <Field name="auctionNo">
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
                                onChange={(event) =>
                                  void setFieldValue(
                                    'auctionNo',
                                    event.target.value.replace(/\D/g, '').slice(0, 3)
                                  )
                                }
                              />
                            )}
                          </Field>
                          <EntryError name="auctionNo" />
                        </EntryRow>
                        <EntryRow label="AuctionDate" required>
                          <DateField name="auctionDate" />
                          <EntryError name="auctionDate" />
                        </EntryRow>
                        <EntryRow label="Due Date" required>
                          <DateField name="dueDate" />
                          <EntryError name="dueDate" />
                        </EntryRow>
                        <EntryRow label="Next Auct.Date" required>
                          <DateField name="nextAuctionDate" />
                          <EntryError name="nextAuctionDate" />
                        </EntryRow>
                        <EntryRow label="Bid Amount" required>
                          <Field name="bidAmount">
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
                                onChange={(event) => {
                                  const bidAmount = sanitizeMoney(event.target.value);
                                  patch({
                                    bidAmount,
                                    ...applyAuctionCalcToForm(values, bidAmount || '0'),
                                  });
                                }}
                              />
                            )}
                          </Field>
                          <EntryError name="bidAmount" />
                        </EntryRow>
                        <EntryRow label="List Order">
                          <Field name="listOrder">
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
                                maxLength={4}
                                onChange={(event) =>
                                  void setFieldValue(
                                    'listOrder',
                                    event.target.value.replace(/\D/g, '').slice(0, 4)
                                  )
                                }
                              />
                            )}
                          </Field>
                          <EntryError name="listOrder" />
                        </EntryRow>
                        <EntryRow label="PB/BO/Proxy" required>
                          <Field as="select" name="participantType">
                            {PARTICIPANT_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </Field>
                          <EntryError name="participantType" />
                        </EntryRow>
                        <EntryRow label="MinutesFilling">
                          <DateField name="minutesFilingDate" />
                          <EntryError name="minutesFilingDate" />
                        </EntryRow>
                      </div>
                      <div>
                        <EntryRow label="Chit Group" required>
                          <Field
                            as="select"
                            name="groupId"
                            disabled={!values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({
                                groupId,
                                ticketNumber: '',
                                ...clearedBidder,
                                ...clearedFinancials,
                              });
                              setPreviewReady(false);
                              void loadTickets(groupId);
                              void loadPreview(values, groupId, '', patch);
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
                          <EntryError name="groupId" />
                        </EntryRow>
                        <EntryRow label="Installment">
                          <input
                            type="text"
                            value={previewReady ? values.installmentNo || '—' : '—'}
                            readOnly
                            aria-label="Installment"
                          />
                        </EntryRow>
                        <EntryRow label="Chit Value">
                          <span className="rc-readonly-amount">{amountText(values.chitValue)}</span>
                        </EntryRow>
                        <EntryRow label="Bid Loss">
                          <span className="rc-readonly-amount">{amountText(values.bidLoss)}</span>
                        </EntryRow>
                        <EntryRow label="Bid Payable">
                          <span className="rc-readonly-amount">{amountText(values.bidPayable)}</span>
                        </EntryRow>
                        <EntryRow label="Comp.Comm">
                          <span className="rc-readonly-amount">
                            {amountText(values.companyCommission)}
                          </span>
                        </EntryRow>
                        <EntryRow label="Divd. Payable">
                          <span className="rc-readonly-amount">
                            {amountText(values.dividendPayable)}
                          </span>
                        </EntryRow>
                        <EntryRow label="Subscription">
                          <span className="rc-readonly-amount">
                            {amountText(values.subscriptionAmount)}
                          </span>
                        </EntryRow>
                        <EntryRow label="Dividend">
                          <span className="rc-readonly-amount">{amountText(values.dividend)}</span>
                        </EntryRow>
                        <EntryRow label="Net Payable">
                          <span className="rc-readonly-amount">{amountText(values.netPayable)}</span>
                        </EntryRow>
                      </div>
                    </div>
                  </section>
                </div>

                <aside className="rc-entry-side">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Prized Subscriber Details
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong>
                          {loadingPreview
                            ? 'Loading…'
                            : values.prizedSubscriberName || values.bidderName || '—'}
                        </strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong style={{ whiteSpace: 'pre-wrap' }}>
                          {values.prizedSubscriberAddress || '—'}
                        </strong>
                      </div>
                    </div>
                  </section>
                </aside>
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
