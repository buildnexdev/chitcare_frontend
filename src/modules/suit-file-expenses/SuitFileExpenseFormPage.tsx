/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file expense form page for the suit file expenses.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarDays, FileText, IndianRupee, Receipt, ReceiptText, UserRound } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState, type ChangeEvent, type FocusEvent } from 'react';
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
import {
  buildSuitFileExpensePayload,
  emptySuitFileExpenseForm,
  FEE_FIELD_KEYS,
  recordToSuitFileExpenseForm,
  sumSuitFileExpenseFees,
  suitFileExpenseApi,
  type SuitFileExpenseFormValues,
} from '../../services/suitFileExpenseService';
import { suitFileApi, type SuitFileRecord } from '../../services/suitFileService';
import '../../styles/member-receipt.css';
import {
  MAX_AMOUNT,
  money,
  moneyField,
  num,
  sanitizeMoney,
  todayIso,
} from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/suite-file/suite-file-expenses-entry-list';

/*
 * This function is used to define the FeeKey type.
*/
type FeeKey = (typeof FEE_FIELD_KEYS)[number];

const FEE_LABELS: Record<FeeKey, string> = {
  vakalatFee: 'Vakalat Fee',
  courtFee: 'Court Fee',
  petitionFee: 'Petition Fee',
  processFee: 'Process Fee',
  typingCharges: 'Typing Charges',
  advocateFee: 'Advocate Fee',
  miscExpenses: 'Misc Expenses',
  advertisementFee: 'Advertisement Fee',
  beta: 'Beta',
};

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const feeRules = Object.fromEntries(
  FEE_FIELD_KEYS.map((key) => [key, moneyField(FEE_LABELS[key])])
) as Record<FeeKey, ReturnType<typeof moneyField>>;

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  suitFileNo: Yup.string()
    .trim()
    .required('Suit file is required')
    .max(40, 'Max 40 characters'),
  paymentNo: Yup.string()
    .trim()
    .matches(/^\d*$/, 'Document number must be digits only')
    .max(9, 'Max 9 digits'),
  expenseDate: Yup.string()
    .required('Transaction date is required')
    .test('not-future', 'Transaction date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-sf', 'Transaction date cannot be before the suit file date', function (value) {
      const sfDate = String(this.parent.sfDate ?? '').slice(0, 10);
      return !value || !sfDate || value >= sfDate;
    }),
  ...feeRules,
  totalAmount: Yup.string()
    .test('gt0', 'Enter at least one expense — the total must be greater than 0', function () {
      return sumSuitFileExpenseFees(this.parent) > 0;
    })
    .test('max', 'Total amount is too large', function () {
      return sumSuitFileExpenseFees(this.parent) <= MAX_AMOUNT;
    }),
});

const createSchema = editSchema.shape({
  suitFileId: Yup.string().required('Suit file details could not be loaded — pick a valid suit file'),
});

const clearedSuitFile = {
  suitFileId: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
};

