/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep attachment form page for the suit file ep attachments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileSignature, Paperclip, Scale, Users } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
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
  ATTACH_TYPE_OPTIONS,
  buildSuitFileEpAttachmentPayload,
  emptySuitFileEpAttachmentForm,
  recordToSuitFileEpAttachmentForm,
  suitFileEpAttachmentApi,
  type JdrChecklistItem,
  type SuitFileEpAttachmentFormValues,
} from '../../services/suitFileEpAttachmentService';
import {
  suitFileEpDeclarationApi,
  type SuitFileEpDeclarationRecord,
} from '../../services/suitFileEpDeclarationService';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/suite-file/ep-attachments-entry-list';
const EP_PAGE_SIZE = 100;
const EP_MAX_PAGES = 10;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the epKey type.
*/
const epKey = (epNo: string | null | undefined, suitFileNo: string | null | undefined) =>
  `${epNo ?? ''}|${suitFileNo ?? ''}`;

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  epNo: Yup.string().trim().required('EP is required').max(20, 'Max 20 characters'),
  epAttachDate: Yup.string()
    .required('EP attach date is required')
    .test('not-future', 'Attach date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-ep', 'Attach date cannot be before the EP date', function (value) {
      const epDate = String(this.parent.epDate ?? '').slice(0, 10);
      return !value || !epDate || value >= epDate;
    }),
  attachType: Yup.string()
    .required('Attach type is required')
    .oneOf([...ATTACH_TYPE_OPTIONS], 'Select a valid attach type'),
  jdrs: Yup.array().test(
    'one-selected',
    'Select at least one JDR to attach',
    (value) => !value?.length || value.some((jdr) => Boolean((jdr as JdrChecklistItem)?.selected))
  ),
});

const clearedEp = {
  suitFileId: '',
  suitFileNo: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
  epDate: '',
  epClaimAmount: '',
  jdrs: [] as JdrChecklistItem[],
};

/** Active EP declarations of a branch, fetched page by page (the backend caps a page at 100). */
async function loadBranchEps(branchId: number) {
  const rows: SuitFileEpDeclarationRecord[] = [];
  for (let page = 1; page <= EP_MAX_PAGES; page += 1) {
    const result = await suitFileEpDeclarationApi.list({ branchId, page, pageSize: EP_PAGE_SIZE });
    rows.push(...(result.data ?? []));
    if (rows.length >= (result.total ?? 0) || !result.data?.length) break;
  }
  return rows;
}

