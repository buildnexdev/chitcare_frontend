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
import {
  buildChitPledgePayload,
  chitPledgeApi,
  emptyChitPledgeForm,
  recordToChitPledgeForm,
  type ChitPledgeFormValues,
  type ChitPledgeLine,
} from '../../services/chitPledgeService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/guarantors/chit-pledge-information-entry-list';

const formatMoney = (value: number | null | undefined) =>
  value != null && Number.isFinite(value) ? value.toLocaleString('en-IN') : '—';

export default function ChitPledgeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const pledgeId = id ? Number(id) : null;
  const isEdit = pledgeId !== null && !Number.isNaN(pledgeId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Chit number is required'),
        subscriberName: Yup.string().required('Subscriber is required'),
        pledgeDate: Yup.string().required('Pledge date is required'),
        pledgeType: Yup.string().required('Pledge type is required'),
        lines: Yup.array().min(1, 'Add at least one pledge'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<ChitPledgeFormValues>(emptyChitPledgeForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [holderPreviewError, setHolderPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Chit Pledge Information' : 'Chit Pledge Information Entry';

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
    if (!isEdit || pledgeId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await chitPledgeApi.get(pledgeId);
        if (!cancelled) setInitialValues(recordToChitPledgeForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load chit pledge.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, pledgeId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadSubscriberPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    try {
      const preview = await chitPledgeApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      void setFieldValue('subscriberName', (preview.subscriberName as string) || '');
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load subscriber.'));
      void setFieldValue('subscriberName', '');
    }
  };

  const resolveHolderName = async (values: ChitPledgeFormValues) => {
    const ticket = values.holderTicket.trim();
    if (!ticket) return values.holderSubscriberName.trim();
    const groupId = values.holderGroupId ? Number(values.holderGroupId) : undefined;
    const groupCode = values.holderGroupCode.trim() || undefined;
    if (!groupId && !groupCode) return values.holderSubscriberName.trim();
    try {
      setHolderPreviewError(null);
      const preview = await chitPledgeApi.previewHolder({
        groupId,
        groupCode,
        ticketNumber: ticket,
      });
      return (preview.holderName as string) || values.holderSubscriberName.trim();
    } catch (err: unknown) {
      setHolderPreviewError(getApiMessage(err, 'Unable to resolve pledge holder.'));
      return values.holderSubscriberName.trim();
    }
  };

  const addPledgeLine = async (
    values: ChitPledgeFormValues,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const holderName = await resolveHolderName(values);
    if (!holderName) return;
    const pledgeValue = values.linePledgeValue.trim()
      ? Number(values.linePledgeValue)
      : null;
    const line: ChitPledgeLine = {
      pledgeDate: values.pledgeDate || null,
      holderName,
      holderGroupId: values.holderGroupId ? Number(values.holderGroupId) : null,
      holderGroupCode: values.holderGroupCode.trim() || null,
      holderTicket: values.holderTicket.trim() || null,
      detail: values.lineDetail.trim() || null,
      pledgeValue: pledgeValue != null && Number.isFinite(pledgeValue) ? pledgeValue : null,
      pledgeType: values.pledgeType || 'Chit',
      sortOrder: values.lines.length + 1,
    };
    const next = [...values.lines];
    if (editIndex !== null && editIndex >= 0 && editIndex < next.length) {
      next[editIndex] = { ...next[editIndex], ...line };
      setEditIndex(null);
    } else {
      next.push(line);
    }
    void setFieldValue('lines', next);
    void setFieldValue('holderSubscriberName', '');
    void setFieldValue('holderGroupId', '');
    void setFieldValue('holderGroupCode', '');
    void setFieldValue('holderTicket', '');
    void setFieldValue('lineDetail', '');
    void setFieldValue('linePledgeValue', '');
    setHolderPreviewError(null);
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
        description="Transactions → Guarantors → Chit Pledge Information Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildChitPledgePayload(values);
          try {
            if (isEdit && pledgeId) {
              await chitPledgeApi.update(pledgeId, payload);
              setSuccessMessage('Chit pledge updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/chit-pledges', payload);
            const envelope = response.data as ApiEnvelope<unknown>;
            setSuccessMessage(envelope.message || 'Chit Pledge added successfully.');
            helpers.resetForm({ values: emptyChitPledgeForm() });
            setEditIndex(null);
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save chit pledge.'));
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
            {holderPreviewError ? (
              <div className="alert alert-warning py-2 mb-0">{holderPreviewError}</div>
            ) : null}

            <div className="member-receipt-panel">
              <h6 className="member-receipt-panel-title">Subscriber Selection</h6>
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
                    Pledge Date <span className="text-danger">*</span>
                  </label>
                  <Field name="pledgeDate" type="date" className="form-control" />
                  <ErrorMessage name="pledgeDate" component="div" className="text-danger small" />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Pledge Type <span className="text-danger">*</span>
                  </label>
                  <Field as="select" name="pledgeType" className="form-select">
                    <option value="Chit">Chit</option>
                  </Field>
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Chit Reference — Group <span className="text-danger">*</span>
                  </label>
                  <Field as="select" name="groupId" className="form-select" disabled={isEdit}>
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
                      void loadSubscriberPreview(
                        values.branchId,
                        values.groupId,
                        values.ticketNumber,
                        setFieldValue
                      )
                    }
                  />
                  <ErrorMessage name="ticketNumber" component="div" className="text-danger small" />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Subscriber <span className="text-danger">*</span>
                  </label>
                  <Field name="subscriberName" className="form-control" />
                  <ErrorMessage name="subscriberName" component="div" className="text-danger small" />
                </div>
              </div>
            </div>

            <div className="member-receipt-panel mt-3">
              <h6 className="member-receipt-panel-title">Pledge Selection</h6>
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-3">
                  <label className="form-label">Subscriber</label>
                  <Field name="holderSubscriberName" className="form-control" />
                </div>
                <div className="col-12 col-md-3">
                  <label className="form-label">Group (list)</label>
                  <Field as="select" name="holderGroupId" className="form-select">
                    <option value="">Select</option>
                    {allGroups.map((group) => (
                      <option key={group.groupId} value={String(group.groupId)}>
                        {group.groupCode || group.groupName}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-12 col-md-2">
                  <label className="form-label">Group Code</label>
                  <Field name="holderGroupCode" className="form-control" placeholder="Code" />
                </div>
                <div className="col-12 col-md-2">
                  <label className="form-label">Chit No</label>
                  <Field name="holderTicket" className="form-control" />
                </div>
                <div className="col-12 col-md-2">
                  <label className="form-label">Pledge Value</label>
                  <Field name="linePledgeValue" type="number" className="form-control" min={0} />
                </div>
                <div className="col-12 col-md-8">
                  <label className="form-label">Detail</label>
                  <Field name="lineDetail" className="form-control" />
                </div>
                <div className="col-12 col-md-4 d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => void addPledgeLine(values, setFieldValue)}
                  >
                    Add Pledge
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setEditIndex(null);
                      void setFieldValue('holderSubscriberName', '');
                      void setFieldValue('holderGroupId', '');
                      void setFieldValue('holderGroupCode', '');
                      void setFieldValue('holderTicket', '');
                      void setFieldValue('lineDetail', '');
                      void setFieldValue('linePledgeValue', '');
                      setHolderPreviewError(null);
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <ErrorMessage name="lines" component="div" className="text-danger small mt-2" />
            </div>

            <div className="member-receipt-panel mt-3">
              <h6 className="member-receipt-panel-title mb-2">Pledge Information</h6>
              <div className="table-responsive">
                <table className="table table-sm table-bordered align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Pledge Date</th>
                      <th>Holder Name</th>
                      <th>Detail</th>
                      <th>Pledge Value</th>
                      <th>Pledge Type</th>
                      <th style={{ width: 120 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!values.lines.length ? (
                      <tr>
                        <td colSpan={7} className="text-center text-muted py-3">
                          No pledges added.
                        </td>
                      </tr>
                    ) : (
                      values.lines.map((row, index) => (
                        <tr key={`${row.holderName}-${index}`}>
                          <td>{index + 1}</td>
                          <td>{row.pledgeDate || '—'}</td>
                          <td>{row.holderName}</td>
                          <td>{row.detail || '—'}</td>
                          <td>{formatMoney(row.pledgeValue)}</td>
                          <td>{row.pledgeType || 'Chit'}</td>
                          <td>
                            <div className="d-flex gap-1">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => {
                                  setEditIndex(index);
                                  void setFieldValue('holderSubscriberName', row.holderName);
                                  void setFieldValue(
                                    'holderGroupId',
                                    row.holderGroupId ? String(row.holderGroupId) : ''
                                  );
                                  void setFieldValue('holderGroupCode', row.holderGroupCode || '');
                                  void setFieldValue('holderTicket', row.holderTicket || '');
                                  void setFieldValue('lineDetail', row.detail || '');
                                  void setFieldValue(
                                    'linePledgeValue',
                                    row.pledgeValue != null ? String(row.pledgeValue) : ''
                                  );
                                }}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => {
                                  const next = values.lines.filter((_, i) => i !== index);
                                  void setFieldValue('lines', next);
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
                  setHolderPreviewError(null);
                  setEditIndex(null);
                  resetForm({ values: emptyChitPledgeForm() });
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