/*
 * This function is used to define the SuitFileExpenseFormPage type.
*/
export default function SuitFileExpenseFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const expenseId = id ? Number(id) : null;
  const isEdit = expenseId !== null && !Number.isNaN(expenseId);

  const [initialValues, setInitialValues] = useState<SuitFileExpenseFormValues>(
    emptySuitFileExpenseForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [suitFiles, setSuitFiles] = useState<SuitFileRecord[]>([]);
  const [loadingSuitFiles, setLoadingSuitFiles] = useState(false);
  const [suitFilesFailed, setSuitFilesFailed] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const loadSuitFiles = useCallback(async (branchId: string) => {
    setSuitFilesFailed(false);
    if (!branchId) {
      setSuitFiles([]);
      return;
    }
    setLoadingSuitFiles(true);
    try {
      const result = await suitFileApi.list({ page: 1, pageSize: 200, branchId: Number(branchId) });
      setSuitFiles(result.data ?? []);
    } catch {
      setSuitFiles([]);
      setSuitFilesFailed(true);
    } finally {
      setLoadingSuitFiles(false);
    }
  }, []);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then(async (result) => {
        const rows = result.data ?? [];
        setBranches(rows);
        if (isEdit || rows.length !== 1) return;
        const only = String(rows[0].branchID);
        void loadSuitFiles(only);
        const next = await suitFileExpenseApi.nextNumber(Number(only), 'SFE').catch(() => null);
        setInitialValues((current) => ({
          ...current,
          branchId: current.branchId || only,
          ...(next ? { paymentSeries: next.paymentSeries, paymentNo: String(next.paymentNo) } : {}),
        }));
      })
      .catch(() => setBranches([]));
  }, [isEdit, loadSuitFiles]);

  useEffect(() => {
    if (!isEdit || expenseId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileExpenseApi.get(expenseId);
        if (cancelled) return;
        const form = recordToSuitFileExpenseForm(record);
        setInitialValues(form);
        if (form.branchId) void loadSuitFiles(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load expense entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, expenseId, loadSuitFiles]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileExpenseFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) {
      patch(clearedSuitFile);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileExpenseApi.preview(Number(branchId), suitFileNo.trim());
      patch({
        suitFileId: String(preview.suitFileId),
        suitFileNo: preview.suitFileNo || suitFileNo.trim(),
        subscriberName: preview.subscriberName ?? '',
        chitReference: preview.chitReference ?? '',
        memberAddress: preview.memberAddress ?? '',
        sfDate: preview.sfDate ?? '',
        sfAmount: String(preview.sfAmount ?? ''),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
      patch(clearedSuitFile);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SuitFileExpenseFormValues,
    helpers: FormikHelpers<SuitFileExpenseFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuitFileExpensePayload(values);
      if (isEdit && expenseId) {
        await suitFileExpenseApi.update(expenseId, payload);
        navigate(LIST_PATH, { state: { flash: 'Suit file expense updated successfully.' } });
        return;
      }
      await suitFileExpenseApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `Suit file expense of ₹${money(sumSuitFileExpenseFees(values))} saved for ${values.suitFileNo}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save suit file expense.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Receipt size={18} />}
      title={isEdit ? 'Edit Suit File Expense' : 'New Suit File Expense'}
      subtitle="Transactions → Suite File → Suite File Expenses Entry"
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
          {({ values, errors, touched, setFieldValue, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof SuitFileExpenseFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuitFileExpenseFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const feeTotal = sumSuitFileExpenseFees(values);
            const enteredFees = FEE_FIELD_KEYS.filter((key) => num(values[key]) > 0);
            const suitFileListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<FileText size={15} />} title="Suit File">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-5">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const branchId = event.target.value;
                              patch({ branchId, suitFileNo: '', ...clearedSuitFile });
                              setPreviewError(null);
                              void loadSuitFiles(branchId);
                              if (branchId) {
                                void suitFileExpenseApi
                                  .nextNumber(Number(branchId), values.paymentSeries)
                                  .then((next) =>
                                    patch({
                                      paymentSeries: next.paymentSeries,
                                      paymentNo: String(next.paymentNo),
                                    })
                                  )
                                  .catch(() => undefined);
                              }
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
                        <div className="col-12 col-md-7">
                          <ReqLabel required htmlFor="suitFileNo">Suit File No</ReqLabel>
                          {suitFilesFailed ? (
                            <Field
                              id="suitFileNo"
                              name="suitFileNo"
                              maxLength={40}
                              placeholder="Suit file code or suit number"
                              disabled={!values.branchId}
                              className={`form-control${invalid('suitFileNo') || invalid('suitFileId')}`}
                              onBlur={(event: FocusEvent<HTMLInputElement>) => {
                                void setFieldValue('suitFileNo', event.target.value.trim());
                                void loadPreview(values.branchId, event.target.value, patch);
                              }}
                            />
                          ) : (
                            <Field
                              as="select"
                              id="suitFileNo"
                              name="suitFileNo"
                              disabled={!values.branchId || loadingSuitFiles}
                              className={`form-select${invalid('suitFileNo') || invalid('suitFileId')}`}
                              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                                const suitFileNo = event.target.value;
                                patch({ suitFileNo, ...clearedSuitFile });
                                void loadPreview(values.branchId, suitFileNo, patch);
                              }}
                            >
                              <option value="">
                                {!values.branchId
                                  ? 'Select branch first'
                                  : loadingSuitFiles
                                    ? 'Loading suit files…'
                                    : suitFiles.length
                                      ? 'Select suit file'
                                      : 'No active suit files in this branch'}
                              </option>
                              {values.suitFileNo && !suitFileListed ? (
                                <option value={values.suitFileNo}>
                                  {values.suitFileNo}
                                  {values.subscriberName ? ` — ${values.subscriberName}` : ''}
                                </option>
                              ) : null}
                              {suitFiles.map((file) => (
                                <option key={file.suitFileId} value={file.suitFileCode}>
                                  {file.suitFileCode} — {file.subscriberName}
                                  {file.chitReference ? ` (${file.chitReference})` : ''}
                                </option>
                              ))}
                            </Field>
                          )}
                          <MasterFieldError name="suitFileNo" />
                          {values.suitFileNo ? <MasterFieldError name="suitFileId" /> : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarDays size={15} />} title="Document">
                      <div className="row g-2 g-md-3">
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="paymentSeries">Series</ReqLabel>
                          <Field id="paymentSeries" name="paymentSeries" className="form-control" readOnly />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel htmlFor="paymentNo">Doc No</ReqLabel>
                          <Field
                            id="paymentNo"
                            name="paymentNo"
                            placeholder="Auto"
                            className={`form-control${invalid('paymentNo')}`}
                            readOnly
                          />
                          <MasterFieldError name="paymentNo" />
                        </div>
                        <div className="col-12 col-md-5">
                          <ReqLabel required htmlFor="expenseDate">Transaction Date</ReqLabel>
                          <Field
                            id="expenseDate"
                            name="expenseDate"
                            type="date"
                            max={todayIso()}
                            min={values.sfDate || undefined}
                            className={`form-control${invalid('expenseDate')}`}
                          />
                          <MasterFieldError name="expenseDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<IndianRupee size={15} />}
                      title="Expenses"
                      hint="Enter the amounts spent on this suit file. At least one expense is required."
                    >
                      <div className="row g-2 g-md-3">
                        {FEE_FIELD_KEYS.map((key) => (
                          <div key={key} className="col-6 col-md-4">
                            <ReqLabel htmlFor={key}>{FEE_LABELS[key]}</ReqLabel>
                            <Field
                              id={key}
                              name={key}
                              inputMode="decimal"
                              maxLength={13}
                              className={`form-control text-end${invalid(key)}`}
                              onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue(key, sanitizeMoney(event.target.value))
                              }
                            />
                            <MasterFieldError name={key} />
                          </div>
                        ))}
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="feeTotal">Total</ReqLabel>
                          <input
                            id="feeTotal"
                            className={`form-control text-end fw-bold${invalid('totalAmount')}`}
                            value={money(feeTotal)}
                            readOnly
                          />
                          <MasterFieldError name="totalAmount" />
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
                              ? 'Loading suit file…'
                              : values.subscriberName || 'No suit file selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.suitFileNo && values.subscriberName
                              ? `Suit file ${values.suitFileNo}${values.chitReference ? ` · ${values.chitReference}` : ''}`
                              : 'Pick a branch and suit file to see the details'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>SF Amount</span>
                          <strong>₹{money(num(values.sfAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Expense heads</span>
                          <strong>{enteredFees.length}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-red rc-side-stat--wide">
                        <span>Total Expense</span>
                        <strong>₹{money(feeTotal)}</strong>
                      </div>

                      {enteredFees.length ? (
                        <>
                          <div className="rc-side-title">
                            <ReceiptText size={14} /> Breakup
                          </div>
                          <dl className="rc-side-meta">
                            {enteredFees.map((key) => (
                              <Fragment key={key}>
                                <dt>{FEE_LABELS[key]}</dt>
                                <dd>₹{money(num(values[key]))}</dd>
                              </Fragment>
                            ))}
                          </dl>
                        </>
                      ) : null}

                      <dl className="rc-side-meta">
                        <dt>Doc No</dt>
                        <dd>
                          {values.paymentSeries} {values.paymentNo || '(auto)'}
                        </dd>
                        <dt>Tran date</dt>
                        <dd>{formatDate(values.expenseDate)}</dd>
                        <dt>SF date</dt>
                        <dd>{formatDate(values.sfDate)}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Expense' : 'Save Expense'}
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
