import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import api from '../../services/apiClient';
import { getApiMessage, type ApiEnvelope } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  buildReallotmentPayload,
  emptyReallotmentForm,
  reallotmentApi,
  recordToReallotmentForm,
  type ReallotmentFormValues,
} from '../../services/reallotmentService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/re-allotment-entry-list';

const money = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
};

const formatDisplayDate = (value: string) =>
  value ? value.split('-').reverse().join('/') : '—';

const applyReallotmentPreview = (
  preview: Record<string, unknown>,
  setFieldValue: (field: string, value: unknown) => void
) => {
  void setFieldValue('groupMemberId', String(preview.groupMemberId ?? ''));
  void setFieldValue('subscriberName', (preview.subscriberName as string) || '');
  void setFieldValue('enrollmentDate', preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '');
  void setFieldValue('memberAddress', (preview.memberAddress as string) || '');
  void setFieldValue('removedDate', preview.removedDate ? String(preview.removedDate).slice(0, 10) : '');
  void setFieldValue('removalId', preview.removalId ? String(preview.removalId) : '');
  void setFieldValue('removalAuthorizedBy', (preview.removalAuthorizedBy as string) || '');
  void setFieldValue('removalReasons', (preview.removalReasons as string) || '');
  void setFieldValue('removalSubscriptionAmount', String(preview.removalSubscriptionAmount ?? 0));
  void setFieldValue('removalCharges', String(preview.removalCharges ?? 0));
  void setFieldValue('removalBoc', String(preview.removalBoc ?? 0));
  void setFieldValue('removalNetPayable', String(preview.removalNetPayable ?? 0));
  void setFieldValue('runningInstallment', (preview.runningInstallment as string) || '');
  void setFieldValue('subPayable', String(preview.subPayable ?? 0));
  void setFieldValue('paidAmount', String(preview.paidAmount ?? 0));
  void setFieldValue('balancePayable', String(preview.balancePayable ?? 0));
  void setFieldValue('prevOtherCharges', String(preview.prevOtherCharges ?? 0));
  void setFieldValue('netPayable', String(preview.netPayable ?? 0));
  void setFieldValue('paidUpTo', (preview.paidUpTo as string) || '');
  void setFieldValue('memberStatus', (preview.memberStatus as string) || '');
  if (preview.branchId) {
    void setFieldValue('branchId', String(preview.branchId));
  }
};

