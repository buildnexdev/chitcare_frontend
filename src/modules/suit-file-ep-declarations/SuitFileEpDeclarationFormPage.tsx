/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep declaration form page for the suit file ep declarations.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileSignature, FileText, Receipt } from 'lucide-react';
import { useRef, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildSuitFileEpDeclarationPayload,
  computeEpDeclarationAmounts,
  emptySuitFileEpDeclarationForm,
  EP_AWARD_FEE_KEYS,
  recordToSuitFileEpDeclarationForm,
  suitFileEpDeclarationApi,
  type SuitFileEpDeclarationFormValues,
} from '../../services/suitFileEpDeclarationService';
import { suitFileOptionLabel, useBranchSuitFiles } from '../suit-file-decrees/useBranchSuitFiles';
import { moneyField, money, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../suiteFileMasters/suitFileEntry';

const LIST_PATH = '/transactions/suite-file/ep-declaration-entry-list';

const AWARD_LABELS: Record<(typeof EP_AWARD_FEE_KEYS)[number], string> = {
  courtFee: 'Court Fee',
  advocateFee: 'Advocate Fee',
  typingCharges: 'Typing Charges',
  stampsMisc: 'Stamps / Misc',
};

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  suitFileNo: Yup.string().trim().required('Suit file is required').max(50, 'Max 50 characters'),
  epNo: Yup.string()
    .trim()
    .max(20, 'Max 20 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  epDate: Yup.string()
    .required('EP date is required')
    .test('not-future', 'EP date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-decree', 'EP date cannot be before the decree date', function (value) {
      const decreed = String(this.parent.decreeDate ?? '').slice(0, 10);
      return !value || !decreed || value >= decreed;
    })
    .test('after-sf', 'EP date cannot be before the suit filing date', function (value) {
      const filed = String(this.parent.sfDate ?? '').slice(0, 10);
      return !value || !filed || value >= filed;
    }),
  decreeAmt: moneyField('Decree amount')
    .required('Decree amount is required')
    .test('gt0', 'Decree amount must be greater than 0', (value) => num(value) > 0),
  decreeCost: moneyField('Decree cost'),
  interestAmt: moneyField('Interest amount'),
  lessPayment: moneyField('Less payment').test(
    'lte-total',
    'Less payment and less interest cannot exceed the total amount',
    function (value) {
      const p = this.parent;
      const total = num(p.decreeAmt) + num(p.decreeCost) + num(p.interestAmt);
      return num(value) + num(p.lessInterest) <= total;
    }
  ),
  lessInterest: moneyField('Less interest'),
  ...Object.fromEntries(EP_AWARD_FEE_KEYS.map((key) => [key, moneyField(AWARD_LABELS[key])])),
});

const createSchema = editSchema.shape({
  suitFileId: Yup.string().required('Suit file details could not be loaded — reselect the suit file'),
});

const clearedSuitFile = {
  suitFileId: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
  epFiledCount: '0',
  decreeDate: '',
  decreeAmt: '0',
  decreeCost: '0',
  interestAmt: '0',
  decreeAmountInfo: '',
  totalInterest: '0',
  noOfDays: '0',
};

