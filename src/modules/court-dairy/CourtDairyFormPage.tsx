/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court dairy form page.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileText, Gavel, NotebookPen } from 'lucide-react';
import { useRef, useCallback, useEffect, useState, type ChangeEvent, type FocusEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildCourtDairyPayload,
  CASE_STATUS_OPTIONS,
  courtDairyApi,
  emptyCourtDairyForm,
  recordToCourtDairyForm,
  type CourtDairyFormValues,
} from '../../services/courtDairyService';
import { suitFileApi, type SuitFileRecord } from '../../services/suitFileService';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../suiteFileMasters/suitFileEntry';

const LIST_PATH = '/transactions/suite-file/court-dairy-entry-list';
const NOTE_MAX = 1000;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (isEdit: boolean) =>
  Yup.object({
    branchId: Yup.string().required('Branch is required'),
    suitFileNo: Yup.string()
      .trim()
      .required('Suit file is required')
      .max(40, 'Max 40 characters'),
    suitFileId: isEdit
      ? Yup.string()
      : Yup.string().required('Suit file details could not be loaded — pick a valid suit file'),
    paymentNo: Yup.string()
      .trim()
      .matches(/^\d*$/, 'Document number must be digits only')
      .max(9, 'Max 9 digits'),
    entryDate: Yup.string()
      .required('Transaction date is required')
      .test('not-future', 'Transaction date cannot be in the future', (value) =>
        !value ? true : value <= todayIso()
      )
      .test('after-sf', 'Transaction date cannot be before the suit file date', function (value) {
        const sfDate = String(this.parent.sfDate ?? '').slice(0, 10);
        return !value || !sfDate || value >= sfDate;
      }),
    caseStatus: Yup.string().trim().required('Case status is required').max(80, 'Max 80 characters'),
    nextHearingDate: Yup.string()
      .test('after-entry', 'Next hearing cannot be before the transaction date', function (value) {
        const entry = String(this.parent.entryDate ?? '').slice(0, 10);
        return !value || !entry || value >= entry;
      })
      .test('not-past', 'Next hearing date cannot be in the past', (value) =>
        isEdit || !value ? true : value >= todayIso()
      ),
    caseStage: Yup.string().trim().max(NOTE_MAX, `Max ${NOTE_MAX} characters`),
    remarks: Yup.string().trim().max(NOTE_MAX, `Max ${NOTE_MAX} characters`),
  });

const createSchema = buildSchema(false);
const editSchema = buildSchema(true);

const clearedSuitFile = {
  suitFileId: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
};

