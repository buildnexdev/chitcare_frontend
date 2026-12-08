import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FocusEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildSuitFileEpClosingPayload,
  emptySuitFileEpClosingForm,
  recordToSuitFileEpClosingForm,
  suitFileEpClosingApi,
  type SuitFileEpClosingFormValues,
} from '../../services/suitFileEpClosingService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/ep-closing-entry-list';

const money = (value: string | number) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function SuitFileEpClosingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const closingId = id ? Number(id) : null;
  const isEdit = closingId !== null && !Number.isNaN(closingId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        epNo: Yup.string().required('SF EP No is required'),
        closingDate: Yup.string().required('Closing date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileEpClosingFormValues>(
    emptySuitFileEpClosingForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit SF EP Closing Entry' : 'SF EP Closing Entry';

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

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
        if (!cancelled) setInitialValues(recordToSuitFileEpClosingForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load EP closing.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, closingId]);

  const loadPreview = async (
    branchId: string,
    epNo: string,
    setFieldValue: (field: string, value: string) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !epNo.trim()) return;
    try {
      const preview = await suitFileEpClosingApi.preview(Number(branchId), epNo.trim());
      void setFieldValue('suitFileId', preview.suitFileId != null ? String(preview.suitFileId) : '');
      void setFieldValue('suitFileNo', preview.suitFileNo ?? '');
      void setFieldValue('epNo', preview.epNo || epNo.trim());
      void setFieldValue('subscriberName', preview.subscriberName ?? '');
      void setFieldValue('memberAddress', preview.memberAddress ?? '');
      void setFieldValue('chitReference', preview.chitReference ?? '');
      void setFieldValue('sfDate', preview.sfDate ?? '');
      void setFieldValue('sfAmount', String(preview.sfAmount ?? 0));
      void setFieldValue('epDate', preview.epDate ?? '');
      void setFieldValue('epClaimAmount', String(preview.epClaimAmount ?? 0));
      void setFieldValue('paidAmount', String(preview.paidAmount ?? 0));
      void setFieldValue('balance', String(preview.balance ?? 0));
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'EP not found for this branch.'));
    }
  };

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
      <PageHeader title={title} description="Transactions → Suite Files → EP Closing Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileEpClosingPayload(values);
          try {
            if (isEdit && closingId) {
              await suitFileEpClosingApi.update(closingId, payload);
            } else {
              await suitFileEpClosingApi.create(payload);
              helpers.resetForm({ values: emptySuitFileEpClosingForm() });
            }
            setSuccessMessage('EP Closing Details are entered successfully.');
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save EP closing.'));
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
              <div className="col-12 col-xl-6">
                <div className="member-receipt-panel mb-3">
                  <h6 className="member-receipt-panel-title">Suit File EP Closing</h6>
                  <div className="row g-2">
                    <div className="col-12">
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
                    <div className="col-12">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> SF EP No
                      </label>
                      <Field
                        name="epNo"
                        className="form-control form-control-sm"
                        onBlur={(event: FocusEvent<HTMLInputElement>) => {
                          void loadPreview(values.branchId, event.target.value, setFieldValue);
                        }}
                      />
                      <ErrorMessage name="epNo" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">
                        <span className="text-danger">*</span> Closing Date
                      </label>
                      <Field type="date" name="closingDate" className="form-control form-control-sm" />
                      <ErrorMessage
                        name="closingDate"
                        component="div"
                        className="text-danger small"
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small mb-1">Sub. Seq. Filing</label>
                      <Field
                        type="date"
                        name="subSeqFilingDate"
                        className="form-control form-control-sm"
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small mb-1">Remarks</label>
                      <Field
                        as="textarea"
                        name="remarks"
                        className="form-control form-control-sm"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-6">
                <div className="member-receipt-panel mb-3">
                  <h6 className="member-receipt-panel-title">Member Information</h6>
                  <div className="row g-2 mb-2">
                    <div className="col-12">
                      <div className="small text-muted">Name</div>
                      <div className="fw-semibold">{values.subscriberName || '—'}</div>
                    </div>
                    <div className="col-12">
                      <div className="small text-muted">Address</div>
                      <div>{values.memberAddress || '—'}</div>
                    </div>
                  </div>

                  <h6 className="member-receipt-panel-title">Suit File Information</h6>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <div className="small text-muted">Chit Reference</div>
                      <div>{values.chitReference || '—'}</div>
                    </div>
                    <div className="col-6">
                      <div className="small text-muted">Suit File No.</div>
                      <div>{values.suitFileNo || '—'}</div>
                    </div>
                    <div className="col-6">
                      <div className="small text-muted">Suit File Date</div>
                      <div>{values.sfDate || '—'}</div>
                    </div>
                    <div className="col-6">
                      <div className="small text-muted">Suit File Amount</div>
                      <div>{money(values.sfAmount)}</div>
                    </div>
                  </div>

                  <h6 className="member-receipt-panel-title">Decree Information</h6>
                  <div className="row g-2">
                    <div className="col-6">
                      <div className="small text-muted">EP Date</div>
                      <div>{values.epDate || '—'}</div>
                    </div>
                    <div className="col-6">
                      <div className="small text-muted">EP No</div>
                      <div>{values.epNo || '—'}</div>
                    </div>
                    <div className="col-4">
                      <div className="small text-muted">EP Claim Amount</div>
                      <div className="text-danger fw-semibold text-end">
                        {money(values.epClaimAmount)}
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="small text-muted">Paid Amount</div>
                      <div className="text-danger fw-semibold text-end">
                        {money(values.paidAmount)}
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="small text-muted">Balance</div>
                      <div className="text-danger fw-semibold text-end">
                        {money(values.balance)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3 justify-content-center">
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
                onClick={() => {
                  resetForm({ values: emptySuitFileEpClosingForm() });
                  setSuccessMessage(null);
                  setPreviewError(null);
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