/*
 * This function is used to define the SuitFileEpDeclarationFormPage type.
*/
export default function SuitFileEpDeclarationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const epId = id ? Number(id) : null;
  const isEdit = epId !== null && !Number.isNaN(epId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SuitFileEpDeclarationFormValues>(() => ({
    ...emptySuitFileEpDeclarationForm(),
    epDate: todayIso(),
  }));
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const { suitFiles, loading: loadingSuitFiles } = useBranchSuitFiles(branchId);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => {
        setBranches(result.data);
        if (isEdit || result.data.length !== 1) return;
        const only = String(result.data[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
        setBranchId((current) => current || only);
        void suitFileEpDeclarationApi
          .nextNumber(Number(only))
          .then((next) =>
            setInitialValues((current) => ({ ...current, epNo: current.epNo || next.epNo }))
          )
          .catch(() => undefined);
      })
      .catch(() => setBranches([]));
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || epId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileEpDeclarationApi.get(epId);
        if (cancelled) return;
        const form = recordToSuitFileEpDeclarationForm(record);
        setInitialValues(form);
        setBranchId(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load EP declaration.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, epId]);

  const loadPreview = async (
    branch: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileEpDeclarationFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branch || !suitFileNo.trim()) {
      patch(clearedSuitFile);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileEpDeclarationApi.preview(Number(branch), suitFileNo.trim());
      patch({
        suitFileId: String(preview.suitFileId),
        suitFileNo: preview.suitFileNo || suitFileNo.trim(),
        subscriberName: preview.subscriberName ?? '',
        chitReference: preview.chitReference ?? '',
        memberAddress: preview.memberAddress ?? '',
        sfDate: preview.sfDate ?? '',
        sfAmount: String(preview.sfAmount ?? ''),
        epFiledCount: String(preview.epFiledCount ?? 0),
        decreeDate: preview.decreeDate ?? '',
        decreeAmt: String(preview.decreeAmt ?? 0),
        decreeCost: String(preview.decreeCost ?? 0),
        interestAmt: String(preview.interestAmt ?? 0),
        decreeAmountInfo: preview.decreeAmountInfo ?? '',
        totalInterest: String(preview.totalInterest ?? 0),
        noOfDays: String(preview.noOfDays ?? 0),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
      patch(clearedSuitFile);
    } finally {
      setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: SuitFileEpDeclarationFormValues, helpers: FormikHelpers<SuitFileEpDeclarationFormValues>) => {
    const blank = emptySuitFileEpDeclarationForm();
    const next: SuitFileEpDeclarationFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      epDate: values.epDate || blank.epDate,
    };
    if (next.branchId) {
      setBranchId(next.branchId);
      try {
        const numbered = await suitFileEpDeclarationApi.nextNumber(Number(next.branchId));
        next.epNo = numbered.epNo;
      } catch {
        next.epNo = '';
      }
    }
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuitFileEpDeclarationFormValues,
    helpers: FormikHelpers<SuitFileEpDeclarationFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSuitFileEpDeclarationPayload(values);
      if (isEdit && epId) {
        await suitFileEpDeclarationApi.update(epId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'EP declaration updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suitFileEpDeclarationApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `EP declaration${values.epNo.trim() ? ` ${values.epNo.trim()}` : ''} saved for suit file ${values.suitFileNo.trim()}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save EP declaration.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit E.P Declaration' : 'SF EP Entry';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState
        loading={loadingRecord}
        error={loadError}
        label="Loading EP declaration…"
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
          const patch = (next: Partial<SuitFileEpDeclarationFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const amounts = computeEpDeclarationAmounts(values);
          const currentListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);
          const noDecree = Boolean(values.suitFileId) && !values.decreeDate && !loadingPreview;

          const moneyFieldEl = (name: string, label: string) => (
            <>
              <Field
                name={name}
                inputMode="decimal"
                maxLength={13}
                className="is-amount"
                aria-label={label}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  void setFieldValue(name, sanitizeMoney(event.target.value))
                }
              />
              <EntryError name={name} />
            </>
          );

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<FileSignature size={18} aria-hidden="true" />}
                title={title}
                entity="suitEpDeclaration"
                codeLabel="EP Code"
                recordId={epId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}
              {noDecree ? (
                <div className="cg-entry-alert">
                  No decree details were found for this suit file — enter the decree amounts manually.
                </div>
              ) : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <FileText size={15} aria-hidden="true" />
                      Suit File EP
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branch = event.target.value;
                            patch({ branchId: branch, suitFileNo: '', epNo: '', ...clearedSuitFile });
                            setBranchId(branch);
                            setPreviewError(null);
                            if (branch) {
                              void suitFileEpDeclarationApi
                                .nextNumber(Number(branch))
                                .then((next) => void setFieldValue('epNo', next.epNo))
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
                                  : 'No suit files in this branch'}
                          </option>
                          {values.suitFileNo && !currentListed ? (
                            <option value={values.suitFileNo}>{values.suitFileNo}</option>
                          ) : null}
                          {suitFiles.map((file) => (
                            <option key={file.suitFileId} value={file.suitFileCode}>
                              {suitFileOptionLabel(file)}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="suitFileNo" />
                        {values.suitFileNo ? <EntryError name="suitFileId" /> : null}
                      </EntryRow>
                      <EntryRow label="EP No">
                        <Field name="epNo" maxLength={20} placeholder="Auto-numbered if blank" />
                        <EntryError name="epNo" />
                      </EntryRow>
                      <EntryRow label="EP Date" required>
                        <DateField name="epDate" />
                        <EntryError name="epDate" />
                      </EntryRow>
                    </div>
                    <h3 className="cg-entry-section-head">EP Amount</h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Decree Amt" required>
                        {moneyFieldEl('decreeAmt', 'Decree Amount')}
                      </EntryRow>
                      <EntryRow label="Decree Cost">{moneyFieldEl('decreeCost', 'Decree Cost')}</EntryRow>
                      <EntryRow label="Intrest Amt">{moneyFieldEl('interestAmt', 'Interest Amount')}</EntryRow>
                      <EntryRow label="Total">
                        <input readOnly value={money(amounts.totalAmt)} aria-label="Total Amount" />
                      </EntryRow>
                      <EntryRow label="Less Payment">{moneyFieldEl('lessPayment', 'Less Payment')}</EntryRow>
                      <EntryRow label="Less Intrest">{moneyFieldEl('lessInterest', 'Less Interest')}</EntryRow>
                      <EntryRow label="Balance">
                        <input readOnly value={money(amounts.balance)} aria-label="Balance" />
                      </EntryRow>
                    </div>
                    <h3 className="cg-entry-section-head">
                      <Receipt size={15} aria-hidden="true" />
                      Award of EP Cost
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
                        {EP_AWARD_FEE_KEYS.map((key, index) => (
                          <tr key={key}>
                            <td className="is-center">{index + 1}</td>
                            <td>{AWARD_LABELS[key]}</td>
                            <td className="is-num">
                              <Field
                                name={key}
                                inputMode="decimal"
                                maxLength={13}
                                aria-label={AWARD_LABELS[key]}
                                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                  void setFieldValue(key, sanitizeMoney(event.target.value))
                                }
                              />
                              <EntryError name={key} />
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td>
                            <strong>EP Cost</strong>
                          </td>
                          <td className="is-num">
                            <strong>{money(amounts.epCost)}</strong>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <strong>Total EP Claim</strong>
                          </td>
                          <td className="is-num">
                            <strong>{money(amounts.totalEpClaim)}</strong>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </section>
                </div>

                <SuitFileEntrySide
                  sections={[
                    {
                      title: 'Member Information',
                      lines: [
                        ['Name', loadingPreview ? 'Loading…' : values.subscriberName],
                        ['Address', values.memberAddress],
                      ],
                    },
                    {
                      title: 'Suit File Information',
                      lines: [
                        ['Chit Refference', values.chitReference],
                        ['Suit File No.', values.suitFileNo],
                        ['Suit File Date', formatDate(values.sfDate)],
                        ['Suit File Amount', values.sfAmount ? money(num(values.sfAmount)) : '—'],
                        ['No. of EP Filed', String(num(values.epFiledCount))],
                      ],
                    },
                    {
                      title: 'Decree Information',
                      lines: [
                        ['Decree Date', formatDate(values.decreeDate)],
                        ['Decree Amount', values.decreeAmountInfo || money(num(values.decreeAmt))],
                        ['Total Intrest', money(num(values.totalInterest))],
                        ['No of Days', String(num(values.noOfDays))],
                      ],
                    },
                  ]}
                />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip(title, [
                    ['Suit File', values.suitFileNo],
                    ['Member', values.subscriberName],
                    ['EP No', values.epNo],
                    ['EP Date', formatDate(values.epDate)],
                    ['Decree Amount', money(num(values.decreeAmt))],
                    ['Balance', money(amounts.balance)],
                    ['EP Cost', money(amounts.epCost)],
                    ['Claim Amount', money(amounts.totalEpClaim)],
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
