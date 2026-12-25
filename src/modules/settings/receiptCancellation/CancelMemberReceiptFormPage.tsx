/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cancel member receipt form page for the settings receipt cancellation.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { AlertTriangle, FileX2, IndianRupee, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { ConfirmDialog } from '../../../components/ui';
import { useChitReceiptModal } from '../../../components/receipts/ChitReceiptModal';
import { loadReceiptCompany, slipFromCancelReceipt } from '../../../components/receipts/chitReceiptModel';
import TxnEntryActions from '../../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode, type TxnSaveMode } from '../../../components/transactions/txnSaveMode';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { receiptCancellationApi } from '../../../services/receiptCancellationService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/chit-group-list.css';
import '../../../styles/enrollment-list.css';
import '../../../styles/legal-entry.css';
import '../../../styles/master-crud.css';
import '../../../styles/member-receipt.css';
import '../../../styles/receipt-entry.css';
import {
  money,
  moneyField,
  num,
  sanitizeMoney,
  todayIso,
} from '../../member-receipts/receiptFormUtils';
import { DateField, EntryError, EntryRow } from '../../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryTitle,
} from '../../suiteFileMasters/suitFileEntry';
import '../../utilities/utilityTools.css';

const LIST_PATH = '/settings/receipt-cancellation';
const MODES = ['Cash', 'Cheque', 'DD', 'RTGS/NEFT', 'Transfer'];
const DEFAULT_REASONS = [
  'Wrong Amount',
  'Duplicate Receipt',
  'Wrong Subscriber',
  'Wrong Chit Group',
  'Payment Failed',
  'Data Entry Mistake',
  'Other',
];

/*
 * This function is used to define the FormValues type.
*/
type FormValues = {
  branchId: string;
  receiptDate: string;
  subscriberName: string;
  groupCode: string;
  ticketNumber: string;
  mode: string;
  receiptSeries: string;
  receiptNo: string;
  receiptAmount: string;
  cancellationReason: string;
  additionalRemarks: string;
};

/*
 * This function is used to define the emptyForm type.
*/
const emptyForm = (): FormValues => ({
  branchId: '',
  receiptDate: todayIso(),
  subscriberName: '',
  groupCode: '',
  ticketNumber: '',
  mode: 'Cash',
  receiptSeries: '',
  receiptNo: '',
  receiptAmount: '',
  cancellationReason: '',
  additionalRemarks: '',
});

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  receiptDate: Yup.string()
    .required('Date of receipt is required')
    .test('not-future', 'Receipt date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  subscriberName: Yup.string()
    .trim()
    .required('Subscriber is required')
    .min(2, 'Minimum 2 characters')
    .max(150, 'Max 150 characters'),
  groupCode: Yup.string()
    .trim()
    .required('Group is required')
    .max(80, 'Max 80 characters'),
  ticketNumber: Yup.string()
    .trim()
    .required('Ticket no is required')
    .max(40, 'Max 40 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  mode: Yup.string().oneOf(MODES, 'Select a valid mode').required('Mode is required'),
  receiptSeries: Yup.string()
    .trim()
    .max(10, 'Max 10 characters')
    .matches(/^[A-Za-z0-9-]*$/, 'Only letters, digits and -'),
  receiptNo: Yup.string()
    .trim()
    .required('Receipt no is required')
    .max(10, 'Max 10 digits')
    .matches(/^\d*$/, 'Receipt number must be digits only'),
  receiptAmount: moneyField('Receipt amount')
    .required('Receipt amount is required')
    .test('gt0', 'Receipt amount must be greater than 0', (value) => num(value) > 0),
  cancellationReason: Yup.string().required('Reason for cancellation is required'),
  additionalRemarks: Yup.string()
    .trim()
    .required('Remarks are required')
    .min(5, 'Minimum 5 characters')
    .max(250, 'Max 250 characters'),
});

/*
 * This function is used to define the receiptLabel type.
*/
const receiptLabel = (values: FormValues) =>
  [values.receiptSeries.trim(), values.receiptNo.trim()].filter(Boolean).join('/');

/*
 * This function is used to define the PendingSave type.
*/
type PendingSave = {
  values: FormValues;
  helpers: FormikHelpers<FormValues>;
  mode: TxnSaveMode;
  resolve: () => void;
};

