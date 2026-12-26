/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file expense form page for the suit file expenses.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileText, IndianRupee, Receipt } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent, type FocusEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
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
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntryState,
  SuitFileEntryTitle,
  SuitFileInfoPanel,
} from '../suiteFileMasters/suitFileEntry';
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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: SuitFileExpenseFormValues, helpers: FormikHelpers<SuitFileExpenseFormValues>) => {
    const blank = emptySuitFileExpenseForm();
    const next: SuitFileExpenseFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      expenseDate: values.expenseDate || blank.expenseDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      void loadSuitFiles(next.branchId);
      const numbered = await suitFileExpenseApi.nextNumber(Number(next.branchId), next.paymentSeries || 'SFE').catch(() => null);
      if (numbered) {
        next.paymentSeries = numbered.paymentSeries;
        next.paymentNo = String(numbered.paymentNo);
      }
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuitFileExpenseFormValues,
    helpers: FormikHelpers<SuitFileExpenseFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSuitFileExpensePayload(values);
      if (isEdit && expenseId) {
        await suitFileExpenseApi.update(expenseId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Suit file expense updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suitFileExpenseApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Suit file expense of ₹${money(sumSuitFileExpenseFees(values))} saved for ${values.suitFileNo}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save suit file expense.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Suit File Expense' : 'Suit File Expenses Entry';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState
        loading={loadingRecord}
        error={loadError}
        label="Loading suit file expense…"
      />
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
          const patch = (next: Partial<SuitFileExpenseFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const feeTotal = sumSuitFileExpenseFees(values);
          const enteredFees = FEE_FIELD_KEYS.filter((key) => num(values[key]) > 0);
          const suitFileListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<Receipt size={18} aria-hidden="true" />}
                title={title}
                entity="suitExpense"
                codeLabel="Expense Code"
                recordId={expenseId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <FileText size={15} aria-hidden="true" />
                      Suit File Expenses
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Suit File No" required>
                        {suitFilesFailed ? (
                          <Field
                            name="suitFileNo"
                            maxLength={40}
                            placeholder="Suit file code or suit number"
                            disabled={!values.branchId}
                            onBlur={(event: FocusEvent<HTMLInputElement>) => {
                              void setFieldValue('suitFileNo', event.target.value.trim());
                              void loadPreview(values.branchId, event.target.value, patch);
                            }}
                          />
                        ) : (
                          <Field
                            as="select"
                            name="suitFileNo"
                            disabled={!values.branchId || loadingSuitFiles}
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
                        <EntryError name="suitFileNo" />
                        {values.suitFileNo ? <EntryError name="suitFileId" /> : null}
                      </EntryRow>
                      <EntryRow label="Series & No">
                        <span className="rc-series-pair">
                          <Field name="paymentSeries" readOnly />
                          <Field name="paymentNo" readOnly placeholder="Auto" />
                        </span>
                        <EntryError name="paymentNo" />
                      </EntryRow>
                      <EntryRow label="Tran. Date" required>
                        <DateField name="expenseDate" />
                        <EntryError name="expenseDate" />
                      </EntryRow>
                    </div>
                    <h3 className="cg-entry-section-head">
                      <IndianRupee size={15} aria-hidden="true" />
                      Expenses
                    </h3>
                    <table className="rc-charge-table">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                          <th>Charge</th>
                          <th className="is-num">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {FEE_FIELD_KEYS.map((key, index) => (
                          <tr key={key}>
                            <td className="is-center">{index + 1}</td>
                            <td>{FEE_LABELS[key]}</td>
                            <td className="is-num">
                              <Field name={key}>
                                {({
                                  field,
                                }: {
                                  field: {
                                    name: string;
                                    value: string;
                                    onBlur: (event: FocusEvent<HTMLInputElement>) => void;
                                  };
                                }) => (
                                  <input
                                    {...field}
                                    inputMode="decimal"
                                    aria-label={FEE_LABELS[key]}
                                    onFocus={(event) => event.target.select()}
                                    onChange={(event) =>
                                      void setFieldValue(key, sanitizeMoney(event.target.value))
                                    }
                                  />
                                )}
                              </Field>
                              <EntryError name={key} />
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td>
                            <strong>Total</strong>
                          </td>
                          <td className="is-num">
                            <strong>{money(feeTotal)}</strong>
                            <EntryError name="totalAmount" />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </section>
                </div>

                <SuitFileInfoPanel
                  lines={[
                    ['Name', loadingPreview ? 'Loading…' : values.subscriberName],
                    ['Chit Reference', values.chitReference],
                    ['Address', values.memberAddress],
                    ['SF Date', formatDate(values.sfDate)],
                    ['SF Amount', values.sfAmount ? money(num(values.sfAmount)) : '—'],
                    ['Expense heads', String(enteredFees.length)],
                    ['Total Expense', money(feeTotal)],
                  ]}
                />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip(title, [
                    ['Suit File', values.suitFileNo],
                    ['Member', values.subscriberName],
                    ['Doc No', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Tran. Date', formatDate(values.expenseDate)],
                    ...enteredFees.map(
                      (key) => [FEE_LABELS[key], money(num(values[key]))] as [string, string]
                    ),
                    ['Total', money(feeTotal)],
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
