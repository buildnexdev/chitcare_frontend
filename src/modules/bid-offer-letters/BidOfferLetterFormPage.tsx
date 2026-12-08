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
  bidOfferLetterApi,
  buildBidOfferPayload,
  emptyBidOfferLetterForm,
  recordToBidOfferForm,
  type BidOfferLetterFormValues,
} from '../../services/bidOfferLetterService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/bid-offer-letter-entry-list';

export default function BidOfferLetterFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bidOfferId = id ? Number(id) : null;
  const isEdit = bidOfferId !== null && !Number.isNaN(bidOfferId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
        receivedDate: Yup.string().required('Received date is required'),
        bidOfferAmount: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('Bid offer amount is required')
          .moreThan(0, 'Bid offer amount must be greater than zero')
          .required('Bid offer amount is required'),
        auctionsFrom: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('Auctions from is required')
          .required('Auctions from is required'),
        auctionsTo: Yup.number()
          .transform((_value, original) => (original === '' ? undefined : Number(original)))
          .typeError('Auctions to is required')
          .required('Auctions to is required'),
        participantName: Yup.string().when('participantPresence', {
          is: 'Proxy',
          then: (field) => field.required('Participant name is required for Proxy'),
          otherwise: (field) => field.notRequired(),
        }),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<BidOfferLetterFormValues>(
    emptyBidOfferLetterForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Bid Offer Letter Entry' : 'New Bid Offer Letter Entry';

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
    if (!isEdit || bidOfferId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await bidOfferLetterApi.get(bidOfferId);
        if (!cancelled) setInitialValues(recordToBidOfferForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load bid offer letter.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, bidOfferId]);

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
      const preview = await bidOfferLetterApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      void setFieldValue('groupMemberId', String(preview.groupMemberId));
      void setFieldValue('subscriberName', preview.subscriberName || '');
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Unable to load subscriber.'));
      void setFieldValue('groupMemberId', '');
      void setFieldValue('subscriberName', '');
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
      <PageHeader
        title={title}
        description="Transactions → Members → Bid Offer Letter Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildBidOfferPayload(values);
          try {
            if (isEdit && bidOfferId) {
              await bidOfferLetterApi.update(bidOfferId, payload);
              setSuccessMessage('bid offer information updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            await bidOfferLetterApi.create(payload);
            setSuccessMessage('bid offer information inserted successfully.');
            helpers.resetForm({ values: emptyBidOfferLetterForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save bid offer letter.'));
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

            <div className="member-receipt-panel">
              <h6 className="member-receipt-panel-title">General Information</h6>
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
                    Chit Group, Ticket No <span className="text-danger">*</span>
                  </label>
                  <div className="d-flex gap-2">
                    <Field
                      as="select"
                      name="groupId"
                      className="form-select"
                      disabled={!values.branchId}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('groupId', event.target.value);
                        void setFieldValue('ticketNumber', '');
                        void setFieldValue('subscriberName', '');
                      }}
                    >
                      <option value="">Group</option>
                      {groupsForBranch(values.branchId).map((group) => (
                        <option key={group.groupId} value={String(group.groupId)}>
                          {group.groupCode}
                        </option>
                      ))}
                    </Field>
                    <Field
                      name="ticketNumber"
                      className="form-control"
                      placeholder="Ticket"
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
                  <ErrorMessage name="ticketNumber" component="div" className="text-danger small" />
                </div>

                <div className="col-12">
                  <label className="form-label">
                    N.P. Subscriber <span className="text-danger">*</span>
                  </label>
                  <Field name="subscriberName" className="form-control" readOnly />
                </div>

                <div className="col-12 col-sm-6">
                  <label className="form-label">
                    Received Date <span className="text-danger">*</span>
                  </label>
                  <Field name="receivedDate" type="date" className="form-control" />
                  <ErrorMessage name="receivedDate" component="div" className="text-danger small" />
                </div>

                <div className="col-12 col-sm-6">
                  <label className="form-label">
                    Bid Offer Amount <span className="text-danger">*</span>
                  </label>
                  <div className="d-flex flex-wrap gap-2 align-items-end">
                    <div className="flex-grow-1">
                      <Field
                        name="bidOfferAmount"
                        type="number"
                        step="0.01"
                        className="form-control"
                      />
                    </div>
                    <div style={{ minWidth: 72 }}>
                      <div className="form-label small mb-1">
                        Auctions From <span className="text-danger">*</span>
                      </div>
                      <Field name="auctionsFrom" type="number" className="form-control" />
                    </div>
                    <div style={{ minWidth: 72 }}>
                      <div className="form-label small mb-1">
                        To <span className="text-danger">*</span>
                      </div>
                      <Field name="auctionsTo" type="number" className="form-control" />
                    </div>
                  </div>
                  <ErrorMessage
                    name="bidOfferAmount"
                    component="div"
                    className="text-danger small"
                  />
                  <ErrorMessage name="auctionsFrom" component="div" className="text-danger small" />
                  <ErrorMessage name="auctionsTo" component="div" className="text-danger small" />
                </div>

                <div className="col-12">
                  <label className="form-label d-block">Participant Presence</label>
                  <ParticipantPresenceRadios
                    participantPresence={values.participantPresence}
                    setFieldValue={setFieldValue}
                  />
                </div>

                <div className="col-12 col-sm-6">
                  <label className="form-label">Participant Name</label>
                  <Field
                    name="participantName"
                    className="form-control"
                    disabled={values.participantPresence !== 'Proxy'}
                    placeholder={
                      values.participantPresence === 'Proxy'
                        ? 'Enter proxy name'
                        : 'Required when Proxy is selected'
                    }
                  />
                  <ErrorMessage
                    name="participantName"
                    component="div"
                    className="text-danger small"
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">Remarks</label>
                  <Field as="textarea" name="remarks" className="form-control" rows={3} />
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
                    values: isEdit ? initialValues : emptyBidOfferLetterForm(),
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

function ParticipantPresenceRadios({
  participantPresence,
  setFieldValue,
}: {
  participantPresence: BidOfferLetterFormValues['participantPresence'];
  setFieldValue: (field: string, value: unknown) => void;
}) {
  return (
    <div className="d-flex flex-wrap gap-3">
      {(['Prized Bidder', 'Proxy'] as const).map((option) => (
        <label key={option} className="form-check">
          <input
            type="radio"
            name="participantPresence"
            className="form-check-input"
            checked={participantPresence === option}
            onChange={() => {
              void setFieldValue('participantPresence', option);
              if (option === 'Prized Bidder') void setFieldValue('participantName', '');
            }}
          />
          <span className="form-check-label">{option}</span>
        </label>
      ))}
    </div>
  );
}