/*
 * This function is used to define the CancelMemberReceiptFormPage type.
*/
export default function CancelMemberReceiptFormPage() {
  const navigate = useNavigate();
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [pending, setPending] = useState<PendingSave | null>(null);
  const [saving, setSaving] = useState(false);
  const [reasons, setReasons] = useState<string[]>(DEFAULT_REASONS);
  const saveMode = useTxnSaveMode();
  const [printFlash, setPrintFlash] = useState<string | null>(null);
  const receiptModal = useChitReceiptModal(() => {
    if (!printFlash) return;
    const flash = printFlash;
    setPrintFlash(null);
    navigate(LIST_PATH, { state: { flash } });
  });
  const openReceiptSlip = (values: FormValues) => {
    void receiptModal.showAsync(async () => slipFromCancelReceipt(values, await loadReceiptCompany()));
  };

  useEffect(() => {
    void receiptCancellationApi
      .lookups()
      .then((lookups) => {
        if (lookups.cancellationReasons?.length) setReasons(lookups.cancellationReasons);
      })
      .catch(() => undefined);
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
    ]).then(([branchResult, groupResult]) => {
      setBranches(branchResult.status === 'fulfilled' ? branchResult.value.data : []);
      setGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
    });
  }, []);

  const initialValues = useMemo(() => emptyForm(), []);

  const closePending = () => {
    pending?.resolve();
    setPending(null);
  };

  const runSave = async () => {
    if (!pending) return;
    const { values, helpers, mode } = pending;
    setSaving(true);
    try {
      await receiptCancellationApi.create({
        branchId: Number(values.branchId),
        receiptDate: values.receiptDate || null,
        subscriberName: values.subscriberName.trim(),
        groupCode: values.groupCode.trim(),
        ticketNumber: values.ticketNumber.trim(),
        mode: values.mode,
        receiptSeries: values.receiptSeries.trim() || null,
        receiptNo: values.receiptNo.trim(),
        receiptNumber: receiptLabel(values),
        receiptAmount: Number(values.receiptAmount || 0),
        cancellationDate: values.receiptDate || todayIso(),
        cancellationReason: values.cancellationReason,
        additionalRemarks: values.additionalRemarks.trim(),
        approvalStatus: 'Approved',
        cancellationStatus: 'Cancelled',
      });
      const message = `Receipt ${receiptLabel(values)} cancelled successfully.`;
      closePending();
      if (mode === 'print') {
        setPrintFlash(message);
        openReceiptSlip(values);
        return;
      }
      await finishTxnSave({
        mode,
        isEdit: false,
        flash: message,
        listPath: LIST_PATH,
        navigate,
        print: () => openReceiptSlip(values),
        resetForNew: () => {
          helpers.resetForm({
            values: { ...emptyForm(), branchId: values.branchId, receiptDate: values.receiptDate },
          });
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save cancellation.'));
      closePending();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik<FormValues>
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={(values, helpers) =>
          new Promise<void>((resolve) => {
            helpers.setStatus(null);
            setPending({ values, helpers, mode: saveMode.take(), resolve });
          })
        }
      >
        {({ values, isSubmitting, status, submitForm, setValues }) => {
          const branchGroups = values.branchId
            ? groups.filter((group) => group.branchId === Number(values.branchId))
            : [];
          const branchName =
            branches.find((branch) => String(branch.branchID) === values.branchId)?.branchName ?? '';

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<FileX2 size={18} aria-hidden="true" />}
                title="Cancel Member Receipt"
                entity="receiptCancellation"
                codeLabel="Cancellation Code"
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <FileX2 size={15} aria-hidden="true" />
                      Cancel Member Receipt
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branchId = event.target.value;
                            void setValues((cur) => ({ ...cur, branchId }));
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
                      <EntryRow label="Date Of Receipt" required>
                        <DateField name="receiptDate" />
                        <EntryError name="receiptDate" />
                      </EntryRow>
                      <EntryRow label="Subscriber" required>
                        <Field name="subscriberName" maxLength={150} placeholder="Subscriber name" />
                        <EntryError name="subscriberName" />
                      </EntryRow>
                      <EntryRow label="Group & Tkt No" required>
                        <span className="rc-group-ticket sf-group-ticket">
                          <Field
                            name="groupCode"
                            maxLength={80}
                            placeholder={values.branchId ? 'Group code' : 'Select branch first'}
                            list={branchGroups.length ? 'cancel-receipt-groups' : undefined}
                          />
                          <Field name="ticketNumber" maxLength={40} aria-label="Ticket number" />
                        </span>
                        <EntryError name="groupCode" />
                        <EntryError name="ticketNumber" />
                      </EntryRow>
                      {branchGroups.length ? (
                        <datalist id="cancel-receipt-groups">
                          {branchGroups.map((group) => (
                            <option key={group.groupId} value={group.groupCode || group.groupName}>
                              {group.groupName}
                            </option>
                          ))}
                        </datalist>
                      ) : null}
                      <EntryRow label="Mode" required>
                        <Field as="select" name="mode">
                          {MODES.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="mode" />
                      </EntryRow>
                      <EntryRow label="Receipt No" required>
                        <span className="rc-receipt-pair">
                          <Field name="receiptSeries">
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
                                maxLength={10}
                                placeholder="Series"
                                aria-label="Receipt series"
                                onChange={(event) =>
                                  void setValues((cur) => ({
                                    ...cur,
                                    receiptSeries: event.target.value.toUpperCase(),
                                  }))
                                }
                                onBlur={field.onBlur}
                              />
                            )}
                          </Field>
                          <Field name="receiptNo">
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
                                placeholder="Receipt no"
                                aria-label="Receipt number"
                                onChange={(event) =>
                                  void setValues((cur) => ({
                                    ...cur,
                                    receiptNo: event.target.value.replace(/\D/g, ''),
                                  }))
                                }
                                onBlur={field.onBlur}
                              />
                            )}
                          </Field>
                        </span>
                        <EntryError name="receiptSeries" />
                        <EntryError name="receiptNo" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <IndianRupee size={15} aria-hidden="true" />
                      Receipt Amount, Installments & Charges
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Receipt Amount" required>
                        <Field name="receiptAmount">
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
                              placeholder="0.00"
                              onChange={(event) =>
                                void setValues((cur) => ({
                                  ...cur,
                                  receiptAmount: sanitizeMoney(event.target.value),
                                }))
                              }
                              onBlur={field.onBlur}
                            />
                          )}
                        </Field>
                        <EntryError name="receiptAmount" />
                      </EntryRow>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <UserRound size={15} aria-hidden="true" />
                      Reason For Cancellation
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Reason" required>
                        <Field as="select" name="cancellationReason">
                          <option value="">Select reason</option>
                          {reasons.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="cancellationReason" />
                      </EntryRow>
                      <EntryRow label="Remarks" required>
                        <Field
                          as="textarea"
                          name="additionalRemarks"
                          rows={3}
                          maxLength={250}
                          placeholder="Describe why this receipt is being cancelled"
                        />
                        <EntryError name="additionalRemarks" />
                      </EntryRow>
                    </div>
                  </section>
                </div>

                <SuitFileEntrySide
                  sections={[
                    {
                      title: 'Receipt Information',
                      lines: [
                        ['Branch', branchName],
                        ['Receipt', receiptLabel(values)],
                        ['Date', values.receiptDate ? values.receiptDate.split('-').reverse().join('/') : ''],
                        ['Subscriber', values.subscriberName.trim()],
                        ['Group / Tkt', `${values.groupCode.trim() || '—'} / ${values.ticketNumber.trim() || '—'}`],
                        ['Mode', values.mode],
                        ['Amount', values.receiptAmount ? `₹${money(num(values.receiptAmount))}` : ''],
                        ['Reason', values.cancellationReason],
                        ['Status', 'Cancelled'],
                      ],
                    },
                  ]}
                >
                  <div className="ut-note is-warn">
                    <AlertTriangle size={15} />
                    <span>
                      Saving records this receipt as <strong>cancelled and approved</strong>. Check the
                      receipt number and amount before saving.
                    </span>
                  </div>
                </SuitFileEntrySide>
              </div>

              <TxnEntryActions
                isSubmitting={isSubmitting || saving}
                saveLabel="Save"
                listPath={LIST_PATH}
                onPrint={() => openReceiptSlip(values)}
                saveMode={saveMode}
                submitForm={submitForm}
              />
            </Form>
          );
        }}
      </Formik>

      <ConfirmDialog
        open={Boolean(pending)}
        title="Cancel Member Receipt"
        message={
          pending
            ? `Cancel receipt ${receiptLabel(pending.values)} of ${pending.values.subscriberName.trim()} (${pending.values.groupCode.trim()} / ${pending.values.ticketNumber.trim()}) for ₹${money(num(pending.values.receiptAmount))}? Reason: ${pending.values.cancellationReason}. This is recorded as an approved cancellation.`
            : ''
        }
        confirmLabel="Cancel Receipt"
        cancelLabel="Go Back"
        danger
        busy={saving}
        onCancel={() => {
          if (saving) return;
          closePending();
        }}
        onConfirm={() => void runSave()}
      />
      {receiptModal.modal}
    </div>
  );
}
