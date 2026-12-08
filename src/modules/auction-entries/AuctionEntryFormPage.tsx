import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  applyAuctionCalcToForm,
  auctionEntryApi,
  buildAuctionPayload,
  emptyAuctionEntryForm,
  recordToAuctionForm,
  type AuctionEntryFormValues,
} from '../../services/auctionEntryService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/auction-entry-list';

const money = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
};

export default function AuctionEntryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auctionEntryId = id ? Number(id) : null;
  const isEdit = auctionEntryId !== null && !Number.isNaN(auctionEntryId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
        auctionNo: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('Auction number is required')
          .moreThan(0, 'Auction number is required')
          .required('Auction number is required'),
        auctionDate: Yup.string().required('Auction date is required'),
        dueDate: Yup.string().required('Due date is required'),
        bidAmount: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('Bid amount is required')
          .min(0, 'Bid amount is required')
          .required('Bid amount is required'),
        nextAuctionDate: Yup.string().required('Next auction date is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<AuctionEntryFormValues>(
    emptyAuctionEntryForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Auction Entry' : 'Auction Entry';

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
    if (!isEdit || auctionEntryId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await auctionEntryApi.get(auctionEntryId);
        if (!cancelled) {
          const form = recordToAuctionForm(record);
          const preview = await auctionEntryApi.preview(
            record.branchId,
            record.groupId,
            record.ticketNumber ?? undefined
          );
          form.memberCount = String(preview.memberCount ?? 0);
          form.installments = String(preview.installments ?? 0);
          form.commissionPercentage = String(preview.commissionPercentage ?? 0);
          form.foremanCommission = String(preview.foremanCommission ?? 0);
          setInitialValues(form);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load auction entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, auctionEntryId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const applyPreviewToForm = (
    preview: Awaited<ReturnType<typeof auctionEntryApi.preview>>,
    setFieldValue: (field: string, value: unknown) => void,
    bidAmount?: string
  ) => {
    void setFieldValue('chitValue', String(preview.chitValue ?? 0));
    void setFieldValue('subscriptionAmount', String(preview.subscriptionAmount ?? 0));
    void setFieldValue('auctionNo', String(preview.auctionNo ?? ''));
    void setFieldValue('installmentNo', String(preview.installmentNo ?? preview.auctionNo ?? ''));
    void setFieldValue('memberCount', String(preview.memberCount ?? 0));
    void setFieldValue('installments', String(preview.installments ?? 0));
    void setFieldValue('commissionPercentage', String(preview.commissionPercentage ?? 0));
    void setFieldValue('foremanCommission', String(preview.foremanCommission ?? 0));
    if (preview.groupMemberId) void setFieldValue('groupMemberId', String(preview.groupMemberId));
    if (preview.bidderName) void setFieldValue('bidderName', preview.bidderName);
    if (preview.prizedSubscriberName) {
      void setFieldValue('prizedSubscriberName', preview.prizedSubscriberName);
    }
    if (preview.prizedSubscriberAddress) {
      void setFieldValue('prizedSubscriberAddress', preview.prizedSubscriberAddress);
    }
    const base: AuctionEntryFormValues = {
      ...emptyAuctionEntryForm(),
      chitValue: String(preview.chitValue ?? 0),
      subscriptionAmount: String(preview.subscriptionAmount ?? 0),
      bidAmount: bidAmount ?? '0',
      memberCount: String(preview.memberCount ?? 0),
      installments: String(preview.installments ?? 0),
      commissionPercentage: String(preview.commissionPercentage ?? 0),
      foremanCommission: String(preview.foremanCommission ?? 0),
    };
    const calc = applyAuctionCalcToForm(base, bidAmount ?? '0');
    Object.entries(calc).forEach(([key, value]) => void setFieldValue(key, value));
  };

  const loadGroupPreview = async (
    branchId: string,
    groupId: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    if (!branchId || !groupId) return;
    try {
      const preview = await auctionEntryApi.preview(Number(branchId), Number(groupId));
      applyPreviewToForm(preview, setFieldValue);
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load group financials.'));
    }
  };

  const loadTicketPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: unknown) => void,
    currentBidAmount: string
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    try {
      const preview = await auctionEntryApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      applyPreviewToForm(preview, setFieldValue, currentBidAmount);
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load bidder.'));
    }
  };

  const recalcBid = (
    values: AuctionEntryFormValues,
    bidAmount: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    const calc = applyAuctionCalcToForm(values, bidAmount);
    Object.entries(calc).forEach(([key, value]) => void setFieldValue(key, value));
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
      <PageHeader title={title} description="Transactions → Members → Auction Entry" />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildAuctionPayload(values);
          try {
            if (isEdit && auctionEntryId) {
              await auctionEntryApi.update(auctionEntryId, payload);
              setSuccessMessage('auction entry updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            await auctionEntryApi.create(payload);
            setSuccessMessage('auction entry inserted successfully.');
            helpers.resetForm({ values: emptyAuctionEntryForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save auction entry.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, submitForm }) => (
          <Form className="member-receipt-form">
            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}
            {previewError ? (
              <div className="alert alert-warning py-2 mb-0">{previewError}</div>
            ) : null}

            <div className="row g-3 align-items-start">
              <div className="col-12 col-xl-8">
                <div className="member-receipt-panel">
                  <h6 className="member-receipt-panel-title">Auction Details</h6>
                  <div className="row g-2">
                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Branch <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select"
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

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Chit Group <span className="text-danger">*</span>
                      </label>
                      <Field
                        as="select"
                        name="groupId"
                        className="form-select"
                        disabled={!values.branchId}
                        onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                          const groupId = event.target.value;
                          void setFieldValue('groupId', groupId);
                          void setFieldValue('ticketNumber', '');
                          await loadGroupPreview(values.branchId, groupId, setFieldValue);
                        }}
                      >
                        <option value="">Select</option>
                        {groupsForBranch(values.branchId).map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupCode}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage name="groupId" component="div" className="text-danger small" />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Bidder &amp; Tkt No <span className="text-danger">*</span>
                      </label>
                      <div className="d-flex gap-2">
                        <Field name="bidderName" className="form-control" placeholder="Bidder" readOnly />
                        <Field
                          name="ticketNumber"
                          className="form-control"
                          placeholder="Ticket"
                          style={{ maxWidth: 100 }}
                          onBlur={() =>
                            void loadTicketPreview(
                              values.branchId,
                              values.groupId,
                              values.ticketNumber,
                              setFieldValue,
                              values.bidAmount
                            )
                          }
                        />
                      </div>
                      <ErrorMessage name="ticketNumber" component="div" className="text-danger small" />
                    </div>

                    <div className="col-6 col-sm-3">
                      <label className="form-label">
                        Auction No <span className="text-danger">*</span>
                      </label>
                      <Field name="auctionNo" type="number" className="form-control" />
                      <ErrorMessage name="auctionNo" component="div" className="text-danger small" />
                    </div>
                    <div className="col-6 col-sm-3">
                      <label className="form-label">Installment</label>
                      <Field name="installmentNo" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Auction Date <span className="text-danger">*</span>
                      </label>
                      <Field name="auctionDate" type="date" className="form-control" />
                      <ErrorMessage name="auctionDate" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Chit Value</label>
                      <div className="form-control bg-light">{money(values.chitValue)}</div>
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Due Date <span className="text-danger">*</span>
                      </label>
                      <Field name="dueDate" type="date" className="form-control" />
                      <ErrorMessage name="dueDate" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Bid Loss</label>
                      <Field name="bidLoss" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Next Auct Date <span className="text-danger">*</span>
                      </label>
                      <Field name="nextAuctionDate" type="date" className="form-control" />
                      <ErrorMessage
                        name="nextAuctionDate"
                        component="div"
                        className="text-danger small"
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Bid Payable</label>
                      <Field name="bidPayable" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">
                        Bid Amount <span className="text-danger">*</span>
                      </label>
                      <Field
                        name="bidAmount"
                        type="number"
                        step="0.01"
                        className="form-control"
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                          const bidAmount = event.target.value;
                          void setFieldValue('bidAmount', bidAmount);
                          recalcBid(values, bidAmount, setFieldValue);
                        }}
                      />
                      <ErrorMessage name="bidAmount" component="div" className="text-danger small" />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Comp Comm</label>
                      <div className="form-control bg-light">{money(values.companyCommission)}</div>
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">List Order</label>
                      <Field name="listOrder" type="number" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Divd Payable</label>
                      <Field name="dividendPayable" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">PB/BO/Proxy</label>
                      <Field as="select" name="participantType" className="form-select">
                        <option value="Prized Bidder">Prized Bidder</option>
                        <option value="Bid Offered">Bid Offered</option>
                        <option value="Proxy">Proxy</option>
                      </Field>
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Subscription</label>
                      <div className="form-control bg-light">{money(values.subscriptionAmount)}</div>
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Minutes Filing Date</label>
                      <Field name="minutesFilingDate" type="date" className="form-control" />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label">Dividend</label>
                      <Field name="dividend" className="form-control" readOnly />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label">Net Payable</label>
                      <Field name="netPayable" className="form-control" readOnly />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-xl-4">
                <div className="member-receipt-panel h-100">
                  <h6 className="member-receipt-panel-title">Prized Subscriber Details</h6>
                  <div className="small mb-2">
                    <strong>Name</strong>
                    <div className="text-danger">{values.prizedSubscriberName || '—'}</div>
                  </div>
                  <div className="small">
                    <strong>Address</strong>
                    <div className="text-danger" style={{ whiteSpace: 'pre-wrap' }}>
                      {values.prizedSubscriberAddress || '—'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 justify-content-center mt-3">
              <button
                type="button"
                className="btn btn-success d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => void submitForm()}
              >
                <Save size={16} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => {
                  setSuccessMessage(null);
                  setPreviewError(null);
                  resetForm({
                    values: isEdit ? initialValues : emptyAuctionEntryForm(),
                  });
                  if (isEdit) navigate(LIST_PATH);
                }}
              >
                <X size={16} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              >
                <List size={16} />
                Go To List
              </Link>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}