/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court dairy form page.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarClock, FileText, Gavel, NotebookPen, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FocusEvent } from 'react';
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
  buildCourtDairyPayload,
  CASE_STATUS_OPTIONS,
  courtDairyApi,
  emptyCourtDairyForm,
  recordToCourtDairyForm,
  type CourtDairyFormValues,
} from '../../services/courtDairyService';
import { suitFileApi, type SuitFileRecord } from '../../services/suitFileService';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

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

  const handleSubmit = async (
    values: CourtDairyFormValues,
    helpers: FormikHelpers<CourtDairyFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildCourtDairyPayload(values);
      if (isEdit && dairyId) {
        await courtDairyApi.update(dairyId, payload);
        navigate(LIST_PATH, { state: { flash: 'Court dairy particulars updated successfully.' } });
        return;
      }
      await courtDairyApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Court dairy particulars saved for suit file ${values.suitFileNo}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save court dairy particulars.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Gavel size={18} />}
      title={isEdit ? 'Edit Court Dairy Particulars' : 'New Court Dairy Particulars'}
      subtitle="Transactions → Suite File → Court Dairy Particulars Entry"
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
            const invalid = (name: keyof CourtDairyFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<CourtDairyFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const suitFileListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);
            const hearingMin = isEdit
              ? values.entryDate || undefined
              : [values.entryDate, todayIso()].filter(Boolean).sort().pop();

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

                    <MasterSection icon={<CalendarClock size={15} />} title="Hearing Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-6 col-md-2">
                          <ReqLabel htmlFor="paymentSeries">Series</ReqLabel>
                          <Field id="paymentSeries" name="paymentSeries" className="form-control" readOnly />
                        </div>
                        <div className="col-6 col-md-3">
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
                        <div className="col-12 col-md-7">
                          <ReqLabel required htmlFor="entryDate">Transaction Date</ReqLabel>
                          <Field
                            id="entryDate"
                            name="entryDate"
                            type="date"
                            max={todayIso()}
                            min={values.sfDate || undefined}
                            className={`form-control${invalid('entryDate')}`}
                          />
                          <MasterFieldError name="entryDate" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="caseStatus">Case Status</ReqLabel>
                          <Field
                            as="select"
                            id="caseStatus"
                            name="caseStatus"
                            className={`form-select${invalid('caseStatus')}`}
                          >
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
                          <MasterFieldError name="caseStatus" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="nextHearingDate">Next Hearing</ReqLabel>
                          <Field
                            id="nextHearingDate"
                            name="nextHearingDate"
                            type="date"
                            min={hearingMin}
                            className={`form-control${invalid('nextHearingDate')}`}
                          />
                          <MasterFieldError name="nextHearingDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Notes">
                      <div className="row g-2 g-md-3">
                        <div className="col-12">
                          <ReqLabel htmlFor="caseStage">Case Stage</ReqLabel>
                          <Field
                            id="caseStage"
                            name="caseStage"
                            as="textarea"
                            rows={2}
                            maxLength={NOTE_MAX}
                            placeholder="Current stage of the case"
                            className={`form-control${invalid('caseStage')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="caseStage" />
                            <small className="text-muted ms-auto">
                              {values.caseStage.length}/{NOTE_MAX}
                            </small>
                          </div>
                        </div>
                        <div className="col-12">
                          <ReqLabel htmlFor="remarks">Remarks</ReqLabel>
                          <Field
                            id="remarks"
                            name="remarks"
                            as="textarea"
                            rows={2}
                            maxLength={NOTE_MAX}
                            placeholder="Hearing remarks"
                            className={`form-control${invalid('remarks')}`}
                          />
                          <div className="d-flex justify-content-between">
                            <MasterFieldError name="remarks" />
                            <small className="text-muted ms-auto">
                              {values.remarks.length}/{NOTE_MAX}
                            </small>
                          </div>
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
                          <span>Case Status</span>
                          <strong>{values.caseStatus || '—'}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Next Hearing</span>
                        <strong>{formatDate(values.nextHearingDate)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Doc No</dt>
                        <dd>
                          {values.paymentSeries} {values.paymentNo || '(auto)'}
                        </dd>
                        <dt>Tran date</dt>
                        <dd>{formatDate(values.entryDate)}</dd>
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
                  saveLabel={isEdit ? 'Update Entry' : 'Save Entry'}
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
