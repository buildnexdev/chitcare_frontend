/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member transfer form page for the member transfers.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  ArrowLeftRight,
  ArrowRight,
  ClipboardList,
  HeartHandshake,
  Ticket,
  UserRound,
} from 'lucide-react';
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
import '../../styles/member-receipt.css';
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

  const handleSubmit = async (
    values: MemberTransferFormValues,
    helpers: FormikHelpers<MemberTransferFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildMemberTransferPayload(values);
      if (isEdit && transferId) {
        await memberTransferApi.update(transferId, payload);
        navigate(LIST_PATH, { state: { flash: 'Member transfer updated successfully.' } });
        return;
      }
      await memberTransferApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Ticket ${values.ticketNumber} transferred from ${values.transferorName} to ${values.transfereeName.trim()}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save member transfer.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ArrowLeftRight size={18} />}
      title={isEdit ? 'Edit Member Transfer' : 'New Member Transfer'}
      subtitle="Transactions → Members → Member Transfer Entry"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={isEdit ? editSchema : createSchema}
          onSubmit={handleSubmit}
        >
          {({
            values,
            errors,
            touched,
            setFieldValue,
            setFieldTouched,
            setValues,
            isSubmitting,
            status,
          }) => {
            const invalid = (name: keyof MemberTransferFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<MemberTransferFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const textInput = (
              name: keyof MemberTransferFormValues,
              label: string,
              maxLength: number,
              col = 'col-12 col-md-4'
            ) => (
              <div className={col}>
                <ReqLabel htmlFor={name}>{label}</ReqLabel>
                <Field
                  id={name}
                  name={name}
                  maxLength={maxLength}
                  className={`form-control${invalid(name)}`}
                />
                <MasterFieldError name={name} />
              </div>
            );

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
                              void loadTransferorPreview(values.groupId, ticketNumber, patch);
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
                          {values.ticketNumber ? <MasterFieldError name="groupMemberId" /> : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<ClipboardList size={15} />} title="Transfer Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="transferDate">Transfer Date</ReqLabel>
                          <Field
                            id="transferDate"
                            name="transferDate"
                            type="date"
                            max={todayIso()}
                            min={values.enrollmentDate || undefined}
                            className={`form-control${invalid('transferDate')}`}
                          />
                          <MasterFieldError name="transferDate" />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel required htmlFor="transfereeName">Transfer To</ReqLabel>
                          <Field
                            id="transfereeName"
                            name="transfereeName"
                            maxLength={100}
                            list="transferee-options"
                            autoComplete="off"
                            placeholder="Type the new subscriber's name"
                            className={`form-control${invalid('transfereeName')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              void setFieldValue('transfereeName', event.target.value);
                              suggestMembers(event.target.value);
                            }}
                            onBlur={() => {
                              void setFieldTouched('transfereeName', true);
                              void resolveTransfereeAddress(values.transfereeName, setFieldValue);
                            }}
                          />
                          <datalist id="transferee-options">
                            {memberSuggestions.map((name) => (
                              <option key={name} value={name} />
                            ))}
                          </datalist>
                          <MasterFieldError name="transfereeName" />
                        </div>
                        {textInput('businessAgent', 'Business Agent', 60)}
                        {textInput('collectionAgent', 'Collection Agent', 60)}
                        {textInput('authorizedBy', 'Authorized By', 60)}
                        <div className="col-12 col-md-8">
                          <ReqLabel htmlFor="reasons">Reasons</ReqLabel>
                          <Field
                            id="reasons"
                            name="reasons"
                            as="textarea"
                            rows={2}
                            maxLength={250}
                            placeholder="Why is this ticket being transferred?"
                            className={`form-control${invalid('reasons')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="reasons" />
                            <small className="text-muted ms-auto">{values.reasons.length}/250</small>
                          </div>
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel>Address for Correspondence</ReqLabel>
                          <div className="mc-choice-group">
                            <label className="mc-choice">
                              <Field type="radio" name="addressCorr" value="Home" />
                              <span>Home</span>
                            </label>
                            <label className="mc-choice">
                              <Field type="radio" name="addressCorr" value="Office" />
                              <span>Office</span>
                            </label>
                          </div>
                          <MasterFieldError name="addressCorr" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<HeartHandshake size={15} />}
                      title="Nominee Information"
                      hint="Optional. Relation is required once a nominee name is entered."
                    >
                      <div className="row g-2 g-md-3">
                        {textInput('nomineeName', 'Name', 100, 'col-12 col-md-5')}
                        {textInput('nomineeRelation', 'Relation', 30, 'col-6 col-md-4')}
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="nomineeAge">Age</ReqLabel>
                          <Field
                            id="nomineeAge"
                            name="nomineeAge"
                            inputMode="numeric"
                            maxLength={3}
                            className={`form-control${invalid('nomineeAge')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('nomineeAge', digitsOnly(event.target.value, 3))
                            }
                          />
                          <MasterFieldError name="nomineeAge" />
                        </div>
                        <div className="col-12">
                          <div className="mc-choice-group">
                            <label className="mc-choice">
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
                              <span>Fill subscriber address</span>
                            </label>
                          </div>
                        </div>
                        {textInput('nomineeDoorNo', 'Door No', 20, 'col-6 col-md-3')}
                        {textInput('nomineeStreet', 'Street', 100, 'col-6 col-md-9')}
                        <div className="col-12">
                          <ReqLabel htmlFor="nomineeAddress">Address</ReqLabel>
                          <Field
                            id="nomineeAddress"
                            name="nomineeAddress"
                            as="textarea"
                            rows={2}
                            maxLength={250}
                            className={`form-control${invalid('nomineeAddress')}`}
                          />
                          <MasterFieldError name="nomineeAddress" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="nomineePhone">Phone</ReqLabel>
                          <Field
                            id="nomineePhone"
                            name="nomineePhone"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="10-digit mobile"
                            className={`form-control${invalid('nomineePhone')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('nomineePhone', digitsOnly(event.target.value, 10))
                            }
                          />
                          <MasterFieldError name="nomineePhone" />
                        </div>
                        {textInput('nomineeCity', 'City', 50)}
                        {textInput('nomineeDistrict', 'District', 50)}
                        {textInput('nomineeState', 'State', 50)}
                        {textInput('nomineeCountry', 'Country', 50)}
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="nomineePincode">Pin Code</ReqLabel>
                          <Field
                            id="nomineePincode"
                            name="nomineePincode"
                            inputMode="numeric"
                            maxLength={6}
                            className={`form-control${invalid('nomineePincode')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('nomineePincode', digitsOnly(event.target.value, 6))
                            }
                          />
                          <MasterFieldError name="nomineePincode" />
                        </div>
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
                              : values.transferorName || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.transferorName
                              ? `Ticket ${values.ticketNumber} · Enrolled ${formatDate(values.enrollmentDate)}`
                              : 'Pick a group and ticket to see the current subscriber'}
                          </div>
                        </div>
                      </div>
                      <dl className="rc-side-meta">
                        <dt>Enrolled on</dt>
                        <dd>{formatDate(values.enrollmentDate)}</dd>
                        <dt>Address</dt>
                        <dd>{values.transferorAddress || '—'}</dd>
                      </dl>

                      <div className="rc-side-title">
                        <ArrowRight size={14} />
                        Transfer To
                      </div>
                      <dl className="rc-side-meta">
                        <dt>Name</dt>
                        <dd>{values.transfereeName.trim() || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{values.transfereeAddress || '—'}</dd>
                        <dt>Transfer on</dt>
                        <dd>{formatDate(values.transferDate)}</dd>
                        <dt>Corr. address</dt>
                        <dd>{values.addressCorr}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Transfer' : 'Save Transfer'}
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
