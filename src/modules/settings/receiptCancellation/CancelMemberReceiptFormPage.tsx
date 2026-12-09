import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { receiptCancellationApi } from '../../../services/receiptCancellationService';
import '../../../styles/employee-form.css';
import '../../../styles/member-receipt.css';

const LIST_PATH = '/settings/receipt-cancellation';
const MODES = ['Cash', 'Cheque', 'DD', 'RTGS/NEFT', 'Transfer'];

type FormValues = {
  branchId: string;
  receiptDate: string;
  subscriberName: string;
  groupCode: string;
  ticketNumber: string;
  mode: string;
  receiptSeries: string;
  receiptNo: string;
  receiptAmount: string;
};

const emptyForm = (): FormValues => ({
  branchId: '',
  receiptDate: new Date().toISOString().slice(0, 10),
  subscriberName: '',
  groupCode: '',
  ticketNumber: '',
  mode: 'Cash',
  receiptSeries: '',
  receiptNo: '',
  receiptAmount: '',
});

export default function CancelMemberReceiptFormPage() {
  const navigate = useNavigate();
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const submitModeRef = useRef<'save' | 'save-new'>('save');

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        subscriberName: Yup.string().trim().required('Subscriber is required'),
        groupCode: Yup.string().trim().required('Group is required'),
        ticketNumber: Yup.string().trim().required('Ticket no is required'),
        mode: Yup.string().required('Mode is required'),
        receiptNo: Yup.string().trim().required('Receipt no is required'),
        receiptAmount: Yup.string().required('Receipt amount is required'),
      }),
    []
  );

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title="Cancel Member Receipt"
        description="Utilities → Cancel Member Receipts Entry"
      />

      <Formik
        initialValues={emptyForm()}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          try {
            await receiptCancellationApi.create({
              branchId: Number(values.branchId),
              receiptDate: values.receiptDate || null,
              subscriberName: values.subscriberName.trim(),
              groupCode: values.groupCode.trim(),
              ticketNumber: values.ticketNumber.trim(),
              mode: values.mode,
              receiptSeries: values.receiptSeries.trim() || null,
              receiptNo: values.receiptNo.trim(),
              receiptNumber: [values.receiptSeries.trim(), values.receiptNo.trim()]
                .filter(Boolean)
                .join('/'),
              receiptAmount: Number(values.receiptAmount || 0),
              cancellationDate: values.receiptDate || new Date().toISOString().slice(0, 10),
              cancellationReason: 'Other',
              approvalStatus: 'Approved',
              cancellationStatus: 'Cancelled',
            });
            setSuccessMessage('data saved successfully');
            if (submitModeRef.current === 'save-new') {
              helpers.resetForm({ values: emptyForm() });
            }
            submitModeRef.current = 'save';
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save cancellation.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, submitForm, setStatus }) => (
          <Form className="member-receipt-form">
            {typeof status === 'string' && status && status !== 'save-new' ? (
              <div className="alert alert-danger py-2 mb-0">{status}</div>
            ) : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}

            <div className="member-receipt-panel mb-3">
              <h6 className="member-receipt-panel-title text-success">Cancelled Member Receipts</h6>
              <div className="row g-2">
                <div className="col-12 col-md-6">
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
                <div className="col-12 col-md-6">
                  <label className="form-label small mb-1">Date Of Receipt</label>
                  <Field type="date" name="receiptDate" className="form-control form-control-sm" />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Subscriber
                  </label>
                  <Field name="subscriberName" className="form-control form-control-sm" />
                  <ErrorMessage
                    name="subscriberName"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-8 col-md-4">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Group
                  </label>
                  <Field name="groupCode" className="form-control form-control-sm" />
                  <ErrorMessage name="groupCode" component="div" className="text-danger small" />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Tkt No.
                  </label>
                  <Field name="ticketNumber" className="form-control form-control-sm" />
                  <ErrorMessage
                    name="ticketNumber"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Mode
                  </label>
                  <Field as="select" name="mode" className="form-select form-select-sm">
                    {MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-6 col-md-4">
                  <label className="form-label small mb-1">Receipt Series</label>
                  <Field name="receiptSeries" className="form-control form-control-sm" />
                </div>
                <div className="col-6 col-md-4">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Receipt No
                  </label>
                  <Field name="receiptNo" className="form-control form-control-sm" />
                  <ErrorMessage name="receiptNo" component="div" className="text-danger small" />
                </div>
              </div>
            </div>

            <div className="member-receipt-panel mb-3">
              <h6 className="member-receipt-panel-title text-warning">
                Receipt Amount, Installments &amp; Charges
              </h6>
              <div className="row g-2">
                <div className="col-12 col-md-4">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Receipt Amount
                  </label>
                  <Field
                    name="receiptAmount"
                    className="form-control form-control-sm text-end"
                  />
                  <ErrorMessage
                    name="receiptAmount"
                    component="div"
                    className="text-danger small"
                  />
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 justify-content-center">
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
                onClick={() => {
                  submitModeRef.current = 'save';
                  setStatus(undefined);
                  void submitForm();
                }}
              >
                <Save size={15} />
                Save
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