/*
 * This function is used to define the CourtDairyFormPage type.
*/
export default function CourtDairyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dairyId = id ? Number(id) : null;
  const isEdit = dairyId !== null && !Number.isNaN(dairyId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<CourtDairyFormValues>(emptyCourtDairyForm());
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
        const next = await courtDairyApi.nextNumber(Number(only), 'SFT').catch(() => null);
        setInitialValues((current) => ({
          ...current,
          branchId: current.branchId || only,
          ...(next ? { paymentSeries: next.paymentSeries, paymentNo: String(next.paymentNo) } : {}),
        }));
      })
      .catch(() => setBranches([]));
  }, [isEdit, loadSuitFiles]);

  useEffect(() => {
    if (!isEdit || dairyId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await courtDairyApi.get(dairyId);
        if (cancelled) return;
        const form = recordToCourtDairyForm(record);
        setInitialValues(form);
        if (form.branchId) void loadSuitFiles(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load court dairy entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, dairyId, loadSuitFiles]);

  const loadPreview = async (
    branchId: string,
    suitFileNo: string,
    patch: (next: Partial<CourtDairyFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !suitFileNo.trim()) {
      patch(clearedSuitFile);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await courtDairyApi.preview(Number(branchId), suitFileNo.trim());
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


  const resetForNew = async (values: CourtDairyFormValues, helpers: FormikHelpers<CourtDairyFormValues>) => {
    const blank = emptyCourtDairyForm();
    const next: CourtDairyFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      entryDate: values.entryDate || blank.entryDate,
      paymentSeries: values.paymentSeries || blank.paymentSeries,
    };
    if (next.branchId) {
      void loadSuitFiles(next.branchId);
      const numbered = await courtDairyApi.nextNumber(Number(next.branchId), next.paymentSeries || 'SFT').catch(() => null);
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
    values: CourtDairyFormValues,
    helpers: FormikHelpers<CourtDairyFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildCourtDairyPayload(values);
      if (isEdit && dairyId) {
        await courtDairyApi.update(dairyId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'Court dairy particulars updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await courtDairyApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `Court dairy particulars saved for suit file ${values.suitFileNo}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save court dairy particulars.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit Court Dairy Particulars' : 'Court Dairy Particulars Entry';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState
        loading={loadingRecord}
        error={loadError}
        label="Loading court dairy entry…"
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
          const patch = (next: Partial<CourtDairyFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);
          const suitFileListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<Gavel size={18} aria-hidden="true" />}
                title={title}
                entity="courtDiary"
                codeLabel="Diary Code"
                recordId={dairyId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <FileText size={15} aria-hidden="true" />
                      Court Dairy Particulars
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
                              void courtDairyApi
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
                        <DateField name="entryDate" />
                        <EntryError name="entryDate" />
                      </EntryRow>
                      <EntryRow label="Case Status" required>
                        <Field as="select" name="caseStatus">
                          <option value="">Select status</option>
                          {values.caseStatus &&
                          !(CASE_STATUS_OPTIONS as readonly string[]).includes(values.caseStatus) ? (
                            <option value={values.caseStatus}>{values.caseStatus}</option>
                          ) : null}
                          {CASE_STATUS_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="caseStatus" />
                      </EntryRow>
                      <EntryRow label="Remarks">
                        <Field
                          as="textarea"
                          name="remarks"
                          rows={2}
                          maxLength={NOTE_MAX}
                          placeholder="Hearing remarks"
                        />
                        <EntryError name="remarks" />
                      </EntryRow>
                      <EntryRow label="Case Stage">
                        <Field
                          as="textarea"
                          name="caseStage"
                          rows={2}
                          maxLength={NOTE_MAX}
                          placeholder="Current stage of the case"
                        />
                        <EntryError name="caseStage" />
                      </EntryRow>
                      <EntryRow label="Next Hearing">
                        <DateField name="nextHearingDate" />
                        <EntryError name="nextHearingDate" />
                      </EntryRow>
                    </div>
                  </section>
                  <p className="sf-entry-note">
                    <NotebookPen size={13} aria-hidden="true" /> Notes max {NOTE_MAX} characters.
                  </p>
                </div>

                <SuitFileEntrySide
                  sections={[
                    {
                      title: 'Member Information',
                      lines: [
                        ['Name', loadingPreview ? 'Loading…' : values.subscriberName],
                        ['Chit Reference', values.chitReference],
                        ['Address', values.memberAddress],
                      ],
                    },
                    {
                      title: 'Suit File Information',
                      lines: [
                        ['SF Date', formatDate(values.sfDate)],
                        ['SF Amount', values.sfAmount ? money(num(values.sfAmount)) : '—'],
                        ['Case Status', values.caseStatus],
                        ['Next Hearing', formatDate(values.nextHearingDate)],
                        ['Doc No', `${values.paymentSeries} ${values.paymentNo || '(auto)'}`.trim()],
                        ['Tran. Date', formatDate(values.entryDate)],
                      ],
                    },
                  ]}
                />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip(title, [
                    ['Suit File', values.suitFileNo],
                    ['Member', values.subscriberName],
                    ['Doc No', `${values.paymentSeries} ${values.paymentNo}`.trim()],
                    ['Tran. Date', formatDate(values.entryDate)],
                    ['Case Status', values.caseStatus],
                    ['Next Hearing', formatDate(values.nextHearingDate)],
                    ['Case Stage', values.caseStage],
                    ['Remarks', values.remarks],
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
