/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cancel member receipt form page for the settings receipt cancellation.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  AlertTriangle,
  Building2,
  FileX2,
  IndianRupee,
  ReceiptText,
  Save,
  UserRound,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { ConfirmDialog, notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { receiptCancellationApi } from '../../../services/receiptCancellationService';
import {
  money,
  moneyField,
  num,
  sanitizeMoney,
  todayIso,
} from '../../member-receipts/receiptFormUtils';
import '../../../styles/chit-group-list.css';
import '../../../styles/enrollment-list.css';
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
  const submitModeRef = useRef<'save' | 'save-new'>('save');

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
    const { values, helpers } = pending;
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
      if (submitModeRef.current === 'save-new') {
        notifySuccess(message);
        helpers.resetForm({
          values: { ...emptyForm(), branchId: values.branchId, receiptDate: values.receiptDate },
        });
        closePending();
      } else {
        closePending();
        navigate(LIST_PATH, { state: { flash: message } });
      }
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save cancellation.'));
      closePending();
    } finally {
      submitModeRef.current = 'save';
      setSaving(false);
    }
  };

  return (
    <MasterFormShell
      icon={<FileX2 size={18} />}
      title="Cancel Member Receipt"
      subtitle="Utilities → Cancel Member Receipts Entry"
      listPath={LIST_PATH}
    >
      <Formik<FormValues>
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={(values, helpers) =>
          new Promise<void>((resolve) => {
            helpers.setStatus(null);
            setPending({ values, helpers, resolve });
          })
        }
      >
        {({ values, errors, touched, isSubmitting, status, submitForm, setValues }) => {
          const invalid = (name: keyof FormValues) =>
            touched[name] && errors[name] ? ' is-invalid' : '';
          const branchGroups = values.branchId
            ? groups.filter((group) => group.branchId === Number(values.branchId))
            : [];
          const branchName =
            branches.find((branch) => String(branch.branchID) === values.branchId)?.branchName ?? '';
          const textInput = (
            name: keyof FormValues,
            label: string,
            options: { required?: boolean; maxLength: number; col: string; placeholder?: string; list?: string }
          ) => (
            <div className={options.col}>
              <ReqLabel required={options.required} htmlFor={name}>
                {label}
              </ReqLabel>
              <Field
                id={name}
                name={name}
                maxLength={options.maxLength}
                placeholder={options.placeholder}
                list={options.list}
                className={`form-control${invalid(name)}`}
              />
              <MasterFieldError name={name} />
            </div>
          );

          return (
            <Form noValidate>
              <div className="rc-entry-grid">
                <div className="rc-entry-main">
                  <MasterSection
                    icon={<Building2 size={15} />}
                    title="Receipt Details"
                    hint="Enter the receipt exactly as it was issued — series, number, mode and date."
                  >
                    <div className="row g-2 g-md-3">
                      <div className="col-12 col-md-6">
                        <ReqLabel required htmlFor="branchId">
                          Branch
                        </ReqLabel>
                        <Field
                          as="select"
                          id="branchId"
                          name="branchId"
                          className={`form-select${invalid('branchId')}`}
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
                        <MasterFieldError name="branchId" />
                      </div>
                      <div className="col-12 col-md-6">
                        <ReqLabel required htmlFor="receiptDate">
                          Date Of Receipt
                        </ReqLabel>
                        <Field
                          id="receiptDate"
                          name="receiptDate"
                          type="date"
                          max={todayIso()}
                          className={`form-control${invalid('receiptDate')}`}
                        />
                        <MasterFieldError name="receiptDate" />
                      </div>
                      <div className="col-12 col-md-4">
                        <ReqLabel required htmlFor="mode">
                          Mode
                        </ReqLabel>
                        <Field as="select" id="mode" name="mode" className={`form-select${invalid('mode')}`}>
                          {MODES.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </Field>
                        <MasterFieldError name="mode" />
                      </div>
                      <div className="col-6 col-md-4">
                        <ReqLabel htmlFor="receiptSeries">Receipt Series</ReqLabel>
                        <Field
                          id="receiptSeries"
                          name="receiptSeries"
                          maxLength={10}
                          placeholder="e.g. A"
                          className={`form-control${invalid('receiptSeries')}`}
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const receiptSeries = event.target.value.toUpperCase();
                            void setValues((cur) => ({ ...cur, receiptSeries }));
                          }}
                        />
                        <MasterFieldError name="receiptSeries" />
                      </div>
                      <div className="col-6 col-md-4">
                        <ReqLabel required htmlFor="receiptNo">
                          Receipt No
                        </ReqLabel>
                        <Field
                          id="receiptNo"
                          name="receiptNo"
                          inputMode="numeric"
                          maxLength={10}
                          className={`form-control${invalid('receiptNo')}`}
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const receiptNo = event.target.value.replace(/\D/g, '');
                            void setValues((cur) => ({ ...cur, receiptNo }));
                          }}
                        />
                        <MasterFieldError name="receiptNo" />
                      </div>
                    </div>
                  </MasterSection>

                  <MasterSection
                    icon={<UserRound size={15} />}
                    title="Subscriber"
                    hint="Group suggestions are based on the selected branch; any group code can be typed."
                  >
                    <div className="row g-2 g-md-3">
                      {textInput('subscriberName', 'Subscriber', {
                        required: true,
                        maxLength: 150,
                        col: 'col-12 col-md-6',
                        placeholder: 'Subscriber name',
                      })}
                      {textInput('groupCode', 'Group', {
                        required: true,
                        maxLength: 80,
                        col: 'col-8 col-md-4',
                        placeholder: values.branchId ? 'Group code' : 'Select branch first',
                        list: branchGroups.length ? 'cancel-receipt-groups' : undefined,
                      })}
                      {textInput('ticketNumber', 'Tkt No', {
                        required: true,
                        maxLength: 40,
                        col: 'col-4 col-md-2',
                      })}
                    </div>
                    {branchGroups.length ? (
                      <datalist id="cancel-receipt-groups">
                        {branchGroups.map((group) => (
                          <option key={group.groupId} value={group.groupCode || group.groupName}>
                            {group.groupName}
                          </option>
                        ))}
                      </datalist>
                    ) : null}
                  </MasterSection>

                  <MasterSection icon={<IndianRupee size={15} />} title="Receipt Amount">
                    <div className="row g-2 g-md-3">
                      <div className="col-12 col-md-4">
                        <ReqLabel required htmlFor="receiptAmount">
                          Receipt Amount (₹)
                        </ReqLabel>
                        <Field
                          id="receiptAmount"
                          name="receiptAmount"
                          inputMode="decimal"
                          placeholder="0.00"
                          className={`form-control text-end${invalid('receiptAmount')}`}
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const receiptAmount = sanitizeMoney(event.target.value);
                            void setValues((cur) => ({ ...cur, receiptAmount }));
                          }}
                        />
                        <MasterFieldError name="receiptAmount" />
                      </div>
                    </div>
                  </MasterSection>

                  <MasterSection
                    icon={<FileX2 size={15} />}
                    title="Reason For Cancellation"
                    hint="Recorded with the cancellation for audit."
                  >
                    <div className="row g-2 g-md-3">
                      <div className="col-12 col-md-4">
                        <ReqLabel required htmlFor="cancellationReason">
                          Reason
                        </ReqLabel>
                        <Field
                          as="select"
                          id="cancellationReason"
                          name="cancellationReason"
                          className={`form-select${invalid('cancellationReason')}`}
                        >
                          <option value="">Select reason</option>
                          {reasons.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </Field>
                        <MasterFieldError name="cancellationReason" />
                      </div>
                      <div className="col-12 col-md-8">
                        <ReqLabel required htmlFor="additionalRemarks">
                          Remarks
                        </ReqLabel>
                        <Field
                          as="textarea"
                          id="additionalRemarks"
                          name="additionalRemarks"
                          rows={2}
                          maxLength={250}
                          placeholder="Describe why this receipt is being cancelled"
                          className={`form-control${invalid('additionalRemarks')}`}
                        />
                        <div className="d-flex justify-content-between">
                          <MasterFieldError name="additionalRemarks" />
                          <small className="text-muted ms-auto">{values.additionalRemarks.length}/250</small>
                        </div>
                      </div>
                    </div>
                  </MasterSection>
                </div>

                <aside className="rc-entry-side">
                  <div className="rc-side-card">
                    <div className="rc-side-head">
                      <span className="rc-side-avatar" aria-hidden="true">
                        <ReceiptText size={16} />
                      </span>
                      <div>
                        <div className="rc-side-name">
                          {receiptLabel(values) ? `Receipt ${receiptLabel(values)}` : 'No receipt entered'}
                        </div>
                        <div className="rc-side-sub">{branchName || 'Select a branch'}</div>
                      </div>
                    </div>

                    <div className="rc-side-stats">
                      <div className="rc-side-stat is-red">
                        <span>Amount</span>
                        <strong>₹{money(num(values.receiptAmount))}</strong>
                      </div>
                      <div className="rc-side-stat is-blue">
                        <span>Mode</span>
                        <strong>{values.mode || '—'}</strong>
                      </div>
                    </div>

                    <dl className="rc-side-meta">
                      <dt>Subscriber</dt>
                      <dd>{values.subscriberName.trim() || '—'}</dd>
                      <dt>Group / Tkt</dt>
                      <dd>
                        {values.groupCode.trim() || '—'} / {values.ticketNumber.trim() || '—'}
                      </dd>
                      <dt>Receipt date</dt>
                      <dd>{values.receiptDate ? values.receiptDate.split('-').reverse().join('/') : '—'}</dd>
                      <dt>Reason</dt>
                      <dd>{values.cancellationReason || '—'}</dd>
                      <dt>Status</dt>
                      <dd>
                        <span className="enr-status is-inactive">Cancelled</span>
                      </dd>
                    </dl>

                    <div className="ut-note is-warn">
                      <AlertTriangle size={15} />
                      <span>
                        Saving records this receipt as <strong>cancelled and approved</strong>. Please
                        double-check the receipt number and amount before saving.
                      </span>
                    </div>
                  </div>
                </aside>
              </div>

              <MasterFormActions
                submitting={isSubmitting}
                status={typeof status === 'string' ? status : null}
                saveLabel="Save"
                onCancel={() => navigate(LIST_PATH)}
                extra={
                  <button
                    type="button"
                    className="sc-btn sc-btn--soft-primary"
                    disabled={isSubmitting}
                    onClick={() => {
                      submitModeRef.current = 'save-new';
                      void submitForm().finally(() => {
                        submitModeRef.current = 'save';
                      });
                    }}
                  >
                    <Save size={15} />
                    Save &amp; New
                  </button>
                }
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
          submitModeRef.current = 'save';
          closePending();
        }}
        onConfirm={() => void runSave()}
      />
    </MasterFormShell>
  );
}
