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
import { memberApi } from '../../services/memberService';
import {
  buildMemberTransferPayload,
  emptyMemberTransferForm,
  memberTransferApi,
  recordToMemberTransferForm,
  type MemberTransferFormValues,
} from '../../services/memberTransferService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/member-transfer-entry-list';

const applyTransferorPreview = (
  preview: Record<string, unknown>,
  setFieldValue: (field: string, value: unknown) => void
) => {
  void setFieldValue('groupMemberId', String(preview.groupMemberId ?? ''));
  void setFieldValue('transferorName', (preview.transferorName as string) || '');
  void setFieldValue('enrollmentDate', preview.enrollmentDate ? String(preview.enrollmentDate).slice(0, 10) : '');
  void setFieldValue('transferorAddress', (preview.transferorAddress as string) || '');
  if (preview.branchId) {
    void setFieldValue('branchId', String(preview.branchId));
  }
};

export default function MemberTransferFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const transferId = id ? Number(id) : null;
  const isEdit = transferId !== null && !Number.isNaN(transferId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
        transfereeName: Yup.string().required('Transfer To is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<MemberTransferFormValues>(
    emptyMemberTransferForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Member Transfer Entry' : 'Member Transfer Entry';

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
    if (!isEdit || transferId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await memberTransferApi.get(transferId);
        if (!cancelled) setInitialValues(recordToMemberTransferForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load member transfer.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, transferId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadTransferorPreview = async (
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    setPreviewError(null);
    if (!groupId || !ticketNumber.trim()) return;
    try {
      const preview = await memberTransferApi.preview(Number(groupId), ticketNumber.trim());
      applyTransferorPreview(preview, setFieldValue);
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load transferor details.'));
      void setFieldValue('groupMemberId', '');
      void setFieldValue('transferorName', '');
      void setFieldValue('enrollmentDate', '');
      void setFieldValue('transferorAddress', '');
    }
  };

  const resolveTransfereeAddress = async (
    name: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const q = name.trim();
    if (!q) {
      void setFieldValue('transfereeAddress', '');
      return;
    }
    try {
      const result = await memberApi.list({ page: 1, pageSize: 5, search: q });
      const match =
        result.data.find((row) => row.memberName?.toLowerCase() === q.toLowerCase()) ??
        result.data[0];
      if (!match) {
        void setFieldValue('transfereeAddress', '');
        return;
      }
      const detail = await memberApi.get(match.memberId);
      const addresses = detail.addresses ?? [];
      const preferred =
        addresses.find((addr) => addr.addressType?.toLowerCase() === 'current') ?? addresses[0];
      const parts = [
        preferred?.addressLine1,
        preferred?.addressLine2,
        preferred?.city,
        preferred?.district,
        preferred?.state,
        preferred?.pincode,
      ].filter(Boolean);
      void setFieldValue('transfereeAddress', parts.join(', '));
    } catch {
      void setFieldValue('transfereeAddress', '');
    }
  };

  const fillNomineeFromTransferor = (
    values: MemberTransferFormValues,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    void setFieldValue('nomineeAddress', values.transferorAddress);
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
      <PageHeader title={title} description="Transactions → Members → Member Transfer Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildMemberTransferPayload(values);
          try {
            if (isEdit && transferId) {
              await memberTransferApi.update(transferId, payload);
              setSuccessMessage('Member transfer updated successfully');
              helpers.setSubmitting(false);
              return;
            }
            const response = await api.post('/member-transfers', payload);
            const envelope = response.data as ApiEnvelope<{ transferId: number }>;
            setSuccessMessage(envelope.message || 'Member Transferred successfully');
            helpers.resetForm({ values: emptyMemberTransferForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save member transfer.'));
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
                  <h6 className="member-receipt-panel-title">Member Transfer</h6>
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
                          void setFieldValue('transferorName', '');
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
                        Group &amp; Tkt <span className="text-danger">*</span>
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
                            void setFieldValue('transferorName', '');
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
                            void loadTransferorPreview(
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
                      <label className="form-label">Transfer Date</label>
                      <Field name="transferDate" type="date" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Subscriber (Transferor)</label>
                      <Field name="transferorName" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Transfer To <span className="text-danger">*</span>
                      </label>
                      <Field
                        name="transfereeName"
                        className="form-control"
                        onBlur={() =>
                          void resolveTransfereeAddress(values.transfereeName, setFieldValue)
                        }
                      />
                      <ErrorMessage
                        name="transfereeName"
                        component="div"
                        className="text-danger small"
                      />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Buss Agent</label>
                      <Field name="businessAgent" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Coll Agent</label>
                      <Field name="collectionAgent" className="form-control" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Authorized By</label>
                      <Field name="authorizedBy" className="form-control" />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Reasons</label>
                      <Field as="textarea" name="reasons" className="form-control" rows={2} />
                    </div>

                    <div className="col-12">
                      <span className="form-label d-block">Address Corr</span>
                      <div className="d-flex gap-3">
                        <label className="form-check">
                          <Field
                            type="radio"
                            name="addressCorr"
                            value="Home"
                            className="form-check-input"
                          />
                          <span className="form-check-label">Home</span>
                        </label>
                        <label className="form-check">
                          <Field
                            type="radio"
                            name="addressCorr"
                            value="Office"
                            className="form-check-input"
                          />
                          <span className="form-check-label">Office</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="member-receipt-panel mt-3">
                  <h6 className="member-receipt-panel-title">Nominee Information</h6>
                  <div className="row g-2">
                    <div className="col-12 col-sm-4">
                      <label className="form-label">Name</label>
                      <Field name="nomineeName" className="form-control" />
                    </div>
                    <div className="col-6 col-sm-3">
                      <label className="form-label">Relation</label>
                      <Field name="nomineeRelation" className="form-control" />
                    </div>
                    <div className="col-6 col-sm-2">
                      <label className="form-label">Age</label>
                      <Field name="nomineeAge" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-3 d-flex align-items-end">
                      <label className="form-check mb-2">
                        <Field
                          type="checkbox"
                          name="fillSubscriberAddress"
                          className="form-check-input"
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            void setFieldValue('fillSubscriberAddress', event.target.checked);
                            if (event.target.checked) {
                              fillNomineeFromTransferor(values, setFieldValue);
                            }
                          }}
                        />
                        <span className="form-check-label">Fill Subscriber Address</span>
                      </label>
                    </div>
                    <div className="col-6 col-sm-2">
                      <label className="form-label">Door No</label>
                      <Field name="nomineeDoorNo" className="form-control" />
                    </div>
                    <div className="col-6 col-sm-4">
                      <label className="form-label">Street</label>
                      <Field name="nomineeStreet" className="form-control" />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Address</label>
                      <Field as="textarea" name="nomineeAddress" className="form-control" rows={2} />
                    </div>
                    <div className="col-12 col-sm-4">
                      <label className="form-label">Phone</label>
                      <Field name="nomineePhone" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-4">
                      <label className="form-label">City</label>
                      <Field name="nomineeCity" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-4">
                      <label className="form-label">District</label>
                      <Field name="nomineeDistrict" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-4">
                      <label className="form-label">State</label>
                      <Field name="nomineeState" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-4">
                      <label className="form-label">Country</label>
                      <Field name="nomineeCountry" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-4">
                      <label className="form-label">Pin Code</label>
                      <Field name="nomineePincode" className="form-control" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-5">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Member Information</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Enrol On</div>
                    <div className="value is-danger">
                      {values.enrollmentDate
                        ? values.enrollmentDate.split('-').reverse().join('/')
                        : '—'}
                    </div>
                    <div className="label">Name</div>
                    <div className="value is-danger">{values.transferorName || '—'}</div>
                    <div className="label">Address</div>
                    <div className="value">{values.transferorAddress || '—'}</div>
                  </div>
                </div>

                <div className="member-receipt-panel mt-3">
                  <h6 className="member-receipt-panel-title">Transferee Information</h6>
                  <div className="member-receipt-summary">
                    <div className="label">Name</div>
                    <div className="value is-danger">{values.transfereeName || '—'}</div>
                    <div className="label">Address</div>
                    <div className="value is-danger">{values.transfereeAddress || '—'}</div>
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
                  resetForm({ values: emptyMemberTransferForm() });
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