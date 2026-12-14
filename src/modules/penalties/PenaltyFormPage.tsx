/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the penalty form page for the penalties.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Building2, CalendarCheck, Gavel, ReceiptIndianRupee, UserRound } from 'lucide-react';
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
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { memberReceiptApi, type GroupMemberOption } from '../../services/memberReceiptService';
import {
  buildPenaltyPayload,
  emptyPenaltyForm,
  penaltyApi,
  recordToPenaltyForm,
  sumChargeFields,
  type PenaltyFormValues,
} from '../../services/penaltyService';
import '../../styles/member-receipt.css';
import {
  money,
  moneyField,
  num,
  sanitizeMoney,
  todayIso,
} from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/penalties-entry-list';
const SERIES = 'PNLT';

/*
 * This function is used to define the ChargeKey type.
*/
type ChargeKey = 'bankCharge' | 'prlAmount' | 'othersAmount' | 'ucplAmount' | 'mrclAmount';

const CHARGES: Array<{ key: ChargeKey; label: string }> = [
  { key: 'bankCharge', label: 'Bank Charge' },
  { key: 'prlAmount', label: 'PRL' },
  { key: 'othersAmount', label: 'Others' },
  { key: 'ucplAmount', label: 'UCPL' },
  { key: 'mrclAmount', label: 'MRCL' },
];

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const clearedPosition: Partial<PenaltyFormValues> = {
  groupMemberId: '',
  memberName: '',
  memberAddress: '',
  enrollmentDate: '',
  previousCharges: '0',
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
      : Yup.string().required('Member details could not be loaded for this ticket'),
    transactionDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      )
      .test('after-enrol', 'Transaction date cannot be before the enrollment date', function (value) {
        const enrolled = String(this.parent.enrollmentDate ?? '').slice(0, 10);
        return !value || !enrolled || value >= enrolled;
      }),
    paymentSeries: Yup.string()
      .trim()
      .required('Series is required')
      .max(10, 'Max 10 characters')
      .matches(/^[A-Za-z0-9/-]+$/, 'Only letters, digits, / and -'),
    paymentNo: Yup.string()
      .trim()
      .matches(/^\d*$/, 'Number must be digits only')
      .max(9, 'Max 9 digits')
      .test('gt0', 'Number must be greater than 0', (value) => !value || Number(value) > 0),
    noticeType: Yup.string().trim().max(80, 'Max 80 characters'),
    noticeDate: Yup.string().test('not-future', 'Notice date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
    bankCharge: moneyField('Bank charge'),
    prlAmount: moneyField('PRL'),
    othersAmount: moneyField('Others'),
    ucplAmount: moneyField('UCPL'),
    mrclAmount: moneyField('MRCL'),
    totalAmount: Yup.string().test(
      'charges-total',
      'Enter at least one charge — total must be greater than zero',
      function () {
        return sumChargeFields(this.parent as PenaltyFormValues) > 0;
      }
    ),
  });

