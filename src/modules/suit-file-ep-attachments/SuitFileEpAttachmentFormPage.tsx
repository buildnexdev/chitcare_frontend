import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FocusEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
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
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/ep-attachments-entry-list';

export default function SuitFileEpAttachmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const attachmentId = id ? Number(id) : null;
  const isEdit = attachmentId !== null && !Number.isNaN(attachmentId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        epNo: Yup.string().required('SF EP number is required'),
        epAttachDate: Yup.string().required('EP attach date is required'),
        attachType: Yup.string().required('Attach type is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileEpAttachmentFormValues>(
    emptySuitFileEpAttachmentForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit EP Attachments Entry' : 'EP Attachments Entry';

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data))
      .catch(() => setBranches([]));
  }, []);

  useEffect(() => {
    if (!isEdit || attachmentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    void suitFileEpAttachmentApi
      .get(attachmentId)
      .then((record) => {
        if (!cancelled) setInitialValues(recordToSuitFileEpAttachmentForm(record));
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

  const loadPreview = useCallback(
    async (
      branchId: string,
      epNo: string,
      suitFileNo: string,
      setFieldValue: (field: string, value: unknown) => void
    ) => {
      setPreviewError(null);
      if (!branchId || !epNo.trim()) return;
      try {
        const preview = await suitFileEpAttachmentApi.preview(
          Number(branchId),
          epNo.trim(),
          suitFileNo.trim() || undefined
        );
        void setFieldValue('suitFileId', preview.suitFileId != null ? String(preview.suitFileId) : '');
        void setFieldValue('suitFileNo', preview.suitFileNo ?? suitFileNo);
        void setFieldValue('subscriberName', preview.subscriberName ?? '');
        void setFieldValue('chitReference', preview.chitReference ?? '');
        void setFieldValue('memberAddress', preview.memberAddress ?? '');
        void setFieldValue('sfDate', preview.sfDate ?? '');
        void setFieldValue('sfAmount', String(preview.sfAmount ?? ''));
        void setFieldValue('epDate', preview.epDate ?? '');
        void setFieldValue('epClaimAmount', String(preview.epClaimAmount ?? ''));
        void setFieldValue('jdrs', preview.jdrs ?? []);
      } catch (err: unknown) {
        setPreviewError(getApiMessage(err, 'EP declaration not found.'));
        void setFieldValue('jdrs', [] as JdrChecklistItem[]);
      }
    },
    []
  );

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader title={title} description="Transactions → Suite File → EP Attachments Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileEpAttachmentPayload(values);
          try {
            if (isEdit && attachmentId) {
              await suitFileEpAttachmentApi.update(attachmentId, payload);
              setSuccessMessage('Suit File EP Attachment have been Inserted Successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/suit-file-ep-attachments', payload);
            const envelope = response.data as ApiEnvelope<{ attachmentId: number }>;
            setSuccessMessage(
              envelope.message || 'Suit File EP Attachment have been Inserted Successfully.'
            );
            helpers.resetForm({ values: emptySuitFileEpAttachmentForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save EP attachment.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {previewError ? (
              <div className="alert alert-warning py-2 mb-0">{previewError}</div>
            ) : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}

            <div className="row g-3 align-items-start">
              <div className="col-12 col-xl-7">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">EP Attachment</h6>
                  <div className="row g-2">
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Branch
                      </label>
                      <Field as="select" name="branchId" className="form-select form-select-sm">
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage name="branchId" component="div" className="text-danger small" />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">SF No (optional)</label>
                      <Field name="suitFileNo" className="form-control form-control-sm" />
                    </div>
                    <div className="col-6 col-md-3">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> SF EP No
                      </label>
                      <Field
                        name="epNo"
                        className="form-control form-control-sm"
                        onBlur={(event: FocusEvent<HTMLInputElement>) => {
                          void loadPreview(
                            values.branchId,
                            event.target.value,
                            values.suitFileNo,
                            setFieldValue
                          );
                        }}
                      />
                      <ErrorMessage name="epNo" component="div" className="text-danger small" />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> EP Attach Date
                      </label>
                      <Field type="date" name="epAttachDate" className="form-control form-control-sm" />
                      <ErrorMessage name="epAttachDate" component="div" className="text-danger small" />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Attach Type
                      </label>
                      <Field as="select" name="attachType" className="form-select form-select-sm">
                        {ATTACH_TYPE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage name="attachType" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">JDRs</label>
                      <div className="border rounded p-2 bg-light">
                        {values.jdrs.length === 0 ? (
                          <div className="small text-muted">
                            Enter branch and EP number to load JDR checklist.
                          </div>
                        ) : (
                          values.jdrs.map((jdr, index) => (
                            <label key={jdr.id} className="d-flex align-items-center gap-2 small mb-1">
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
                                }}
                              />
                              {jdr.name}
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel h-100">
                  <h6 className="member-receipt-panel-title">Member / Suit File / EP Info</h6>
                  <div className="row g-2">
                    <div className="col-12">
                      <label className="form-label small mb-1">Name</label>
                      <Field name="subscriberName" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Chit Reference</label>
                      <Field name="chitReference" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Address</label>
                      <Field
                        as="textarea"
                        name="memberAddress"
                        className="form-control form-control-sm"
                        rows={2}
                        readOnly
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">SF Date</label>
                      <Field type="date" name="sfDate" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">SF Amount</label>
                      <Field name="sfAmount" className="form-control form-control-sm text-end" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">EP Date</label>
                      <Field type="date" name="epDate" className="form-control form-control-sm" readOnly />
                    </div>
                    <div className="col-6">
                      <label className="form-label small mb-1">EP Claim Amount</label>
                      <Field
                        name="epClaimAmount"
                        className="form-control form-control-sm text-end"
                        readOnly
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3">
              <button
                type="submit"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
              >
                <Save size={15} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => {
                  setSuccessMessage(null);
                  setPreviewError(null);
                  resetForm({ values: emptySuitFileEpAttachmentForm() });
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                onClick={() => navigate(LIST_PATH)}
              >
                <List size={15} />
                Go To List
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}