/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the penalty form page for the penalties.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Gavel, UserRound } from 'lucide-react';
import { useRef, useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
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
import {
  buildPenaltyPayload,
  emptyPenaltyForm,
  penaltyApi,
  recordToPenaltyForm,
  sumChargeFields,
  type PenaltyFormValues,
} from '../../services/penaltyService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: PenaltyFormValues, helpers: FormikHelpers<PenaltyFormValues>) => {
    const blank = emptyPenaltyForm();
    const next: PenaltyFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      transactionDate: values.transactionDate || blank.transactionDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      try {
        const numbered = await penaltyApi.nextNumber(Number(next.branchId), SERIES);
        next.paymentSeries = numbered.paymentSeries || SERIES;
        next.paymentNo = String(numbered.paymentNo);
      } catch {
        next.paymentNo = '';
      }
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setTickets([]);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: PenaltyFormValues,
    helpers: FormikHelpers<PenaltyFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    const total = sumChargeFields(values);
    try {
      const payload = buildPenaltyPayload({ ...values, totalAmount: String(total) });
      if (isEdit && penaltyId) {
        await penaltyApi.update(penaltyId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Penalty updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await penaltyApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Penalty of ₹${money(total)} saved for ${values.memberName}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save penalty.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Penalty Entry' : 'New Penalty Entry';

  if (loadingRecord || loadError) {
    return (
      <div className="cg-entry-page legal-entry-page receipt-entry-page">
        {loadingRecord ? (
          <div className="legal-entry-state">
            <LoadingSpinner label="Loading penalty…" size="sm" />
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
        {({ values, errors, touched, setFieldValue, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<PenaltyFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const total = sumChargeFields(values);
          const loaded = Boolean(values.groupMemberId) && !loadingPreview;
          const totalInvalid = Boolean(touched.totalAmount && errors.totalAmount);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Gavel size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode entity="penalty" label="Penalty Code" recordId={penaltyId} />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Gavel size={15} aria-hidden="true" />
                      Penalties/Other Charges Recording
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Group & Ticket No." required>
                        <span className="rc-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={isEdit || !values.branchId}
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
                                list="penalty-tickets"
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
                          <datalist id="penalty-tickets">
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
                      <EntryRow label="Date Of Transaction" required>
                        <DateField name="transactionDate" />
                        <EntryError name="transactionDate" />
                      </EntryRow>
                      <EntryRow label="Member">
                        <input
                          readOnly
                          value={loadingPreview ? 'Loading…' : values.memberName}
                          aria-label="Member"
                        />
                      </EntryRow>
                      <EntryRow label="Series & No." required>
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly={isEdit} maxLength={10} />
                          <Field name="paymentNo">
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
                                readOnly={isEdit}
                                inputMode="numeric"
                                maxLength={9}
                                onChange={(event) =>
                                  void setFieldValue('paymentNo', event.target.value.replace(/\D/g, ''))
                                }
                              />
                            )}
                          </Field>
                        </span>
                        <EntryError name="paymentSeries" />
                        <EntryError name="paymentNo" />
                      </EntryRow>
                      <EntryRow label="Notice Type">
                        <Field name="noticeType" maxLength={80} />
                        <EntryError name="noticeType" />
                      </EntryRow>
                      <EntryRow label="Notice Date">
                        <DateField name="noticeDate" />
                        <EntryError name="noticeDate" />
                      </EntryRow>
                    </div>
                    <table className="rc-charge-table">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                          <th>Charge</th>
                          <th className="is-num">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {CHARGES.map((charge, index) => (
                          <tr key={charge.key}>
                            <td className="is-center">{index + 1}</td>
                            <td>{charge.label}</td>
                            <td className="is-num">
                              <Field name={charge.key}>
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
                                    inputMode="decimal"
                                    aria-label={charge.label}
                                    onChange={(event) => {
                                      const next = {
                                        ...values,
                                        [charge.key]: sanitizeMoney(event.target.value),
                                      };
                                      patch({
                                        [charge.key]: next[charge.key],
                                        totalAmount: String(sumChargeFields(next)),
                                      });
                                    }}
                                  />
                                )}
                              </Field>
                              <EntryError name={charge.key} />
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td>
                            <strong>TOTAL</strong>
                          </td>
                          <td className="is-num">
                            <strong>{money(total)}</strong>
                            {totalInvalid ? (
                              <div className="gr-field-error">{errors.totalAmount}</div>
                            ) : null}
                          </td>
                        </tr>
                      </tbody>
                    </table>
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
                        <span>Name</span>
                        <strong>{loadingPreview ? 'Loading…' : values.memberName || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Address</span>
                        <strong style={{ whiteSpace: 'pre-wrap' }}>
                          {values.memberAddress || '—'}
                        </strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Enrollment On</span>
                        <strong>{loaded ? formatDate(values.enrollmentDate) : '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Previous Charges</span>
                        <strong>{loaded ? money(num(values.previousCharges)) : '—'}</strong>
                      </div>
                    </div>
                  </section>
                </aside>
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip('New Penalty Entry', [
                    ['Date', formatDate(values.transactionDate)],
                    ['Series & No', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Ticket', values.ticketNumber],
                    ['Member', values.memberName],
                    ['Notice Type', values.noticeType],
                    ['Total', money(total)],
                    ['Previous Charges', loaded ? money(num(values.previousCharges)) : '—'],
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
