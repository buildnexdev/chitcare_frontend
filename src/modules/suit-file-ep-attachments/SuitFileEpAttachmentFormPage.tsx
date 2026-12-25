/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep attachment form page for the suit file ep attachments.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileSignature, Paperclip, Users } from 'lucide-react';
import { useRef, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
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
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../suiteFileMasters/suitFileEntry';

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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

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


  const resetForNew = async (values: SuitFileEpAttachmentFormValues, helpers: FormikHelpers<SuitFileEpAttachmentFormValues>) => {
    const blank = { ...emptySuitFileEpAttachmentForm(), epAttachDate: todayIso() };
    const next: SuitFileEpAttachmentFormValues = {
      ...blank,
      branchId: values.branchId || blank.branchId,
      epAttachDate: values.epAttachDate || blank.epAttachDate,
    };
    setInitialValues(next);
    helpers.resetForm({ values: next });
    setBranchId(values.branchId);
    setPreviewError(null);
  };

  const handleSubmit = async (
    values: SuitFileEpAttachmentFormValues,
    helpers: FormikHelpers<SuitFileEpAttachmentFormValues>
  ) => {
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      const payload = buildSuitFileEpAttachmentPayload(values);
      if (isEdit && attachmentId) {
        await suitFileEpAttachmentApi.update(attachmentId, payload);
        await finishTxnSave({
          mode,
          isEdit: true,
          flash: 'EP attachment updated successfully.',
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          
        });
        return;
      }
      await suitFileEpAttachmentApi.create(payload);
      await finishTxnSave({
          mode,
          isEdit: false,
          flash: `${values.attachType} attachment saved for EP ${values.epNo.trim()}.`,
          listPath: LIST_PATH,
          navigate,
          print: () => printEntry.current(),
          resetForNew: () => resetForNew(values, helpers),
        });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save EP attachment.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const title = isEdit ? 'Edit E.P Attachment' : 'Suit File EP Attachment';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState
        loading={loadingRecord}
        error={loadError}
        label="Loading EP attachment…"
      />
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
        {({
          values,
          errors,
          touched,
          setFieldValue,
          setFieldTouched,
          setValues,
          isSubmitting, submitForm,
          status,
        }) => {
          const patch = (next: Partial<SuitFileEpAttachmentFormValues>) =>
            void setValues((current) => ({ ...current, ...next }), true);

          const selectedKey = values.epNo ? epKey(values.epNo, values.suitFileNo) : '';
          const currentListed = eps.some((ep) => epKey(ep.epNo, ep.suitFileNo) === selectedKey);
          const selectedJdrs = values.jdrs.filter((jdr) => jdr.selected).length;
          const jdrError = touched.jdrs && typeof errors.jdrs === 'string' ? errors.jdrs : null;

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<Paperclip size={18} aria-hidden="true" />}
                title={title}
                entity="suitEpAttachment"
                codeLabel="EP Code"
                recordId={attachmentId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <FileSignature size={15} aria-hidden="true" />
                      Suit File EP Attachment
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
                          disabled={isEdit}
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="SF EP No" required>
                        <select
                          value={selectedKey}
                          disabled={!values.branchId || loadingEps}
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
                        <EntryError name="epNo" />
                      </EntryRow>
                      <EntryRow label="SF No">
                        <Field name="suitFileNo" readOnly placeholder="Filled from the EP" />
                      </EntryRow>
                      <EntryRow label="EP Attach Date" required>
                        <DateField name="epAttachDate" />
                        <EntryError name="epAttachDate" />
                      </EntryRow>
                      <EntryRow label="Attach Type" required>
                        <Field as="select" name="attachType">
                          {ATTACH_TYPE_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="attachType" />
                      </EntryRow>
                    </div>
                    <h3 className="cg-entry-section-head">
                      <Users size={15} aria-hidden="true" />
                      JDRs
                    </h3>
                    {values.jdrs.length === 0 ? (
                      <p className="sf-entry-note">
                        {loadingPreview
                          ? 'Loading JDR checklist…'
                          : values.epNo
                            ? 'No guarantors are mapped to this member.'
                            : 'Select an EP to load the JDR checklist.'}
                      </p>
                    ) : (
                      <div className="sf-choice-row" style={{ margin: '8px' }}>
                        {values.jdrs.map((jdr, index) => (
                          <label key={jdr.id}>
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
                            <span>
                              {index + 1} - {jdr.name}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                    {jdrError ? <div className="gr-field-error">{jdrError}</div> : null}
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
                      title: 'E.P. Information',
                      lines: [
                        ['EP Date', formatDate(values.epDate)],
                        ['EP No', values.epNo],
                        ['EPClaim Amount', values.epClaimAmount ? money(num(values.epClaimAmount)) : '—'],
                        ['JDRs Selected', `${selectedJdrs} / ${values.jdrs.length}`],
                      ],
                    },
                  ]}
                />
              </div>

              {(() => {
              printEntry.current = () => printTransactionSlip(title, [
                    ['EP No', values.epNo],
                    ['Suit File', values.suitFileNo],
                    ['Member', values.subscriberName],
                    ['Attach Date', formatDate(values.epAttachDate)],
                    ['Attach Type', values.attachType],
                    [
                      'JDRs',
                      values.jdrs
                        .filter((jdr) => jdr.selected)
                        .map((jdr) => jdr.name)
                        .join(', '),
                    ],
                    ['EP Claim Amount', values.epClaimAmount ? money(num(values.epClaimAmount)) : '—'],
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
