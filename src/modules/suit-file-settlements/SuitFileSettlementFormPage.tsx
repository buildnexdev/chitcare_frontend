/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file settlement form page for the suit file settlements.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Building2, CalendarCheck, Handshake, NotebookPen, UserRound } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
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
import { suitFileApi, type SuitFileRecord } from '../../services/suitFileService';
import {
  buildSuitFileSettlementPayload,
  emptySuitFileSettlementForm,
  recordToSuitFileSettlementForm,
  SETTLE_TYPE_OPTIONS,
  suitFileSettlementApi,
  type SuitFileSettlementFormValues,
} from '../../services/suitFileSettlementService';
import '../../styles/member-receipt.css';
import { money, moneyField, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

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

  const handleSubmit = async (
    values: SuitFileSettlementFormValues,
    helpers: FormikHelpers<SuitFileSettlementFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuitFileSettlementPayload(values);
      if (isEdit && settlementId) {
        await suitFileSettlementApi.update(settlementId, payload);
        navigate(LIST_PATH, { state: { flash: 'Suit file settlement updated successfully.' } });
        return;
      }
      await suitFileSettlementApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Settlement saved for suit file ${values.suitFileNo.trim()}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save settlement.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Handshake size={18} />}
      title={isEdit ? 'Edit Suit File Settlement' : 'New Suit File Settlement'}
      subtitle="Transactions → Suite Files → Suit File Settlements"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={schema}
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, setFieldValue, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof SuitFileSettlementFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuitFileSettlementFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Suit File">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-5">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            className={`form-select${invalid('branchId')}`}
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-7">
                          <ReqLabel required htmlFor="suitFileNo">Suit File</ReqLabel>
                          <Field
                            as="select"
                            id="suitFileNo"
                            name="suitFileNo"
                            disabled={!values.branchId || loadingSuitFiles}
                            className={`form-select${invalid('suitFileNo')}`}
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
                          <MasterFieldError name="suitFileNo" />
                          {loadingPreview ? (
                            <small className="text-muted">Loading suit file details…</small>
                          ) : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarCheck size={15} />} title="Settlement Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="settleDate">Settle Date</ReqLabel>
                          <Field
                            id="settleDate"
                            name="settleDate"
                            type="date"
                            max={todayIso()}
                            min={values.sfDate || undefined}
                            className={`form-control${invalid('settleDate')}`}
                          />
                          <MasterFieldError name="settleDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="settleAmount">Settle Amount (₹)</ReqLabel>
                          <Field
                            id="settleAmount"
                            name="settleAmount"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('settleAmount')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('settleAmount', sanitizeMoney(event.target.value))
                            }
                          />
                          <MasterFieldError name="settleAmount" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required>Settle Type</ReqLabel>
                          <div className="mc-choice-group" role="radiogroup" aria-label="Settle type">
                            {SETTLE_TYPE_OPTIONS.map((option) => (
                              <label key={option} className="mc-choice">
                                <Field type="radio" name="settleType" value={option} />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                          <MasterFieldError name="settleType" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="authorizedBy">Authorized By</ReqLabel>
                          <Field
                            id="authorizedBy"
                            name="authorizedBy"
                            maxLength={120}
                            placeholder="Approver name"
                            className={`form-control${invalid('authorizedBy')}`}
                          />
                          <MasterFieldError name="authorizedBy" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<NotebookPen size={15} />} title="Remarks">
                      <Field
                        id="remarks"
                        name="remarks"
                        as="textarea"
                        rows={3}
                        maxLength={REMARKS_MAX}
                        placeholder="Settlement terms, reference, notes…"
                        className={`form-control${invalid('remarks')}`}
                      />
                      <div className="d-flex justify-content-between">
                        <MasterFieldError name="remarks" />
                        <small className="text-muted ms-auto">
                          {values.remarks.length}/{REMARKS_MAX}
                        </small>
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
                            {values.suitFileNo
                              ? `Suit file ${values.suitFileNo} · Filed ${formatDate(values.sfDate)}`
                              : 'Pick a branch and suit file to see its position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>SF Amount</span>
                          <strong>₹{money(num(values.sfAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Decree Amount</span>
                          <strong>₹{money(num(values.decreeAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Total Interest</span>
                          <strong>₹{money(num(values.totalInterest))}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Int. on Decree</span>
                          <strong>₹{money(num(values.intAsOnDecree))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Settlement Amount</span>
                        <strong>₹{money(num(values.settleAmount))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Chit Ref</dt>
                        <dd>{values.chitReference || '—'}</dd>
                        <dt>Decree Date</dt>
                        <dd>{formatDate(values.decreeDate)}</dd>
                        <dt>Interest on EP</dt>
                        <dd>₹{money(num(values.interestAsOnEp))}</dd>
                        <dt>No. of Days</dt>
                        <dd>{num(values.noOfDays)}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Settlement' : 'Save Settlement'}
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
