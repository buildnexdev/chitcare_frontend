/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file decree form page for the suit file decrees.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileText, Gavel, Receipt } from 'lucide-react';
import { useRef, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  AWARD_FEE_FIELD_KEYS,
  buildSuitFileDecreePayload,
  computeDecreeSummary,
  emptySuitFileDecreeForm,
  recordToSuitFileDecreeForm,
  suitFileDecreeApi,
  type SuitFileDecreeFormValues,
} from '../../services/suitFileDecreeService';
import { moneyField, money, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../suiteFileMasters/suitFileEntry';
import { suitFileOptionLabel, useBranchSuitFiles } from './useBranchSuitFiles';

const LIST_PATH = '/transactions/suite-file/decree-details-entry-list';

const AWARD_FEE_LABELS: Record<(typeof AWARD_FEE_FIELD_KEYS)[number], string> = {
  courtFee: 'Court Fee',
  advocateFee: 'Advocate Fee',
  processFee: 'Process Fee',
  typingCharges: 'Typing Charges',
  stampsMisc: 'Stamps & Misc',
  advertisement: 'Advertisement',
};

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the positiveMoney type.
*/
const positiveMoney = (label: string) =>
  moneyField(label)
    .required(`${label} is required`)
    .test('gt0', `${label} must be greater than 0`, (value) => num(value) > 0);

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  suitFileNo: Yup.string().trim().required('Suit file is required').max(50, 'Max 50 characters'),
  principalAmount: positiveMoney('Principal amount'),
  decreeAmount: positiveMoney('Decree amount'),
  interestBefore: moneyField('Interest before decree'),
  interestAfter: moneyField('Interest after decree'),
  decreeDate: Yup.string()
    .required('Decree date is required')
    .test('not-future', 'Decree date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-sf', 'Decree date cannot be before the suit filing date', function (value) {
      const filed = String(this.parent.sfDate ?? '').slice(0, 10);
      return !value || !filed || value >= filed;
    }),
  ...Object.fromEntries(
    AWARD_FEE_FIELD_KEYS.map((key) => [key, moneyField(AWARD_FEE_LABELS[key])])
  ),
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
};

