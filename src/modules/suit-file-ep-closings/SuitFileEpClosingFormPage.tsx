/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep closing form page for the suit file ep closings.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Building2, CalendarCheck, FolderCheck, NotebookPen, UserRound } from 'lucide-react';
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
import {
  buildSuitFileEpClosingPayload,
  emptySuitFileEpClosingForm,
  recordToSuitFileEpClosingForm,
  suitFileEpClosingApi,
  type SuitFileEpClosingFormValues,
} from '../../services/suitFileEpClosingService';
import {
  suitFileEpDeclarationApi,
  type SuitFileEpDeclarationRecord,
} from '../../services/suitFileEpDeclarationService';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/suite-file/ep-closing-entry-list';
const REMARKS_MAX = 500;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const clearedEp: Partial<SuitFileEpClosingFormValues> = {
  suitFileId: '',
  suitFileNo: '',
  subscriberName: '',
  memberAddress: '',
  chitReference: '',
  sfDate: '',
  sfAmount: '',
  epDate: '',
  epClaimAmount: '0',
  paidAmount: '0',
  balance: '0',
};

/*
 * This function is used to define the newForm type.
*/
const newForm = (): SuitFileEpClosingFormValues => ({
  ...emptySuitFileEpClosingForm(),
  closingDate: todayIso(),
});