/*
 * This function is used to define the PenaltyFormPage type.
*/
export default function PenaltyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const penaltyId = id ? Number(id) : null;
  const isEdit = penaltyId !== null && !Number.isNaN(penaltyId);

  const [initialValues, setInitialValues] = useState<PenaltyFormValues>(emptyPenaltyForm());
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
        void penaltyApi
          .nextNumber(Number(only), SERIES)
          .then((next) =>
            setInitialValues((current) => ({
              ...current,
              paymentSeries: next.paymentSeries || SERIES,
              paymentNo: String(next.paymentNo),
            }))
          )
          .catch(() => undefined);
      }
    });
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || penaltyId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await penaltyApi.get(penaltyId);
        if (cancelled) return;
        const form = recordToPenaltyForm(record);
        setInitialValues(form);
        if (form.groupId) void loadTickets(form.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load penalty.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, penaltyId, loadTickets]);

  const groupsForBranch = useCallback(
    (branchId: string) =>
      branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups,
    [allGroups]
  );

  const loadNextNumber = async (
    branchId: string,
    setValues: (patch: Partial<PenaltyFormValues>) => void
  ) => {
    if (isEdit || !branchId) return;
    try {
      const next = await penaltyApi.nextNumber(Number(branchId), SERIES);
      setValues({ paymentSeries: next.paymentSeries || SERIES, paymentNo: String(next.paymentNo) });
    } catch {
      setValues({ paymentSeries: SERIES, paymentNo: '' });
    }
  };

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: (patch: Partial<PenaltyFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) {
      setValues(clearedPosition);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await penaltyApi.preview(Number(branchId), Number(groupId), ticketNumber.trim());
      setValues({
        groupMemberId: String(preview.groupMemberId ?? ''),
        memberName: (preview.memberName as string) || '',
        memberAddress: (preview.memberAddress as string) || '',
        enrollmentDate: preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '',
        previousCharges: String(preview.previousCharges ?? 0),
      });
      void loadNextNumber(branchId, setValues);
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member details.'));
      setValues(clearedPosition);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: PenaltyFormValues,
    helpers: FormikHelpers<PenaltyFormValues>
  ) => {
    helpers.setStatus(null);
    const total = sumChargeFields(values);
    try {
      const payload = buildPenaltyPayload({ ...values, totalAmount: String(total) });
      if (isEdit && penaltyId) {
        await penaltyApi.update(penaltyId, payload);
        navigate(LIST_PATH, { state: { flash: 'Penalty updated successfully.' } });
        return;
      }
      await penaltyApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Penalty of ₹${money(total)} saved for ${values.memberName}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save penalty.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Gavel size={18} />}
      title={isEdit ? 'Edit Penalty' : 'New Penalty'}
      subtitle="Transactions → Members → Penalties Entry"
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
          {({ values, errors, touched, setFieldValue, setFieldTouched, setValues, isSubmitting, status, submitCount }) => {
            const invalid = (name: keyof PenaltyFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<PenaltyFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const total = sumChargeFields(values);
            const totalInvalid = Boolean(errors.totalAmount) && (submitCount > 0 || touched.totalAmount);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Ticket">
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
                              const branchId = event.target.value;
                              patch({ branchId, groupId: '', ticketNumber: '', ...clearedPosition });
                              setTickets([]);
                              setPreviewError(null);
                              void loadNextNumber(branchId, patch);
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
                          <ReqLabel htmlFor="memberName">Member</ReqLabel>
                          <Field
                            id="memberName"
                            name="memberName"
                            readOnly
                            placeholder={loadingPreview ? 'Loading…' : 'Filled from the selected ticket'}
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

                    <MasterSection icon={<CalendarCheck size={15} />} title="Transaction & Notice">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="transactionDate">Date of Transaction</ReqLabel>
                          <Field
                            id="transactionDate"
                            name="transactionDate"
                            type="date"
                            max={todayIso()}
                            min={values.enrollmentDate || undefined}
                            className={`form-control${invalid('transactionDate')}`}
                          />
                          <MasterFieldError name="transactionDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required={!isEdit} htmlFor="paymentNo">Series &amp; No</ReqLabel>
                          <div className="d-flex gap-2">
                            <Field
                              id="paymentSeries"
                              name="paymentSeries"
                              readOnly={isEdit}
                              maxLength={10}
                              className={`form-control${invalid('paymentSeries')}`}
                              style={{ maxWidth: 100 }}
                            />
                            <Field
                              id="paymentNo"
                              name="paymentNo"
                              readOnly={isEdit}
                              inputMode="numeric"
                              maxLength={9}
                              placeholder="Auto"
                              className={`form-control${invalid('paymentNo')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue('paymentNo', event.target.value.replace(/\D/g, ''))
                              }
                            />
                          </div>
                          <MasterFieldError name="paymentSeries" />
                          <MasterFieldError name="paymentNo" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="noticeDate">Notice Date</ReqLabel>
                          <Field
                            id="noticeDate"
                            name="noticeDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('noticeDate')}`}
                          />
                          <MasterFieldError name="noticeDate" />
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="noticeType">Notice Type</ReqLabel>
                          <Field
                            id="noticeType"
                            name="noticeType"
                            maxLength={80}
                            placeholder="e.g. First notice, Final notice"
                            className={`form-control${invalid('noticeType')}`}
                          />
                          <MasterFieldError name="noticeType" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<ReceiptIndianRupee size={15} />}
                      title="Charges"
                      hint="Enter the amount for each applicable charge. The total must be greater than zero."
                    >
                      <div className="row g-2 g-md-3">
                        {CHARGES.map((charge) => (
                          <div key={charge.key} className="col-6 col-md-4">
                            <ReqLabel htmlFor={charge.key}>{charge.label} (₹)</ReqLabel>
                            <Field
                              id={charge.key}
                              name={charge.key}
                              inputMode="decimal"
                              placeholder="0.00"
                              className={`form-control text-end${invalid(charge.key) || (totalInvalid ? ' is-invalid' : '')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                const next = { ...values, [charge.key]: sanitizeMoney(event.target.value) };
                                patch({
                                  [charge.key]: next[charge.key],
                                  totalAmount: String(sumChargeFields(next)),
                                });
                              }}
                              onBlur={() => {
                                void setFieldTouched(charge.key, true);
                                void setFieldTouched('totalAmount', true, false);
                              }}
                            />
                            <MasterFieldError name={charge.key} />
                          </div>
                        ))}
                        <div className="col-6 col-md-4">
                          <ReqLabel htmlFor="totalAmount">Total (₹)</ReqLabel>
                          <input
                            id="totalAmount"
                            readOnly
                            value={money(total)}
                            className={`form-control text-end fw-semibold${totalInvalid ? ' is-invalid' : ''}`}
                          />
                        </div>
                      </div>
                      {totalInvalid ? (
                        <div className="gr-field-error mt-1">{errors.totalAmount}</div>
                      ) : null}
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
                            {loadingPreview ? 'Loading member…' : values.memberName || 'No ticket selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.memberName
                              ? `Ticket ${values.ticketNumber} · Enrolled ${formatDate(values.enrollmentDate)}`
                              : 'Pick a group and ticket to see the member'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-amber">
                          <span>Previous Charges</span>
                          <strong>₹{money(num(values.previousCharges))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>This Penalty</span>
                          <strong>₹{money(total)}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-blue rc-side-stat--wide">
                        <span>Total Charges (incl. this)</span>
                        <strong>₹{money(num(values.previousCharges) + total)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Series / No</dt>
                        <dd>
                          {values.paymentSeries || SERIES} {values.paymentNo || '(auto)'}
                        </dd>
                        <dt>Enrolled on</dt>
                        <dd>{formatDate(values.enrollmentDate)}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Penalty' : 'Save Penalty'}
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
