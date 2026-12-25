/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file settlement form page for the suit file settlements.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Handshake } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { suitFileApi, type SuitFileRecord } from '../../services/suitFileService';
import {
  buildSuitFileSettlementPayload,
  emptySuitFileSettlementForm,
  recordToSuitFileSettlementForm,
  SETTLE_TYPE_OPTIONS,
  suitFileSettlementApi,
  type SuitFileSettlementFormValues,
} from '../../services/suitFileSettlementService';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../suiteFileMasters/suitFileEntry';

const LIST_PATH = '/transactions/suite-file/suite-file-settlement-entry-list';
const REMARKS_MAX = 500;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const clearedSuitFile: Partial<SuitFileSettlementFormValues> = {
  suitFileId: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
  decreeDate: '',
  decreeAmount: '0',
  intAsOnDecree: '0',
  interestAsOnEp: '0',
  totalInterest: '0',
  noOfDays: '0',
};

/*
 * This function is used to define the newForm type.
*/
const newForm = (): SuitFileSettlementFormValues => ({
  ...emptySuitFileSettlementForm(),
  settleDate: todayIso(),
  settleAmount: '',
});

/*
 * This function is used to define the SuitFileSettlementFormPage type.
*/
export default function SuitFileSettlementFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const settlementId = id ? Number(id) : null;
  const isEdit = settlementId !== null && !Number.isNaN(settlementId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<SuitFileSettlementFormValues>(newForm);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [suitFiles, setSuitFiles] = useState<SuitFileRecord[]>([]);
  const [loadingSuitFiles, setLoadingSuitFiles] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  /** Suit file number whose details were last loaded successfully. */
  const verifiedNo = useRef('');
  const previewSeq = useRef(0);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        suitFileNo: Yup.string()
          .trim()
          .required('Suit file is required')
          .max(40, 'Max 40 characters')
          .test(
            'verified',
            'Suit file details could not be loaded — pick a valid suit file',
            (value) => !value || verifiedNo.current === value.trim()
          ),
        settleDate: Yup.string()
          .required('Settlement date is required')
          .test('not-future', 'Settlement date cannot be in the future', (value) =>
            !value ? true : value <= todayIso()
          )
          .test('after-sf', 'Settlement date cannot be before the suit file date', function (value) {
            const filed = String(this.parent.sfDate ?? '').slice(0, 10);
            return !value || !filed || value >= filed;
          }),
        settleType: Yup.string()
          .oneOf([...SETTLE_TYPE_OPTIONS], 'Select a valid settle type')
          .required('Settle type is required'),
        settleAmount: moneyField('Settle amount')
          .required('Settle amount is required')
          .test('gt0', 'Settle amount must be greater than 0', (value) => num(value) > 0)
          .test('within-due', 'Settle amount cannot exceed decree amount + total interest', function (value) {
            const due = num(this.parent.decreeAmount) + num(this.parent.totalInterest);
            return due <= 0 || num(value) <= due + 0.005;
          }),
        authorizedBy: Yup.string()
          .trim()
          .max(120, 'Max 120 characters')
          .matches(/^[A-Za-z .'-]*$/, "Only letters, spaces and . ' -"),
        remarks: Yup.string().trim().max(REMARKS_MAX, `Max ${REMARKS_MAX} characters`),
      }),
    []
  );

  const loadSuitFiles = useCallback(async (branchId: string) => {
    if (!branchId) {
      setSuitFiles([]);
      return;
    }
    setLoadingSuitFiles(true);
    try {
      const result = await suitFileApi.list({ branchId: Number(branchId), page: 1, pageSize: 200 });
      setSuitFiles(result.data ?? []);
    } catch {
      setSuitFiles([]);
    } finally {
      setLoadingSuitFiles(false);
    }
  }, []);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => {
        setBranches(result.data);
        if (!isEdit && result.data.length === 1) {
          const only = String(result.data[0].branchID);
          setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
          void loadSuitFiles(only);
        }
      })
      .catch(() => setBranches([]));
  }, [isEdit, loadSuitFiles]);

  useEffect(() => {
    if (!isEdit || settlementId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void suitFileSettlementApi
      .get(settlementId)
      .then((record) => {
        if (cancelled) return;
        const form = recordToSuitFileSettlementForm(record);
        verifiedNo.current = form.suitFileNo.trim();
        setInitialValues(form);
        if (form.branchId) void loadSuitFiles(form.branchId);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load settlement.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, settlementId, loadSuitFiles]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileSettlementFormValues>) => void
  ) => {
    const seq = ++previewSeq.current;
    verifiedNo.current = '';
    setPreviewError(null);
    patch({ suitFileNo, ...clearedSuitFile });
    if (!branchId || !suitFileNo.trim()) {
      setLoadingPreview(false);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileSettlementApi.preview(Number(branchId), suitFileNo.trim());
      if (seq !== previewSeq.current) return;
      const resolvedNo = preview.suitFileNo || suitFileNo.trim();
      verifiedNo.current = resolvedNo.trim();
      patch({
        suitFileNo: resolvedNo,
        suitFileId: String(preview.suitFileId),
        subscriberName: preview.subscriberName ?? '',
        chitReference: preview.chitReference ?? '',
        memberAddress: preview.memberAddress ?? '',
        sfDate: preview.sfDate ? String(preview.sfDate).slice(0, 10) : '',
        sfAmount: String(preview.sfAmount ?? ''),
        decreeDate: preview.decreeDate ? String(preview.decreeDate).slice(0, 10) : '',
        decreeAmount: String(preview.decreeAmount ?? 0),
        intAsOnDecree: String(preview.intAsOnDecree ?? 0),
        interestAsOnEp: String(preview.interestAsOnEp ?? 0),
        totalInterest: String(preview.totalInterest ?? 0),
        noOfDays: String(preview.noOfDays ?? 0),
      });
    } catch (err: unknown) {
      if (seq !== previewSeq.current) return;
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
    } finally {
      if (seq === previewSeq.current) setLoadingPreview(false);
    }
  };


  const resetForNew = async (values: SuitFileSettlementFormValues, helpers: FormikHelpers<SuitFileSettlementFormValues>) => {
    const blank = newForm();
    const next: SuitFileSettlementFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      settleDate: values.settleDate || blank.settleDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuitFileSettlementFormValues,
    helpers: FormikHelpers<SuitFileSettlementFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSuitFileSettlementPayload(values);
      if (isEdit && settlementId) {
        await suitFileSettlementApi.update(settlementId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Suit file settlement updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suitFileSettlementApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Settlement saved for suit file ${values.suitFileNo.trim()}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save settlement.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Suit File Settlement' : 'SF Settlement Entry';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState loading={loadingRecord} error={loadError} label="Loading settlement…" />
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
        {({ values, setFieldValue, setValues, isSubmitting, submitForm, status }) => {
          const patch = (next: Partial<SuitFileSettlementFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<Handshake size={18} aria-hidden="true" />}
                title={title}
                entity="suitSettlement"
                codeLabel="Settlement Code"
                recordId={settlementId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">Suit File Settlement</h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branchId = event.target.value;
                            previewSeq.current += 1;
                            verifiedNo.current = '';
                            setLoadingPreview(false);
                            setPreviewError(null);
                            patch({ branchId, suitFileNo: '', ...clearedSuitFile });
                            void loadSuitFiles(branchId);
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
                      <EntryRow label="Suit File No." required>
                        <Field
                          as="select"
                          name="suitFileNo"
                          disabled={!values.branchId || loadingSuitFiles}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void loadPreview(values.branchId, event.target.value, patch);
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
                          {values.suitFileNo &&
                          !suitFiles.some(
                            (file) =>
                              file.suitFileCode === values.suitFileNo ||
                              file.suitNumber === values.suitFileNo
                          ) ? (
                            <option value={values.suitFileNo}>{values.suitFileNo}</option>
                          ) : null}
                          {suitFiles.map((file) => (
                            <option key={file.suitFileId} value={file.suitFileCode}>
                              {file.suitFileCode}
                              {file.suitNumber ? ` (${file.suitNumber})` : ''} — {file.subscriberName}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="suitFileNo" />
                      </EntryRow>
                      <EntryRow label="Settle Date" required>
                        <DateField name="settleDate" />
                        <EntryError name="settleDate" />
                      </EntryRow>
                      <EntryRow label="Settle Type" required>
                        <Field as="select" name="settleType">
                          {SETTLE_TYPE_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="settleType" />
                      </EntryRow>
                      <EntryRow label="Settle Amount" required>
                        <Field
                          name="settleAmount"
                          inputMode="decimal"
                          placeholder="0.00"
                          className="is-amount"
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            void setFieldValue('settleAmount', sanitizeMoney(event.target.value))
                          }
                        />
                        <EntryError name="settleAmount" />
                      </EntryRow>
                      <EntryRow label="Authorized By">
                        <Field name="authorizedBy" maxLength={120} placeholder="Approver name" />
                        <EntryError name="authorizedBy" />
                      </EntryRow>
                      <EntryRow label="Remarks">
                        <Field
                          as="textarea"
                          name="remarks"
                          rows={3}
                          maxLength={REMARKS_MAX}
                          placeholder="Settlement terms, reference, notes…"
                        />
                        <EntryError name="remarks" />
                      </EntryRow>
                    </div>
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
                      ],
                    },
                    {
                      title: 'Decree Information',
                      lines: [
                        ['Decree Date', formatDate(values.decreeDate)],
                        ['Decree Amount', money(num(values.decreeAmount))],
                        ['Int. As on Decree', money(num(values.intAsOnDecree))],
                        ['Intrest As on EP', money(num(values.interestAsOnEp))],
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
                    ['Settle Date', formatDate(values.settleDate)],
                    ['Settle Type', values.settleType],
                    ['Settle Amount', money(num(values.settleAmount))],
                    ['Authorized By', values.authorizedBy],
                    ['Decree Amount', money(num(values.decreeAmount))],
                    ['Total Interest', money(num(values.totalInterest))],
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