/*
 * This function is used to define the SuitFileEpAttachmentFormPage type.
*/
export default function SuitFileEpAttachmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const attachmentId = id ? Number(id) : null;
  const isEdit = attachmentId !== null && !Number.isNaN(attachmentId);

  const [initialValues, setInitialValues] = useState<SuitFileEpAttachmentFormValues>(() => ({
    ...emptySuitFileEpAttachmentForm(),
    epAttachDate: todayIso(),
  }));
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [eps, setEps] = useState<SuitFileEpDeclarationRecord[]>([]);
  const [loadingEps, setLoadingEps] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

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
    if (!branchId) {
      setEps([]);
      return;
    }
    let cancelled = false;
    setLoadingEps(true);
    loadBranchEps(Number(branchId))
      .then((rows) => {
        if (!cancelled) setEps(rows);
      })
      .catch(() => {
        if (!cancelled) setEps([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingEps(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  useEffect(() => {
    if (!isEdit || attachmentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void suitFileEpAttachmentApi
      .get(attachmentId)
      .then((record) => {
        if (cancelled) return;
        const form = recordToSuitFileEpAttachmentForm(record);
        setInitialValues(form);
        setBranchId(form.branchId);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load EP attachment.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, attachmentId]);

  const loadPreview = async (
    branch: string,
    epNo: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileEpAttachmentFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branch || !epNo.trim()) {
      patch(clearedEp);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileEpAttachmentApi.preview(
        Number(branch),
        epNo.trim(),
        suitFileNo.trim() || undefined
      );
      patch({
        suitFileId: preview.suitFileId != null ? String(preview.suitFileId) : '',
        suitFileNo: preview.suitFileNo ?? suitFileNo,
        subscriberName: preview.subscriberName ?? '',
        chitReference: preview.chitReference ?? '',
        memberAddress: preview.memberAddress ?? '',
        sfDate: preview.sfDate ?? '',
        sfAmount: String(preview.sfAmount ?? ''),
        epDate: preview.epDate ?? '',
        epClaimAmount: String(preview.epClaimAmount ?? ''),
        jdrs: preview.jdrs ?? [],
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'EP declaration not found.'));
      patch({ jdrs: [] });
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SuitFileEpAttachmentFormValues,
    helpers: FormikHelpers<SuitFileEpAttachmentFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuitFileEpAttachmentPayload(values);
      if (isEdit && attachmentId) {
        await suitFileEpAttachmentApi.update(attachmentId, payload);
        navigate(LIST_PATH, { state: { flash: 'EP attachment updated successfully.' } });
        return;
      }
      await suitFileEpAttachmentApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `${values.attachType} attachment saved for EP ${values.epNo.trim()}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save EP attachment.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Paperclip size={18} />}
      title={isEdit ? 'Edit E.P Attachment' : 'New E.P Attachment'}
      subtitle="Transactions → Suite File → E.P Attachments Entry"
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
          {({
            values,
            errors,
            touched,
            setFieldValue,
            setFieldTouched,
            setValues,
            isSubmitting,
            status,
          }) => {
            const invalid = (name: keyof SuitFileEpAttachmentFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuitFileEpAttachmentFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);

            const selectedKey = values.epNo ? epKey(values.epNo, values.suitFileNo) : '';
            const currentListed = eps.some((ep) => epKey(ep.epNo, ep.suitFileNo) === selectedKey);
            const selectedJdrs = values.jdrs.filter((jdr) => jdr.selected).length;
            const jdrError =
              touched.jdrs && typeof errors.jdrs === 'string' ? errors.jdrs : null;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<FileSignature size={15} />} title="E.P">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              patch({ branchId: event.target.value, epNo: '', ...clearedEp });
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
                          <MasterFieldError name="branchId" />
                        </div>
                        <div className="col-12 col-md-8">
                          <ReqLabel required htmlFor="epSelect">EP Declaration</ReqLabel>
                          <select
                            id="epSelect"
                            value={selectedKey}
                            disabled={!values.branchId || loadingEps}
                            className={`form-select${invalid('epNo')}`}
                            onBlur={() => void setFieldTouched('epNo', true)}
                            onChange={(event) => {
                              const ep = eps.find(
                                (row) => epKey(row.epNo, row.suitFileNo) === event.target.value
                              );
                              const epNo = ep?.epNo ?? '';
                              const suitFileNo = ep?.suitFileNo ?? '';
                              patch({ ...clearedEp, epNo, suitFileNo });
                              void loadPreview(values.branchId, epNo, suitFileNo, patch);
                            }}
                          >
                            <option value="">
                              {!values.branchId
                                ? 'Select branch first'
                                : loadingEps
                                  ? 'Loading EP declarations…'
                                  : eps.length
                                    ? 'Select EP'
                                    : 'No EP declarations in this branch'}
                            </option>
                            {selectedKey && !currentListed ? (
                              <option value={selectedKey}>
                                EP {values.epNo}
                                {values.suitFileNo ? ` — SF ${values.suitFileNo}` : ''}
                              </option>
                            ) : null}
                            {eps.map((ep) => (
                              <option key={ep.epId} value={epKey(ep.epNo, ep.suitFileNo)}>
                                EP {ep.epNo || '—'} — SF {ep.suitFileNo || '—'}
                                {ep.subscriberName ? ` — ${ep.subscriberName}` : ''}
                                {ep.epDate ? ` (${formatDate(ep.epDate)})` : ''}
                              </option>
                            ))}
                          </select>
                          <MasterFieldError name="epNo" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="suitFileNo">SF No</ReqLabel>
                          <Field
                            id="suitFileNo"
                            name="suitFileNo"
                            readOnly
                            tabIndex={-1}
                            placeholder="Filled from the EP"
                            className="form-control"
                          />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel required htmlFor="epAttachDate">EP Attach Date</ReqLabel>
                          <Field
                            id="epAttachDate"
                            name="epAttachDate"
                            type="date"
                            max={todayIso()}
                            min={values.epDate || undefined}
                            className={`form-control${invalid('epAttachDate')}`}
                          />
                          <MasterFieldError name="epAttachDate" />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel required htmlFor="attachType">Attach Type</ReqLabel>
                          <Field
                            as="select"
                            id="attachType"
                            name="attachType"
                            className={`form-select${invalid('attachType')}`}
                          >
                            {ATTACH_TYPE_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="attachType" />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Users size={15} />}
                      title="JDRs"
                      hint="Judgement debtors (guarantors) of this suit file whose property is attached."
                    >
                      {values.jdrs.length === 0 ? (
                        <div className="small text-muted">
                          {loadingPreview
                            ? 'Loading JDR checklist…'
                            : values.epNo
                              ? 'No guarantors are mapped to this member.'
                              : 'Select an EP to load the JDR checklist.'}
                        </div>
                      ) : (
                        <div className="mc-choice-group flex-wrap">
                          {values.jdrs.map((jdr, index) => (
                            <label key={jdr.id} className="mc-choice">
                              <input
                                type="checkbox"
                                checked={jdr.selected}
                                onChange={(event) => {
                                  const next = values.jdrs.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, selected: event.target.checked }
                                      : item
                                  );
                                  void setFieldValue('jdrs', next);
                                  void setFieldTouched('jdrs', true, false);
                                }}
                              />
                              <span>{jdr.name}</span>
                            </label>
                          ))}
                        </div>
                      )}
                      {jdrError ? <div className="gr-field-error">{jdrError}</div> : null}
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <Scale size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {loadingPreview
                              ? 'Loading EP…'
                              : values.subscriberName || 'No EP selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.epNo
                              ? `EP ${values.epNo}${values.suitFileNo ? ` · SF ${values.suitFileNo}` : ''}`
                              : 'Pick a branch and EP to see its details'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Suit Amount</span>
                          <strong>₹{money(num(values.sfAmount))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>JDRs Selected</span>
                          <strong>
                            {selectedJdrs} / {values.jdrs.length}
                          </strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>EP Claim Amount</span>
                        <strong>₹{money(num(values.epClaimAmount))}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Chit reference</dt>
                        <dd>{values.chitReference || '—'}</dd>
                        <dt>Suit filed on</dt>
                        <dd>{formatDate(values.sfDate)}</dd>
                        <dt>EP date</dt>
                        <dd>{formatDate(values.epDate)}</dd>
                        <dt>Attach date</dt>
                        <dd>{formatDate(values.epAttachDate)}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Attachment' : 'Save Attachment'}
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
