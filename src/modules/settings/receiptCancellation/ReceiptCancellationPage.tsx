import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FileX2, Save, Search } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import * as Yup from 'yup';
import {
  emptyReceiptCancellationForm,
  receiptCancellationApi,
  type ReceiptCancellationFormValues,
  type ReceiptCancellationLookups,
  type ReceiptCancellationRecord,
  type ReceiptLookupRecord,
} from '../../../services/receiptCancellationService';
import { useAppSelector } from '../../../stores/hooks';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const schema = Yup.object({
  receiptId: Yup.string().required('Select a receipt'),
  cancellationDate: Yup.string().required('Cancellation date is required'),
  cancellationReason: Yup.string().required('Cancellation reason is required'),
  approvalStatus: Yup.string().oneOf(['Pending', 'Approved', 'Rejected']).required(),
  cancellationStatus: Yup.string().oneOf(['Pending', 'Cancelled']).required(),
});

export default function ReceiptCancellationPage() {
  const authUser = useAppSelector((state) => state.auth.user);
  const [records, setRecords] = useState<ReceiptCancellationRecord[]>([]);
  const [receiptOptions, setReceiptOptions] = useState<ReceiptLookupRecord[]>([]);
  const [lookups, setLookups] = useState<ReceiptCancellationLookups>({
    cancellationReasons: [],
    approvalStatuses: ['Pending', 'Approved', 'Rejected'],
    cancellationStatuses: ['Pending', 'Cancelled'],
    employees: [],
  });
  const [receiptSearch, setReceiptSearch] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [listQuery, setListQuery] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const pageSize = 10;

  const requestedByLabel =
    authUser?.fullName || authUser?.userName || (authUser?.userId ? `User ${authUser.userId}` : '');

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await receiptCancellationApi.list({
        page,
        pageSize,
        search: listQuery || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cancellations.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, listQuery]);

  const loadLookups = useCallback(async () => {
    try {
      setLookups(await receiptCancellationApi.lookups());
    } catch {
      /* keep defaults */
    }
  }, []);

  const loadReceipts = useCallback(async (search?: string) => {
    try {
      const result = await receiptCancellationApi.searchReceipts(search);
      setReceiptOptions(result.data ?? []);
    } catch {
      setReceiptOptions([]);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    void loadLookups();
    void loadReceipts();
  }, [loadLookups, loadReceipts]);

  const initialValues: ReceiptCancellationFormValues = {
    ...emptyReceiptCancellationForm(),
    requestedBy: authUser?.userId ? String(authUser.userId) : '',
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Receipt Cancellation</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Cancel generated receipts with approval workflow
          </p>
        </div>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}
      {success ? <div className="alert alert-success py-2">{success}</div> : null}

      <Formik
        key={formKey}
        initialValues={initialValues}
        validationSchema={schema}
        enableReinitialize
        onSubmit={async (values, helpers) => {
          setError(null);
          setSuccess(null);
          try {
            await receiptCancellationApi.create({
              receiptId: Number(values.receiptId),
              cancellationDate: values.cancellationDate,
              cancellationReason: values.cancellationReason,
              additionalRemarks: values.additionalRemarks.trim() || null,
              requestedBy: values.requestedBy ? Number(values.requestedBy) : null,
              approvedBy: values.approvedBy ? Number(values.approvedBy) : null,
              approvalStatus: values.approvalStatus,
              cancellationStatus: values.cancellationStatus,
            });
            setSuccess('Receipt cancellation saved.');
            setFormKey((value) => value + 1);
            await loadList();
            await loadReceipts(receiptSearch.trim() || undefined);
          } catch (err: unknown) {
            setError(
              ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
                'Unable to save cancellation.'
            );
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, isSubmitting, setFieldValue }) => (
          <Form className="emp-page mb-4">
            <section className="branch-form-section">
              <h6 className="branch-form-section-title">A. Receipt Details</h6>
              <div className="row g-3">
                <div className="col-md-8">
                  <label className="form-label branch-form-label">
                    Receipt Number <span className="req">*</span>
                  </label>
                  <div className="input-group">
                    <input
                      type="search"
                      className="form-control"
                      placeholder="Search receipt number / subscriber..."
                      value={receiptSearch}
                      onChange={(e) => setReceiptSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void loadReceipts(receiptSearch.trim() || undefined);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => void loadReceipts(receiptSearch.trim() || undefined)}
                    >
                      <Search size={16} />
                    </button>
                  </div>
                  <Field
                    as="select"
                    name="receiptId"
                    className="form-select mt-2"
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                      const receiptId = e.target.value;
                      void setFieldValue('receiptId', receiptId);
                      const selected = receiptOptions.find(
                        (item) => String(item.receiptId) === receiptId
                      );
                      if (!selected) return;
                      void setFieldValue('receiptNumber', selected.receiptNumber);
                      void setFieldValue('receiptDate', selected.receiptDate ?? '');
                      void setFieldValue('subscriberName', selected.subscriberName);
                      void setFieldValue('subscriberCode', selected.subscriberCode);
                      void setFieldValue('chitGroupName', selected.chitGroupName);
                      void setFieldValue('ticketNumber', selected.ticketNumber);
                      void setFieldValue('paymentMode', selected.paymentMode);
                      void setFieldValue(
                        'transactionReference',
                        selected.transactionReference
                      );
                      void setFieldValue('receiptAmount', String(selected.receiptAmount));
                    }}
                  >
                    <option value="">Select receipt</option>
                    {receiptOptions.map((receipt) => (
                      <option key={receipt.receiptId} value={String(receipt.receiptId)}>
                        {receipt.receiptNumber} — {receipt.subscriberName} (
                        {receipt.receiptAmount.toFixed(2)})
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage name="receiptId" component="div" className="text-danger small" />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Receipt Date</label>
                  <Field name="receiptDate" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Subscriber Name</label>
                  <Field name="subscriberName" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Subscriber Code</label>
                  <Field name="subscriberCode" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Chit Group</label>
                  <Field name="chitGroupName" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Ticket Number</label>
                  <Field name="ticketNumber" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Payment Mode</label>
                  <Field name="paymentMode" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Transaction Reference</label>
                  <Field name="transactionReference" className="form-control" disabled />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Receipt Amount</label>
                  <Field name="receiptAmount" className="form-control" disabled />
                </div>
              </div>
            </section>

            <section className="branch-form-section mb-0">
              <h6 className="branch-form-section-title">B. Cancellation Details</h6>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label branch-form-label">
                    Cancellation Date <span className="req">*</span>
                  </label>
                  <Field type="date" name="cancellationDate" className="form-control" />
                  <ErrorMessage
                    name="cancellationDate"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">
                    Cancellation Reason <span className="req">*</span>
                  </label>
                  <Field as="select" name="cancellationReason" className="form-select">
                    {lookups.cancellationReasons.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Requested By</label>
                  <input
                    className="form-control"
                    value={requestedByLabel}
                    disabled
                    readOnly
                  />
                  <Field type="hidden" name="requestedBy" />
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Approved By</label>
                  <Field as="select" name="approvedBy" className="form-select">
                    <option value="">Select approver</option>
                    {lookups.employees.map((employee) => (
                      <option key={employee.userId} value={String(employee.userId)}>
                        {employee.fullName}
                        {employee.employeeCode ? ` (${employee.employeeCode})` : ''}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Approval Status</label>
                  <Field as="select" name="approvalStatus" className="form-select">
                    {lookups.approvalStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-md-4">
                  <label className="form-label branch-form-label">Cancellation Status</label>
                  <Field as="select" name="cancellationStatus" className="form-select">
                    {lookups.cancellationStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-12">
                  <label className="form-label branch-form-label">Additional Remarks</label>
                  <Field as="textarea" name="additionalRemarks" className="form-control" rows={3} />
                </div>
              </div>
            </section>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setFormKey((value) => value + 1)}
                disabled={isSubmitting}
              >
                Reset
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting || !values.receiptId}>
                <Save size={16} className="me-1" />
                {isSubmitting ? 'Saving…' : 'Submit Cancellation'}
              </button>
            </div>
          </Form>
        )}
      </Formik>

      <div className="page-header-row mt-2">
        <div className="page-header-copy">
          <h3 className="h5 mb-0">
            <FileX2 size={18} className="me-1" />
            Cancellation History
          </h3>
        </div>
        <div className="page-header-actions">
          <div className="input-group page-header-search">
            <span className="input-group-text bg-white">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search cancellations..."
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1);
                  setListQuery(listSearch.trim());
                }
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setPage(1);
              setListQuery(listSearch.trim());
            }}
          >
            Search
          </button>
        </div>
      </div>

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Subscriber</th>
                <th>Reason</th>
                <th>Requested By</th>
                <th>Approved By</th>
                <th>Approval</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No cancellations yet.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.cancellationId}>
                    <td className="fw-semibold">{record.receiptNumber}</td>
                    <td>{record.subscriberName || '-'}</td>
                    <td>{record.cancellationReason}</td>
                    <td>{record.requestedByName || '-'}</td>
                    <td>{record.approvedByName || '-'}</td>
                    <td>{record.approvalStatus}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.cancellationStatus === 'Cancelled'
                            ? 'text-bg-danger'
                            : 'text-bg-warning'
                        }`}
                      >
                        {record.cancellationStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <div className="text-muted small">
          Page {page} of {totalPages} · {total} total
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
