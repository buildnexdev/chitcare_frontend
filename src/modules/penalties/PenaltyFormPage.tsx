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
  buildPenaltyPayload,
  emptyPenaltyForm,
  penaltyApi,
  recordToPenaltyForm,
  sumChargeFields,
  type PenaltyFormValues,
} from '../../services/penaltyService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/penalties-entry-list';

const money = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
};

const applyPreview = (
  preview: Record<string, unknown>,
  setFieldValue: (field: string, value: unknown) => void
) => {
  void setFieldValue('groupMemberId', String(preview.groupMemberId ?? ''));
  void setFieldValue('memberName', (preview.memberName as string) || '');
  void setFieldValue('memberAddress', (preview.memberAddress as string) || '');
  void setFieldValue('enrollmentDate', (preview.enrollmentDate as string) || '');
  void setFieldValue('previousCharges', String(preview.previousCharges ?? 0));
};

export default function PenaltyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const penaltyId = id ? Number(id) : null;
  const isEdit = penaltyId !== null && !Number.isNaN(penaltyId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
        transactionDate: Yup.string().required('Transaction date is required'),
        bankCharge: Yup.string(),
        prlAmount: Yup.string(),
        othersAmount: Yup.string(),
        ucplAmount: Yup.string(),
        mrclAmount: Yup.string(),
        totalAmount: Yup.string(),
      }).test('charges-total', 'Total amount must be greater than zero', function (values) {
        if (!values || sumChargeFields(values as PenaltyFormValues) > 0) return true;
        return this.createError({
          path: 'totalAmount',
          message: 'Total amount must be greater than zero',
        });
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<PenaltyFormValues>(emptyPenaltyForm());
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Penalties Entry' : 'Penalties Entry';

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
    if (!isEdit || penaltyId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await penaltyApi.get(penaltyId);
        if (!cancelled) setInitialValues(recordToPenaltyForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load penalty.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, penaltyId]);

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
      const preview = await penaltyApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      applyPreview(preview, setFieldValue);
      if (!isEdit) {
        const next = await penaltyApi.nextNumber(Number(branchId), 'PNLT');
        void setFieldValue('paymentSeries', next.paymentSeries || 'PNLT');
        void setFieldValue('paymentNo', String(next.paymentNo));
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load member details.'));
      void setFieldValue('memberName', '');
      void setFieldValue('memberAddress', '');
      void setFieldValue('enrollmentDate', '');
      void setFieldValue('previousCharges', '0');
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
      <PageHeader title={title} description="Transactions → Members → Penalties Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildPenaltyPayload(values);
          try {
            if (isEdit && penaltyId) {
              await penaltyApi.update(penaltyId, payload);
              setSuccessMessage('Penalty updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/penalties', payload);
            const envelope = response.data as ApiEnvelope<{ penaltyId: number }>;
            setSuccessMessage(
              envelope.message || 'Member penalties are inserted successfully'
            );
            helpers.resetForm({ values: emptyPenaltyForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save penalty.'));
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
                    <h6 className="member-receipt-panel-title">Penalty Details</h6>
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
                            void setFieldValue('memberName', '');
                          }}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="branchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label">
                          Group &amp; Tkt <span className="text-danger">*</span>
                        </label>
                        <div className="d-flex gap-2">
                          <Field
                            as="select"
                            name="groupId"
                            className="form-select"
                            disabled={isEdit}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              void setFieldValue('groupId', event.target.value);
                              void setFieldValue('ticketNumber', '');
                              void setFieldValue('memberName', '');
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
                            style={{ maxWidth: 90 }}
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

                      <div className="col-12 col-sm-6">
                        <label className="form-label">
                          Date of Transaction <span className="text-danger">*</span>
                        </label>
                        <Field name="transactionDate" type="date" className="form-control" />
                        <ErrorMessage
                          name="transactionDate"
                          component="div"
                          className="text-danger small"
                        />
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label">Member</label>
                        <Field name="memberName" className="form-control" readOnly />
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label">Series &amp; No</label>
                        <div className="d-flex gap-2">
                          <Field
                            name="paymentSeries"
                            className="form-control"
                            style={{ maxWidth: 100 }}
                            readOnly={isEdit}
                          />
                          <Field
                            name="paymentNo"
                            className="form-control"
                            style={{ maxWidth: 90 }}
                            readOnly={isEdit}
                          />
                        </div>
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label">Notice Type</label>
                        <Field name="noticeType" className="form-control" />
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label">Notice Date</label>
                        <Field name="noticeDate" type="date" className="form-control" />
                      </div>
                    </div>

                    <h6 className="member-receipt-panel-title mt-3 mb-2">Charges</h6>
                    <div className="table-responsive">
                      <table className="table table-sm table-bordered align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Bank Charge</th>
                            <th>PRL</th>
                            <th>Others</th>
                            <th>UCPL</th>
                            <th>MRCL</th>
                            <th className="text-end">TOTAL</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>
                              <Field name="bankCharge" className="form-control form-control-sm" />
                            </td>
                            <td>
                              <Field name="prlAmount" className="form-control form-control-sm" />
                            </td>
                            <td>
                              <Field name="othersAmount" className="form-control form-control-sm" />
                            </td>
                            <td>
                              <Field name="ucplAmount" className="form-control form-control-sm" />
                            </td>
                            <td>
                              <Field name="mrclAmount" className="form-control form-control-sm" />
                            </td>
                            <td className="text-end fw-semibold">
                              {money(sumChargeFields(values))}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <ErrorMessage
                      name="totalAmount"
                      component="div"
                      className="text-danger small mt-1"
                    />
                  </div>
                </div>

                <div className="col-12 col-xl-5">
                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Member Information</h6>
                    <div className="member-receipt-summary">
                      <div className="label">Name</div>
                      <div className="value is-danger">{values.memberName || '—'}</div>
                      <div className="label">Address</div>
                      <div className="value is-danger">{values.memberAddress || '—'}</div>
                      <div className="label">Enrollment On</div>
                      <div className="value is-danger">{values.enrollmentDate || '—'}</div>
                      <div className="label">Previous Charges</div>
                      <div className="value is-danger">{money(values.previousCharges)}</div>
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
                  disabled={isSubmitting || (!dirty && !successMessage)}
                  onClick={() => {
                    setSuccessMessage(null);
                    setPreviewError(null);
                    resetForm({ values: emptyPenaltyForm() });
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