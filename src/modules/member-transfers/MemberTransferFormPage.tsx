/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member transfer form page for the member transfers.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { ArrowLeftRight, HeartHandshake, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import { LoadingSpinner } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import { memberApi } from '../../services/memberService';
import {
  buildMemberTransferPayload,
  emptyMemberTransferForm,
  memberTransferApi,
  recordToMemberTransferForm,
  type MemberTransferFormValues,
} from '../../services/memberTransferService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/member-transfer-entry-list';

const NAME_RE = /^[A-Za-z .'-]*$/;
const NAME_MSG = "Only letters, spaces and . ' -";

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the nameField type.
*/
const nameField = (max: number) =>
  Yup.string().trim().max(max, `Max ${max} characters`).matches(NAME_RE, NAME_MSG);

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  groupId: Yup.string().required('Group is required'),
  ticketNumber: Yup.string().trim().required('Ticket is required'),
  transferDate: Yup.string()
    .required('Transfer date is required')
    .test('not-future', 'Transfer date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-enrol', 'Transfer date cannot be before the enrollment date', function (value) {
      const enrolled = String(this.parent.enrollmentDate ?? '').slice(0, 10);
      return !value || !enrolled || value >= enrolled;
    }),
  transfereeName: nameField(100)
    .required('Transfer To is required')
    .min(2, 'Enter a valid name')
    .test('different', 'Transferee must be different from the current subscriber', function (value) {
      const from = String(this.parent.transferorName ?? '').trim().toLowerCase();
      return !value || !from || value.trim().toLowerCase() !== from;
    }),
  businessAgent: nameField(60),
  collectionAgent: nameField(60),
  authorizedBy: nameField(60),
  reasons: Yup.string().trim().max(250, 'Max 250 characters'),
  addressCorr: Yup.string().oneOf(['Home', 'Office'], 'Select Home or Office'),
  nomineeName: nameField(100),
  nomineeRelation: nameField(30).when('nomineeName', ([nomineeName], field) =>
    String(nomineeName ?? '').trim() ? field.required('Relation is required for the nominee') : field
  ),
  nomineeAge: Yup.string()
    .trim()
    .matches(/^\d*$/, 'Age must be digits only')
    .test('range', 'Age must be between 1 and 120', (value) =>
      !value ? true : Number(value) >= 1 && Number(value) <= 120
    ),
  nomineeDoorNo: Yup.string().trim().max(20, 'Max 20 characters'),
  nomineeStreet: Yup.string().trim().max(100, 'Max 100 characters'),
  nomineeAddress: Yup.string().trim().max(250, 'Max 250 characters'),
  nomineePhone: Yup.string()
    .trim()
    .matches(/^(\d{10})?$/, 'Phone must be 10 digits'),
  nomineeCity: nameField(50),
  nomineeDistrict: nameField(50),
  nomineeState: nameField(50),
  nomineeCountry: nameField(50),
  nomineePincode: Yup.string()
    .trim()
    .matches(/^(\d{6})?$/, 'Pin code must be 6 digits'),
});

const createSchema = editSchema.shape({
  groupMemberId: Yup.string().required('Subscriber could not be loaded for this ticket'),
});

const clearedTransferor = {
  groupMemberId: '',
  transferorName: '',
  enrollmentDate: '',
  transferorAddress: '',
};

/*
 * This function is used to define the digitsOnly type.
*/
const digitsOnly = (raw: string, max: number) => raw.replace(/\D/g, '').slice(0, max);