export default function ReallotmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reallotmentId = id ? Number(id) : null;
  const isEdit = reallotmentId !== null && !Number.isNaN(reallotmentId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
        reallotmentDate: Yup.string().required('Reallotment date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<ReallotmentFormValues>(emptyReallotmentForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Re-Allotment Entry' : 'Re-Allotment Entry';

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
    if (!isEdit || reallotmentId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await reallotmentApi.get(reallotmentId);
        if (!cancelled) setInitialValues(recordToReallotmentForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load re-allotment.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, reallotmentId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    try {
      const preview = await reallotmentApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      applyReallotmentPreview(preview, setFieldValue);
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load removal details.'));
      void setFieldValue('groupMemberId', '');
      void setFieldValue('subscriberName', '');
      void setFieldValue('enrollmentDate', '');
      void setFieldValue('memberAddress', '');
      void setFieldValue('removedDate', '');
      void setFieldValue('removalId', '');
      void setFieldValue('removalAuthorizedBy', '');
      void setFieldValue('removalReasons', '');
      void setFieldValue('runningInstallment', '');
      void setFieldValue('subPayable', '0');
      void setFieldValue('paidAmount', '0');
      void setFieldValue('balancePayable', '0');
      void setFieldValue('prevOtherCharges', '0');
      void setFieldValue('netPayable', '0');
      void setFieldValue('paidUpTo', '');
      void setFieldValue('memberStatus', '');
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
      <PageHeader title={title} description="Transactions → Members → Re-Allotment Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildReallotmentPayload(values);
          try {
            if (isEdit && reallotmentId) {
              await reallotmentApi.update(reallotmentId, payload);
              setSuccessMessage('Re-allotment updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/reallotments', payload);
            const envelope = response.data as ApiEnvelope<{ reallotmentId: number }>;
            setSuccessMessage(
              envelope.message || 'Subscriber is re-allotted successfully.'
            );
            helpers.resetForm({ values: emptyReallotmentForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save re-allotment.'));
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

            <div className="row g-3 align-items-start">
              <div className="col-12 col-xl-7">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Re-Allotment</h6>
                  <div className="row g-2">
                    <div className="col-12 col-sm-6">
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
                          void setFieldValue('subscriberName', '');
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

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Group &amp; Ticket <span className="text-danger">*</span>
                      </label>
                      <div className="d-flex gap-2">
                        <Field
                          as="select"
                          name="groupId"
                          className="form-select"
                          disabled={isEdit || !values.branchId}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('groupId', event.target.value);
                            void setFieldValue('ticketNumber', '');
                            void setFieldValue('subscriberName', '');
                          }}
                        >
                          <option value="">Group</option>
                          {groupsForBranch(values.branchId).map((group) => (
                            <option key={group.groupId} value={String(group.groupId)}>
                              {group.groupCode || group.groupName}
                            </option>
                          ))}
                        </Field>
                        <Field
                          name="ticketNumber"
                          className="form-control"
                          placeholder="Ticket"
                          disabled={isEdit}
                          onBlur={() =>
                            void loadPreview(
                              values.branchId,
                              values.groupId,
                              values.ticketNumber,
                              setFieldValue
                            )
                          }
                        />
                      </div>
                      <ErrorMessage name="groupId" component="div" className="text-danger small" />
                      <ErrorMessage
                        name="ticketNumber"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Subscriber</label>
                      <Field name="subscriberName" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Reallotment Date <span className="text-danger">*</span>
                      </label>
                      <Field name="reallotmentDate" type="date" className="form-control" />
                      <ErrorMessage
                        name="reallotmentDate"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Authorized By</label>
                      <Field name="authorizedBy" className="form-control" />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Remarks</label>
                      <Field as="textarea" name="remarks" className="form-control" rows={3} />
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
                    disabled={isSubmitting || (!dirty && !successMessage)}
                    onClick={() => {
                      setSuccessMessage(null);
                      setPreviewError(null);
                      resetForm({ values: emptyReallotmentForm() });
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
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Member Information</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Enrol On</div>
                    <div className="value is-danger">
                      {values.enrollmentDate ? formatDisplayDate(values.enrollmentDate) : '—'}
                    </div>
                    <div className="label">Name</div>
                    <div className="value is-danger">{values.subscriberName || '—'}</div>
                    <div className="label">Address</div>
                    <div className="value is-danger">{values.memberAddress || '—'}</div>
                  </div>
                </div>

                <div className="member-receipt-panel mt-3">
                  <h6 className="member-receipt-panel-title">Removal Details</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Removed On</div>
                    <div className="value is-danger">
                      {values.removedDate ? formatDisplayDate(values.removedDate) : '—'}
                    </div>
                    <div className="label">Authorized By</div>
                    <div className="value is-danger">{values.removalAuthorizedBy || '—'}</div>
                    <div className="label">Reasons</div>
                    <div className="value is-danger">{values.removalReasons || '—'}</div>
                    <div className="label">Subscription</div>
                    <div className="value is-danger">{money(values.removalSubscriptionAmount)}</div>
                    <div className="label">Net Payable</div>
                    <div className="value is-danger">{money(values.removalNetPayable)}</div>
                  </div>
                </div>

                <div className="member-receipt-panel mt-3">
                  <h6 className="member-receipt-panel-title">Member Status</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Paid Up To</div>
                    <div className="value is-danger">{values.paidUpTo || '—'}</div>
                    <div className="label">Running Inst.</div>
                    <div className="value is-danger">{values.runningInstallment || '—'}</div>
                    <div className="label">Sub. Payable</div>
                    <div className="value is-danger">{money(values.subPayable)}</div>
                    <div className="label">Paid Amount</div>
                    <div className="value is-danger">{money(values.paidAmount)}</div>
                    <div className="label">Balance Payable</div>
                    <div className="value is-danger">{money(values.balancePayable)}</div>
                    <div className="label">Prev. Other Charges</div>
                    <div className="value is-danger">{money(values.prevOtherCharges)}</div>
                    <div className="label">Net Payable</div>
                    <div className="value is-danger">{money(values.netPayable)}</div>
                    <div className="label">Status</div>
                    <div className="value is-danger">{values.memberStatus || '—'}</div>
                  </div>
                </div>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}