/*
 * This function is used to define the SuitFileDecreeFormPage type.
*/
export default function SuitFileDecreeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const decreeId = id ? Number(id) : null;
  const isEdit = decreeId !== null && !Number.isNaN(decreeId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SuitFileDecreeFormValues>(() => ({
    ...emptySuitFileDecreeForm(),
    decreeDate: todayIso(),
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
        if (!isEdit && result.data.length === 1) {
          const only = String(result.data[0].branchID);
          setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
          setBranchId((current) => current || only);
        }
      })
      .catch(() => setBranches([]));
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || decreeId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileDecreeApi.get(decreeId);
        if (cancelled) return;
        const form = recordToSuitFileDecreeForm(record);
        setInitialValues(form);
        setBranchId(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load decree entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, decreeId]);

  const loadPreview = async (
    branch: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileDecreeFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branch || !suitFileNo.trim()) {
      patch(clearedSuitFile);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileDecreeApi.preview(Number(branch), suitFileNo.trim());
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


  const resetForNew = async (values: SuitFileDecreeFormValues, helpers: FormikHelpers<SuitFileDecreeFormValues>) => {
    const blank = { ...emptySuitFileDecreeForm(), decreeDate: todayIso() };
    const next: SuitFileDecreeFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      decreeDate: values.decreeDate || blank.decreeDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setBranchId(values.branchId);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuitFileDecreeFormValues,
    helpers: FormikHelpers<SuitFileDecreeFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSuitFileDecreePayload(values);
      if (isEdit && decreeId) {
        await suitFileDecreeApi.update(decreeId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Decree details updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suitFileDecreeApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Decree saved for suit file ${values.suitFileNo.trim()}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save decree details.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Decree Details' : 'SF Decree Entry';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState loading={loadingRecord} error={loadError} label="Loading decree entry…" />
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
          const patch = (next: Partial<SuitFileDecreeFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const summary = computeDecreeSummary(values);
          const currentListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<Gavel size={18} aria-hidden="true" />}
                title={title}
                entity="suitDecree"
                codeLabel="Decree Code"
                recordId={decreeId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <FileText size={15} aria-hidden="true" />
                      Suit File Decree
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            patch({ branchId: event.target.value, suitFileNo: '', ...clearedSuitFile });
                            setBranchId(event.target.value);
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
                      <EntryRow label="Principal Amt" required>
                        <Field
                          name="principalAmount"
                          inputMode="decimal"
                          maxLength={13}
                          className="is-amount"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            void setFieldValue('principalAmount', sanitizeMoney(event.target.value))
                          }
                        />
                        <EntryError name="principalAmount" />
                      </EntryRow>
                      <EntryRow label="Decree Amt" required>
                        <Field
                          name="decreeAmount"
                          inputMode="decimal"
                          maxLength={13}
                          className="is-amount"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            void setFieldValue('decreeAmount', sanitizeMoney(event.target.value))
                          }
                        />
                        <EntryError name="decreeAmount" />
                      </EntryRow>
                      <EntryRow label="Int. Bfr Decree">
                        <Field
                          name="interestBefore"
                          inputMode="decimal"
                          maxLength={13}
                          className="is-amount"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            void setFieldValue('interestBefore', sanitizeMoney(event.target.value))
                          }
                        />
                        <EntryError name="interestBefore" />
                      </EntryRow>
                      <EntryRow label="Int. Aft Decree">
                        <Field
                          name="interestAfter"
                          inputMode="decimal"
                          maxLength={13}
                          className="is-amount"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            void setFieldValue('interestAfter', sanitizeMoney(event.target.value))
                          }
                        />
                        <EntryError name="interestAfter" />
                      </EntryRow>
                      <EntryRow label="Decree Date" required>
                        <DateField name="decreeDate" />
                        <EntryError name="decreeDate" />
                      </EntryRow>
                    </div>
                    <h3 className="cg-entry-section-head">
                      <Receipt size={15} aria-hidden="true" />
                      Award of Decree Cost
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
                        {AWARD_FEE_FIELD_KEYS.map((key, index) => (
                          <tr key={key}>
                            <td className="is-center">{index + 1}</td>
                            <td>{AWARD_FEE_LABELS[key]}</td>
                            <td className="is-num">
                              <Field
                                name={key}
                                inputMode="decimal"
                                maxLength={13}
                                aria-label={AWARD_FEE_LABELS[key]}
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
                            <strong>Decree Cost</strong>
                          </td>
                          <td className="is-num">
                            <strong>{money(summary.decreeCost)}</strong>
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
                        ['Chit Reference', values.chitReference],
                        ['Suit File No.', values.suitFileNo],
                        ['Suit File Date', formatDate(values.sfDate)],
                        ['Suit File Amount', values.sfAmount ? money(num(values.sfAmount)) : '—'],
                      ],
                    },
                    {
                      title: 'Decree Information',
                      lines: [
                        ['No of Days', String(summary.noOfDays)],
                        ['Decree Amount', money(summary.decreeAmount)],
                        ['Interest Amount', money(summary.interestAmount)],
                        ['Cost of Decree', money(summary.decreeCost)],
                        ['Claim Amount', money(summary.claimAmount)],
                      ],
                    },
                  ]}
                />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip(title, [
                    ['Suit File', values.suitFileNo],
                    ['Member', values.subscriberName],
                    ['Decree Date', formatDate(values.decreeDate)],
                    ['Principal', money(num(values.principalAmount))],
                    ['Decree Amount', money(summary.decreeAmount)],
                    ['Interest', money(summary.interestAmount)],
                    ['Decree Cost', money(summary.decreeCost)],
                    ['Claim Amount', money(summary.claimAmount)],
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