/*
 * This function is used to define the MemberTransferFormPage type.
*/
export default function MemberTransferFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const transferId = id ? Number(id) : null;
  const isEdit = transferId !== null && !Number.isNaN(transferId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<MemberTransferFormValues>(
    emptyMemberTransferForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [tickets, setTickets] = useState<GroupMemberOption[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [memberSuggestions, setMemberSuggestions] = useState<string[]>([]);
  const suggestTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(suggestTimer.current), []);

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
    if (!isEdit || transferId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await memberTransferApi.get(transferId);
        if (cancelled) return;
        const form = recordToMemberTransferForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load member transfer.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, transferId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadTransferorPreview = async (
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<MemberTransferFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!groupId || !ticketNumber.trim()) {
      setValues(clearedTransferor);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await memberTransferApi.preview(Number(groupId), ticketNumber.trim());
      setValues({
        groupMemberId: String(preview.groupMemberId ?? ''),
        transferorName: (preview.transferorName as string) || '',
        enrollmentDate: preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '',
        transferorAddress: (preview.transferorAddress as string) || '',
        ...(preview.branchId ? { branchId: String(preview.branchId) } : {}),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load transferor details.'));
      setValues(clearedTransferor);
    } finally {
      setLoadingPreview(false);
    }
  };

  const suggestMembers = (query: string) => {
    window.clearTimeout(suggestTimer.current);
    const q = query.trim();
    if (q.length < 2) {
      setMemberSuggestions([]);
      return;
    }
    suggestTimer.current = window.setTimeout(() => {
      void memberApi
        .list({ page: 1, pageSize: 8, search: q })
        .then((result) =>
          setMemberSuggestions(
            Array.from(new Set(result.data.map((row) => row.memberName).filter(Boolean)))
          )
        )
        .catch(() => setMemberSuggestions([]));
    }, 300);
  };

  const resolveTransfereeAddress = async (
    name: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const q = name.trim();
    if (!q) {
      void setFieldValue('transfereeAddress', '');
      return;
    }
    try {
      const result = await memberApi.list({ page: 1, pageSize: 5, search: q });
      const match =
        result.data.find((row) => row.memberName?.toLowerCase() === q.toLowerCase()) ??
        result.data[0];
      if (!match) {
        void setFieldValue('transfereeAddress', '');
        return;
      }
      const detail = await memberApi.get(match.memberId);
      const addresses = detail.addresses ?? [];
      const preferred =
        addresses.find((addr) => addr.addressType?.toLowerCase() === 'current') ?? addresses[0];
      const parts = [
        preferred?.addressLine1,
        preferred?.addressLine2,
        preferred?.city,
        preferred?.district,
        preferred?.state,
        preferred?.pincode,
      ].filter(Boolean);
      void setFieldValue('transfereeAddress', parts.join(', '));
    } catch {
      void setFieldValue('transfereeAddress', '');
    }
  };


  const resetForNew = async (values: MemberTransferFormValues, helpers: FormikHelpers<MemberTransferFormValues>) => {
    const blank = emptyMemberTransferForm();
    const next: MemberTransferFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      transferDate: values.transferDate || blank.transferDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setMemberSuggestions([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: MemberTransferFormValues,
    helpers: FormikHelpers<MemberTransferFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildMemberTransferPayload(values);
      if (isEdit && transferId) {
        await memberTransferApi.update(transferId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Member transfer updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await memberTransferApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Ticket ${values.ticketNumber} transferred from ${values.transferorName} to ${values.transfereeName.trim()}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save member transfer.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Member Transfer' : 'Member Transfer Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading member transfer…" size="sm" />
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
        {({ values, setFieldValue, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<MemberTransferFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <ArrowLeftRight size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="memberTransfer" label="Transfer Code" recordId={transferId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <ArrowLeftRight size={15} aria-hidden="true" />
                      Member Transfer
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
                              ...clearedTransferor,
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
                      <EntryRow label="Group & Tkt No" required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              patch({ groupId, ticketNumber: '', ...clearedTransferor });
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
                                list="member-transfer-tickets"
                                onChange={(event) => {
                                  field.onChange(event);
                                  void loadTransferorPreview(
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                                onBlur={(event) => {
                                  field.onBlur(event);
                                  void loadTransferorPreview(
                                    values.groupId,
                                    event.target.value,
                                    patch
                                  );
                                }}
                              />
                            )}
                          </Field>
                          <datalist id="member-transfer-tickets">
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
                      <EntryRow label="Transfer Date" required>
                        <DateField name="transferDate" />
                        <EntryError name="transferDate" />
                      </EntryRow>
                      <EntryRow label="Subscriber">
                        <input
                          readOnly
                          value={loadingPreview ? 'Loading…' : values.transferorName}
                          aria-label="Subscriber"
                        />
                      </EntryRow>
                      <EntryRow label="Transfer To" required>
                        <Field name="transfereeName">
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
                              maxLength={100}
                              list="transferee-options"
                              autoComplete="off"
                              onChange={(event) => {
                                void setFieldValue('transfereeName', event.target.value);
                                suggestMembers(event.target.value);
                              }}
                              onBlur={(event) => {
                                field.onBlur(event);
                                void resolveTransfereeAddress(values.transfereeName, setFieldValue);
                              }}
                            />
                          )}
                        </Field>
                        <datalist id="transferee-options">
                          {memberSuggestions.map((name) => (
                            <option key={name} value={name} />
                          ))}
                        </datalist>
                        <EntryError name="transfereeName" />
                      </EntryRow>
                      <EntryRow label="Buss. Agent">
                        <Field name="businessAgent" maxLength={60} />
                        <EntryError name="businessAgent" />
                      </EntryRow>
                      <EntryRow label="Coll.Agent">
                        <Field name="collectionAgent" maxLength={60} />
                        <EntryError name="collectionAgent" />
                      </EntryRow>
                      <EntryRow label="Authorized By">
                        <Field name="authorizedBy" maxLength={60} />
                        <EntryError name="authorizedBy" />
                      </EntryRow>
                      <EntryRow label="Reasons">
                        <Field name="reasons" as="textarea" rows={3} maxLength={250} />
                        <EntryError name="reasons" />
                      </EntryRow>
                      <EntryRow label="Address Corr.">
                        <span className="rc-choice-row">
                          <label>
                            <Field type="radio" name="addressCorr" value="Home" />
                            Home
                          </label>
                          <label>
                            <Field type="radio" name="addressCorr" value="Office" />
                            Office
                          </label>
                        </span>
                        <EntryError name="addressCorr" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <HeartHandshake size={15} aria-hidden="true" />
                      Nominee Information
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Name">
                        <Field name="nomineeName" maxLength={100} />
                        <EntryError name="nomineeName" />
                      </EntryRow>
                      <EntryRow label="Relation">
                        <Field name="nomineeRelation" maxLength={30} />
                        <EntryError name="nomineeRelation" />
                      </EntryRow>
                      <EntryRow label="Age">
                        <Field name="nomineeAge">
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
                                void setFieldValue('nomineeAge', digitsOnly(event.target.value, 3))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="nomineeAge" />
                      </EntryRow>
                      <EntryRow label="Fill Subscriber Address">
                        <label className="cg-entry-check">
                          <Field
                            type="checkbox"
                            name="fillSubscriberAddress"
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              const checked = event.target.checked;
                              patch({
                                fillSubscriberAddress: checked,
                                ...(checked ? { nomineeAddress: values.transferorAddress } : {}),
                              });
                            }}
                          />
                          <span className="cg-entry-switch" aria-hidden="true" />
                          <span className="cg-entry-check-text">Fill Subscriber Address</span>
                        </label>
                      </EntryRow>
                      <EntryRow label="Door.No">
                        <Field name="nomineeDoorNo" maxLength={20} />
                        <EntryError name="nomineeDoorNo" />
                      </EntryRow>
                      <EntryRow label="Street Name">
                        <Field name="nomineeStreet" maxLength={100} />
                        <EntryError name="nomineeStreet" />
                      </EntryRow>
                      <EntryRow label="Address">
                        <Field name="nomineeAddress" as="textarea" rows={2} maxLength={250} />
                        <EntryError name="nomineeAddress" />
                      </EntryRow>
                      <EntryRow label="Phone">
                        <Field name="nomineePhone">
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
                              maxLength={10}
                              onChange={(event) =>
                                void setFieldValue('nomineePhone', digitsOnly(event.target.value, 10))
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="nomineePhone" />
                      </EntryRow>
                      <EntryRow label="City">
                        <Field name="nomineeCity" maxLength={50} />
                        <EntryError name="nomineeCity" />
                      </EntryRow>
                      <EntryRow label="District">
                        <Field name="nomineeDistrict" maxLength={50} />
                        <EntryError name="nomineeDistrict" />
                      </EntryRow>
                      <EntryRow label="State">
                        <Field name="nomineeState" maxLength={50} />
                        <EntryError name="nomineeState" />
                      </EntryRow>
                      <EntryRow label="Country">
                        <Field name="nomineeCountry" maxLength={50} />
                        <EntryError name="nomineeCountry" />
                      </EntryRow>
                      <EntryRow label="Pin Code">
                        <Field name="nomineePincode">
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
                              maxLength={6}
                              onChange={(event) =>
                                void setFieldValue(
                                  'nomineePincode',
                                  digitsOnly(event.target.value, 6)
                                )
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="nomineePincode" />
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
                        <strong>{formatDate(values.enrollmentDate)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong>{loadingPreview ? 'Loading…' : values.transferorName || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong style={{ whiteSpace: 'pre-wrap' }}>
                          {values.transferorAddress || '—'}
                        </strong>
                      </div>
                    </div>
                  </section>
                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Transferee Information
                    </h3>
                    <div className="rc-side-card rc-refund-info">
                      <div className="rc-refund-line">
                        <span>Name</span>
                        <strong>{values.transfereeName.trim() || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong style={{ whiteSpace: 'pre-wrap' }}>
                          {values.transfereeAddress || '—'}
                        </strong>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('Member Transfer Entry', [
                    ['Transfer Date', formatDate(values.transferDate)],
                    ['Ticket', values.ticketNumber],
                    ['Subscriber', values.transferorName],
                    ['Transfer To', values.transfereeName],
                    ['Authorized By', values.authorizedBy],
                    ['Reasons', values.reasons],
                    ['Nominee', values.nomineeName],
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
