import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Pencil, Save, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { guarantorApi, type GuarantorListRecord } from '../../services/guarantorService';
import {
  buildSuretyFormSubmissionPayload,
  emptySuretyFormSubmissionForm,
  recordToSuretyFormSubmissionForm,
  suretyFormSubmissionApi,
  type SuretyFormSubmissionFormValues,
} from '../../services/suretyFormSubmissionService';
import type { SuretyGuarantorLine } from '../../services/suretyFormIssueService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/guarantors/surety-forms-submission-entry-list';

export default function SuretyFormSubmissionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const submissionId = id ? Number(id) : null;
  const isEdit = submissionId !== null && !Number.isNaN(submissionId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Chit number is required'),
        submissionDate: Yup.string().required('Submission date is required'),
        guarantors: Yup.array().min(1, 'Add at least one guarantor'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuretyFormSubmissionFormValues>(
    emptySuretyFormSubmissionForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [guarantorHits, setGuarantorHits] = useState<GuarantorListRecord[]>([]);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit
    ? 'Edit P.S. Surety Form Submission'
    : 'P.S. Surety Form Submission Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || submissionId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suretyFormSubmissionApi.get(submissionId);
        if (!cancelled) setInitialValues(recordToSuretyFormSubmissionForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load submission.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, submissionId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: unknown) => void,
    replaceGuarantors: boolean
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    try {
      const preview = await suretyFormSubmissionApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      void setFieldValue('prizedSubscriber', (preview.prizedSubscriber as string) || '');
      void setFieldValue('issueDate', (preview.issueDate as string) || '');
      if (replaceGuarantors && Array.isArray(preview.guarantors)) {
        void setFieldValue('guarantors', preview.guarantors as SuretyGuarantorLine[]);
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load submission preview.'));
      void setFieldValue('prizedSubscriber', '');
      void setFieldValue('issueDate', '');
    }
  };

  const searchGuarantors = async (search: string) => {
    if (!search.trim()) {
      setGuarantorHits([]);
      return;
    }
    try {
      const result = await guarantorApi.list({ search: search.trim(), page: 1, pageSize: 15 });
      setGuarantorHits(result.data ?? []);
    } catch {
      setGuarantorHits([]);
    }
  };

  const addGuarantorLine = (
    values: SuretyFormSubmissionFormValues,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const name = values.guarantorName.trim();
    if (!name) return;
    const line: SuretyGuarantorLine = {
      guarantorId: values.guarantorId ? Number(values.guarantorId) : null,
      guarantorName: name,
      verifiedDate: values.verifiedDate || null,
      sortOrder: values.guarantors.length + 1,
    };
    const next = [...values.guarantors];
    if (editIndex !== null && editIndex >= 0 && editIndex < next.length) {
      next[editIndex] = { ...next[editIndex], ...line };
      setEditIndex(null);
    } else {
      next.push(line);
    }
    void setFieldValue('guarantors', next);
    void setFieldValue('guarantorId', '');
    void setFieldValue('guarantorName', '');
    void setFieldValue('verifiedDate', '');
    setGuarantorHits([]);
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
      <PageHeader
        title={title}
        description="Transactions → Guarantors → Surety Forms Submission Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuretyFormSubmissionPayload(values);
          try {
            if (isEdit && submissionId) {
              await suretyFormSubmissionApi.update(submissionId, payload);
              setSuccessMessage('Surety form submission updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/surety-form-submissions', payload);
            const envelope = response.data as ApiEnvelope<unknown>;
            setSuccessMessage(envelope.message || 'Guarantor added successfully.');
            helpers.resetForm({ values: emptySuretyFormSubmissionForm() });
            setEditIndex(null);
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save submission.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}
            {previewError ? (
              <div className="alert alert-warning py-2 mb-0">{previewError}</div>
            ) : null}

            <div className="member-receipt-panel">
              <h6 className="member-receipt-panel-title">P.S. Surety Form Submission</h6>
              <div className="row g-2">
                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Branch <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="branchId"
                    className="form-select"
                    disabled={isEdit}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      void setFieldValue('branchId', event.target.value);
                      void setFieldValue('groupId', '');
                      void setFieldValue('ticketNumber', '');
                    }}
                  >
                    <option value="">Select</option>
                    {branches.map((branch) => (
                      <option key={branch.branchID} value={String(branch.branchID)}>
                        {branch.branchName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="branchId" component="div" className="text-danger small" />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Group <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="groupId"
                    className="form-select"
                    disabled={isEdit}
                  >
                    <option value="">Select group</option>
                    {groupsForBranch(values.branchId).map((group) => (
                      <option key={group.groupId} value={String(group.groupId)}>
                        {group.groupCode || group.groupName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="groupId" component="div" className="text-danger small" />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Chit No <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="ticketNumber"
                    className="form-control"
                    disabled={isEdit}
                    onBlur={() =>
                      void loadPreview(
                        values.branchId,
                        values.groupId,
                        values.ticketNumber,
                        setFieldValue,
                        !isEdit
                      )
                    }
                  />
                  <ErrorMessage name="ticketNumber" component="div" className="text-danger small" />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">Prized Subscriber</label>
                  <Field name="prizedSubscriber" className="form-control" readOnly />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">Issue Date</label>
                  <Field name="issueDate" type="date" className="form-control" readOnly />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">
                    Submission Date <span className="text-danger">*</span>
                  </label>
                  <Field name="submissionDate" type="date" className="form-control" />
                  <ErrorMessage
                    name="submissionDate"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">Approval Date</label>
                  <Field name="approvalDate" type="date" className="form-control" />
                </div>
              </div>
            </div>

            <div className="member-receipt-panel mt-3">
              <h6 className="member-receipt-panel-title">Guarantors Selection</h6>
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-5">
                  <label className="form-label">Guarantor</label>
                  <Field
                    name="guarantorName"
                    className="form-control"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      void setFieldValue('guarantorName', event.target.value);
                      void searchGuarantors(event.target.value);
                    }}
                  />
                  {guarantorHits.length ? (
                    <div className="list-group mt-1 shadow-sm">
                      {guarantorHits.map((hit) => (
                        <button
                          key={hit.guarantorId}
                          type="button"
                          className="list-group-item list-group-item-action py-1 small"
                          onClick={() => {
                            void setFieldValue('guarantorId', String(hit.guarantorId));
                            void setFieldValue('guarantorName', hit.guarantorName || '');
                            setGuarantorHits([]);
                          }}
                        >
                          {hit.guarantorName}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="col-12 col-md-3">
                  <label className="form-label">Verify Date</label>
                  <Field name="verifiedDate" type="date" className="form-control" />
                </div>
                <div className="col-12 col-md-4 d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => addGuarantorLine(values, setFieldValue)}
                  >
                    Add Surety
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setEditIndex(null);
                      void setFieldValue('guarantorId', '');
                      void setFieldValue('guarantorName', '');
                      void setFieldValue('verifiedDate', '');
                      setGuarantorHits([]);
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <ErrorMessage name="guarantors" component="div" className="text-danger small mt-2" />

              <h6 className="member-receipt-panel-title mt-3 mb-2">Guarantors Information</h6>
              <div className="table-responsive">
                <table className="table table-sm table-bordered align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Guarantor</th>
                      <th>Verified Date</th>
                      <th style={{ width: 120 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!values.guarantors.length ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-3">
                          No guarantors added.
                        </td>
                      </tr>
                    ) : (
                      values.guarantors.map((row, index) => (
                        <tr key={`${row.guarantorName}-${index}`}>
                          <td>{index + 1}</td>
                          <td>{row.guarantorName}</td>
                          <td>{row.verifiedDate || '—'}</td>
                          <td>
                            <div className="d-flex gap-1">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => {
                                  setEditIndex(index);
                                  void setFieldValue(
                                    'guarantorId',
                                    row.guarantorId ? String(row.guarantorId) : ''
                                  );
                                  void setFieldValue('guarantorName', row.guarantorName);
                                  void setFieldValue('verifiedDate', row.verifiedDate || '');
                                }}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => {
                                  const next = values.guarantors.filter((_, i) => i !== index);
                                  void setFieldValue('guarantors', next);
                                  if (editIndex === index) setEditIndex(null);
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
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
                disabled={isSubmitting || (!dirty && !successMessage)}
                onClick={() => {
                  setSuccessMessage(null);
                  setPreviewError(null);
                  setEditIndex(null);
                  resetForm({ values: emptySuretyFormSubmissionForm() });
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