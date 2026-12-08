import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  buildSuitFileReceiptPayload,
  CHEQUE_MODES,
  emptySuitFileReceiptForm,
  recordToSuitFileReceiptForm,
  SUIT_FILE_RECEIPT_MODES,
  suitFileReceiptApi,
  type SuitFileReceiptFormValues,
} from '../../services/suitFileReceiptService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/suite-file/suite-filed-receipt-entry-list';

const CHARGE_TYPES = ['', 'OTHERS', 'LEGAL', 'PENALTY', 'COURT FEE', 'ADVOCATE'];

const money = (value: string | number) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function SuitFileReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const submitModeRef = useRef<'save' | 'save-new'>('save');

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        groupId: Yup.string().required('Group is required'),
        ticketNumber: Yup.string().required('Ticket is required'),
        receiptDate: Yup.string().required('Date of receipt is required'),
        mode: Yup.string().required('Mode is required'),
        receiptAmount: Yup.string().required('Receipt amount is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<SuitFileReceiptFormValues>(
    emptySuitFileReceiptForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const title = isEdit ? 'Edit Suit Filed Receipts' : 'Update Suit File Receipts';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || receiptId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileReceiptApi.get(receiptId);
        if (!cancelled) setInitialValues(recordToSuitFileReceiptForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load receipt.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, receiptId]);

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setFieldValue: (field: string, value: string | boolean) => void
  ) => {
    setPreviewError(null);
    if (!branchId || !groupId || !ticketNumber.trim()) return;
    try {
      const preview = await suitFileReceiptApi.preview(
        Number(branchId),
        Number(groupId),
        ticketNumber.trim()
      );
      void setFieldValue('groupMemberId', String(preview.groupMemberId));
      void setFieldValue('subscriberName', preview.subscriberName || '');
      void setFieldValue('memberAddress', preview.memberAddress ?? '');
      void setFieldValue('chitGroupCode', preview.chitGroupCode ?? '');
      void setFieldValue('payable', String(preview.payable ?? 0));
      void setFieldValue('paid', String(preview.paid ?? 0));
      void setFieldValue('paidUpto', preview.paidUpto ?? '');
      void setFieldValue('lateAtCr', String(preview.lateAtCr ?? 0));
      void setFieldValue('netDue', String(preview.netDue ?? 0));
      void setFieldValue('penalty', String(preview.penalty ?? 0));
      void setFieldValue('receiptAmount', String(preview.netDue ?? 0));
      void setFieldValue(
        'onAccount',
        String(Math.max(0, Number(preview.netDue || 0) - Number(preview.penalty || 0)))
      );
      void setFieldValue('totalCharges', String(preview.penalty ?? 0));
      if (!isEdit) {
        void setFieldValue('debitTo', 'CASH ON HAND');
      }
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Person / settlement details not found.'));
    }
  };

  const syncCharges = (
    values: SuitFileReceiptFormValues,
    setFieldValue: (field: string, value: string) => void
  ) => {
    const total =
      Number(values.charge1Amount || 0) +
      Number(values.charge2Amount || 0) +
      Number(values.penalty || 0);
    void setFieldValue('totalCharges', String(total));
    const receipt = Number(values.receiptAmount || 0);
    void setFieldValue('onAccount', String(Math.max(0, receipt - total)));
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
        description="Transactions → Suite Files → Suit Filed Receipts Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildSuitFileReceiptPayload(values);
          try {
            if (isEdit && receiptId) {
              await suitFileReceiptApi.update(receiptId, payload);
              setSuccessMessage('information is stored successfully.');
              helpers.setSubmitting(false);
              return;
            }
            await suitFileReceiptApi.create(payload);
            setSuccessMessage('information is stored successfully.');
            if (submitModeRef.current === 'save-new') {
              helpers.resetForm({ values: emptySuitFileReceiptForm() });
            }
            submitModeRef.current = 'save';
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, submitForm, setStatus }) => {
          const groupsForBranch = values.branchId
            ? groups.filter((group) => group.branchId === Number(values.branchId))
            : groups;
          const showCheque = CHEQUE_MODES.has(values.mode);

          return (
            <Form className="member-receipt-form">
              {typeof status === 'string' && status && !status.startsWith('save') ? (
                <div className="alert alert-danger py-2 mb-0">{status}</div>
              ) : null}
              {previewError ? (
                <div className="alert alert-warning py-2 mb-0">{previewError}</div>
              ) : null}
              {successMessage ? (
                <div className="alert alert-success py-2 mb-0">{successMessage}</div>
              ) : null}

              <div className="row g-3 align-items-start">
                <div className="col-12 col-xl-7">
                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">Suit File Receipts</h6>
                    <div className="row g-2">
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Collection At
                        </label>
                        <Field
                          as="select"
                          name="collectionBranchId"
                          className="form-select form-select-sm"
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Branch
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select form-select-sm"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('branchId', event.target.value);
                            if (!values.collectionBranchId) {
                              void setFieldValue('collectionBranchId', event.target.value);
                            }
                            void setFieldValue('groupId', '');
                          }}
                        >
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="branchId" component="div" className="text-danger small" />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Mode
                        </label>
                        <Field as="select" name="mode" className="form-select form-select-sm">
                          {SUIT_FILE_RECEIPT_MODES.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">TR. No.</label>
                        <Field name="trNo" className="form-control form-control-sm" />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">TR Date</label>
                        <Field type="date" name="trDate" className="form-control form-control-sm" />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">Subscriber</label>
                        <Field name="subscriberName" className="form-control form-control-sm" />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Date of Receipt
                        </label>
                        <Field
                          type="date"
                          name="receiptDate"
                          className="form-control form-control-sm"
                        />
                        <ErrorMessage
                          name="receiptDate"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-6 col-md-4">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Group
                        </label>
                        <Field
                          as="select"
                          name="groupId"
                          className="form-select form-select-sm"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('groupId', event.target.value);
                            const group = groups.find(
                              (row) => String(row.groupId) === event.target.value
                            );
                            void setFieldValue('chitGroupCode', group?.groupCode ?? '');
                          }}
                        >
                          <option value="">Select group</option>
                          {groupsForBranch.map((group) => (
                            <option key={group.groupId} value={String(group.groupId)}>
                              {group.groupCode || group.groupName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="groupId" component="div" className="text-danger small" />
                      </div>
                      <div className="col-6 col-md-2">
                        <label className="form-label small mb-1">
                          <span className="text-danger">*</span> Tkt No.
                        </label>
                        <Field
                          name="ticketNumber"
                          className="form-control form-control-sm"
                          onBlur={(event: FocusEvent<HTMLInputElement>) => {
                            void loadPreview(
                              values.branchId,
                              values.groupId,
                              event.target.value,
                              setFieldValue
                            );
                          }}
                        />
                        <ErrorMessage
                          name="ticketNumber"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-4 col-md-2">
                        <label className="form-label small mb-1">Receipt Series</label>
                        <Field name="receiptSeries" className="form-control form-control-sm" />
                      </div>
                      <div className="col-4 col-md-2">
                        <label className="form-label small mb-1">Receipt No</label>
                        <Field name="receiptNo" className="form-control form-control-sm" />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label small mb-1">Debit To</label>
                        <Field name="debitTo" className="form-control form-control-sm" />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label small mb-1">Adjusted From</label>
                        <Field name="adjustedFrom" className="form-control form-control-sm" />
                      </div>
                    </div>
                  </div>

                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">Receipt Amount / Charges</h6>
                    <div className="row g-2">
                      <div className="col-4">
                        <label className="form-label small mb-1">Receipt Amount</label>
                        <Field
                          name="receiptAmount"
                          className="form-control form-control-sm text-end"
                          onBlur={() => syncCharges(values, setFieldValue)}
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label small mb-1">On Account</label>
                        <Field
                          name="onAccount"
                          className="form-control form-control-sm text-end"
                          readOnly
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label small mb-1">Total Charges</label>
                        <Field
                          name="totalCharges"
                          className="form-control form-control-sm text-end"
                          readOnly
                        />
                      </div>
                      <div className="col-8">
                        <label className="form-label small mb-1">Charge 1</label>
                        <Field
                          as="select"
                          name="charge1Type"
                          className="form-select form-select-sm"
                        >
                          {CHARGE_TYPES.map((type) => (
                            <option key={type || 'blank'} value={type}>
                              {type || 'Select'}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-4">
                        <label className="form-label small mb-1">Amount</label>
                        <Field
                          name="charge1Amount"
                          className="form-control form-control-sm text-end"
                          onBlur={() => syncCharges(values, setFieldValue)}
                        />
                      </div>
                      <div className="col-8">
                        <label className="form-label small mb-1">Charge 2</label>
                        <Field
                          as="select"
                          name="charge2Type"
                          className="form-select form-select-sm"
                        >
                          {CHARGE_TYPES.map((type) => (
                            <option key={`c2-${type || 'blank'}`} value={type}>
                              {type || 'Select'}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-4">
                        <label className="form-label small mb-1">Amount</label>
                        <Field
                          name="charge2Amount"
                          className="form-control form-control-sm text-end"
                          onBlur={() => syncCharges(values, setFieldValue)}
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label small mb-1">Reasons</label>
                        <Field
                          as="textarea"
                          name="reasons"
                          className="form-control form-control-sm"
                          rows={2}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-xl-5">
                  <div className="member-receipt-panel mb-3">
                    <h6 className="member-receipt-panel-title">Subscriber Information</h6>
                    <div className="row g-2 small">
                      <div className="col-6">
                        Payable: <strong>{money(values.payable)}</strong>
                      </div>
                      <div className="col-6">
                        Paid: <strong>{money(values.paid)}</strong>
                      </div>
                      <div className="col-6">Paidupto: {values.paidUpto || '—'}</div>
                      <div className="col-6">L.P. Date: {values.lpDate || '—'}</div>
                      <div className="col-6">LateAtCr: {money(values.lateAtCr)}</div>
                      <div className="col-6">
                        NetDue: <strong>{money(values.netDue)}</strong>
                      </div>
                      <div className="col-6">Penalty: {money(values.penalty)}</div>
                      <div className="col-6">D.F.D: {money(values.dfd)}</div>
                      <div className="col-12 text-muted">{values.memberAddress || '—'}</div>
                    </div>
                  </div>

                  {showCheque ? (
                    <div className="member-receipt-panel mb-3">
                      <h6 className="member-receipt-panel-title">Cheque / DD Details</h6>
                      <div className="row g-2">
                        <div className="col-6">
                          <label className="form-label small mb-1">Number</label>
                          <Field name="chequeNumber" className="form-control form-control-sm" />
                        </div>
                        <div className="col-6">
                          <label className="form-label small mb-1">Date</label>
                          <Field
                            type="date"
                            name="chequeDate"
                            className="form-control form-control-sm"
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label small mb-1">Bank</label>
                          <Field name="chequeBank" className="form-control form-control-sm" />
                        </div>
                        <div className="col-6">
                          <label className="form-label small mb-1">Place</label>
                          <Field name="chequePlace" className="form-control form-control-sm" />
                        </div>
                        <div className="col-6 form-check ms-2">
                          <Field
                            type="checkbox"
                            name="nonLocal"
                            className="form-check-input"
                            id="nonLocal"
                          />
                          <label className="form-check-label small" htmlFor="nonLocal">
                            Non Local
                          </label>
                        </div>
                        <div className="col-6 form-check">
                          <Field
                            type="checkbox"
                            name="sameCheque"
                            className="form-check-input"
                            id="sameCheque"
                          />
                          <label className="form-check-label small" htmlFor="sameCheque">
                            Same Cheque
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2 mt-3 justify-content-center">
                <button
                  type="button"
                  className="btn btn-primary d-inline-flex align-items-center gap-2"
                  disabled={isSubmitting}
                  onClick={() => {
                    submitModeRef.current = 'save-new';
                    setStatus(undefined);
                    void submitForm();
                  }}
                >
                  <Save size={15} />
                  Save &amp; New
                </button>
                <button
                  type="button"
                  className="btn btn-success d-inline-flex align-items-center gap-2"
                  disabled={isSubmitting}
                  onClick={async () => {
                    submitModeRef.current = 'save';
                    setStatus(undefined);
                    await submitForm();
                    navigate(LIST_PATH);
                  }}
                >
                  <Save size={15} />
                  Save &amp; Print
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                  onClick={() => {
                    resetForm({ values: emptySuitFileReceiptForm() });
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
          );
        }}
      </Formik>
    </div>
  );
}