/*
 * This function is used to define the SuitFileEpClosingFormPage type.
*/
export default function SuitFileEpClosingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const closingId = id ? Number(id) : null;
  const isEdit = closingId !== null && !Number.isNaN(closingId);

  const [initialValues, setInitialValues] = useState<SuitFileEpClosingFormValues>(newForm);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [eps, setEps] = useState<SuitFileEpDeclarationRecord[]>([]);
  const [loadingEps, setLoadingEps] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  /** EP number whose details were last loaded successfully. */
  const verifiedEp = useRef('');
  const previewSeq = useRef(0);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        epNo: Yup.string()
          .trim()
          .required('EP number is required')
          .max(40, 'Max 40 characters')
          .test(
            'verified',
            'EP details could not be loaded — pick a valid EP',
            (value) => !value || verifiedEp.current === value.trim()
          ),
        closingDate: Yup.string()
          .required('Closing date is required')
          .test('not-future', 'Closing date cannot be in the future', (value) =>
            !value ? true : value <= todayIso()
          )
          .test('after-ep', 'Closing date cannot be before the EP date', function (value) {
            const filed = String(this.parent.epDate ?? '').slice(0, 10);
            return !value || !filed || value >= filed;
          })
          .test('after-sf', 'Closing date cannot be before the suit file date', function (value) {
            const filed = String(this.parent.sfDate ?? '').slice(0, 10);
            return !value || !filed || value >= filed;
          }),
        subSeqFilingDate: Yup.string()
          .test('not-future', 'Subsequent filing date cannot be in the future', (value) =>
            !value ? true : value <= todayIso()
          )
          .test(
            'after-closing',
            'Subsequent filing date cannot be before the closing date',
            function (value) {
              const closed = String(this.parent.closingDate ?? '').slice(0, 10);
              return !value || !closed || value >= closed;
            }
          ),
        remarks: Yup.string().trim().max(REMARKS_MAX, `Max ${REMARKS_MAX} characters`),
      }),
    []
  );

  const loadEps = useCallback(async (branchId: string) => {
    if (!branchId) {
      setEps([]);
      return;
    }
    setLoadingEps(true);
    try {
      const result = await suitFileEpDeclarationApi.list({
        branchId: Number(branchId),
        page: 1,
        pageSize: 100,
      });
      setEps(result.data ?? []);
    } catch {
      setEps([]);
    } finally {
      setLoadingEps(false);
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
          void loadEps(only);
        }
      })
      .catch(() => setBranches([]));
  }, [isEdit, loadEps]);

  useEffect(() => {
    if (!isEdit || closingId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileEpClosingApi.get(closingId);
        if (cancelled) return;
        const form = recordToSuitFileEpClosingForm(record);
        verifiedEp.current = form.epNo.trim();
        setInitialValues(form);
        if (form.branchId) void loadEps(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load EP closing.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, closingId, loadEps]);

  const loadPreview = async (
    branchId: string,
    epNo: string,
    patch: (next: Partial<SuitFileEpClosingFormValues>) => void
  ) => {
    const seq = ++previewSeq.current;
    verifiedEp.current = '';
    setPreviewError(null);
    patch({ epNo, ...clearedEp });
    if (!branchId || !epNo.trim()) {
      setLoadingPreview(false);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileEpClosingApi.preview(Number(branchId), epNo.trim());
      if (seq !== previewSeq.current) return;
      const resolvedEp = preview.epNo || epNo.trim();
      verifiedEp.current = resolvedEp.trim();
      patch({
        epNo: resolvedEp,
        suitFileId: preview.suitFileId != null ? String(preview.suitFileId) : '',
        suitFileNo: preview.suitFileNo ?? '',
        subscriberName: preview.subscriberName ?? '',
        memberAddress: preview.memberAddress ?? '',
        chitReference: preview.chitReference ?? '',
        sfDate: preview.sfDate ? String(preview.sfDate).slice(0, 10) : '',
        sfAmount: String(preview.sfAmount ?? 0),
        epDate: preview.epDate ? String(preview.epDate).slice(0, 10) : '',
        epClaimAmount: String(preview.epClaimAmount ?? 0),
        paidAmount: String(preview.paidAmount ?? 0),
        balance: String(preview.balance ?? 0),
      });
    } catch (err: unknown) {
      if (seq !== previewSeq.current) return;
      setPreviewError(getApiMessage(err, 'EP not found for this branch.'));
    } finally {
      if (seq === previewSeq.current) setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SuitFileEpClosingFormValues,
    helpers: FormikHelpers<SuitFileEpClosingFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuitFileEpClosingPayload(values);
      if (isEdit && closingId) {
        await suitFileEpClosingApi.update(closingId, payload);
        navigate(LIST_PATH, { state: { flash: 'EP closing updated successfully.' } });
        return;
      }
      await suitFileEpClosingApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `EP closing saved for EP ${values.epNo.trim()}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save EP closing.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<FolderCheck size={18} />}
      title={isEdit ? 'Edit E.P Closing' : 'New E.P Closing'}
      subtitle="Transactions → Suite Files → E.P Closings"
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
          {({ values, errors, touched, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof SuitFileEpClosingFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuitFileEpClosingFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const closingMin = [values.epDate, values.sfDate].filter(Boolean).sort().pop();

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Execution Petition">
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
                              verifiedEp.current = '';
                              setLoadingPreview(false);
                              setPreviewError(null);
                              patch({ branchId, epNo: '', ...clearedEp });
                              void loadEps(branchId);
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
                          <ReqLabel required htmlFor="epNo">SF EP No</ReqLabel>
                          <Field
                            as="select"
                            id="epNo"
                            name="epNo"
                            disabled={!values.branchId || loadingEps}
                            className={`form-select${invalid('epNo')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              void loadPreview(values.branchId, event.target.value, patch);
                            }}
                          >
                            <option value="">
                              {!values.branchId
                                ? 'Select branch first'
                                : loadingEps
                                  ? 'Loading EPs…'
                                  : eps.length
                                    ? 'Select EP'
                                    : 'No EPs declared in this branch'}
                            </option>
                            {values.epNo && !eps.some((ep) => ep.epNo === values.epNo) ? (
                              <option value={values.epNo}>{values.epNo}</option>
                            ) : null}
                            {eps.map((ep) =>
                              ep.epNo ? (
                                <option key={ep.epId} value={ep.epNo}>
                                  {ep.epNo}
                                  {ep.suitFileNo ? ` · SF ${ep.suitFileNo}` : ''}
                                  {ep.subscriberName ? ` — ${ep.subscriberName}` : ''}
                                </option>
                              ) : null
                            )}
                          </Field>
                          <MasterFieldError name="epNo" />
                          {loadingPreview ? (
                            <small className="text-muted">Loading EP details…</small>
                          ) : null}
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarCheck size={15} />} title="Closing Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="closingDate">Closing Date</ReqLabel>
                          <Field
                            id="closingDate"
                            name="closingDate"
                            type="date"
                            max={todayIso()}
                            min={closingMin || undefined}
                            className={`form-control${invalid('closingDate')}`}
                          />
                          <MasterFieldError name="closingDate" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="subSeqFilingDate">Sub. Seq. Filing Date</ReqLabel>
                          <Field
                            id="subSeqFilingDate"
                            name="subSeqFilingDate"
                            type="date"
                            max={todayIso()}
                            min={values.closingDate || undefined}
                            className={`form-control${invalid('subSeqFilingDate')}`}
                          />
                          <MasterFieldError name="subSeqFilingDate" />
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
                        placeholder="Reason for closing, court order reference, notes…"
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
                            {loadingPreview ? 'Loading EP…' : values.subscriberName || 'No EP selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.epNo
                              ? `EP ${values.epNo} · Filed ${formatDate(values.epDate)}`
                              : 'Pick a branch and EP to see its position'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>EP Claim</span>
                          <strong>₹{money(num(values.epClaimAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Paid</span>
                          <strong>₹{money(num(values.paidAmount))}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-red rc-side-stat--wide">
                        <span>Balance</span>
                        <strong>₹{money(num(values.balance))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Suit File No</dt>
                        <dd>{values.suitFileNo || '—'}</dd>
                        <dt>SF Date</dt>
                        <dd>{formatDate(values.sfDate)}</dd>
                        <dt>SF Amount</dt>
                        <dd>₹{money(num(values.sfAmount))}</dd>
                        <dt>Chit Ref</dt>
                        <dd>{values.chitReference || '—'}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Closing' : 'Save Closing'}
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
