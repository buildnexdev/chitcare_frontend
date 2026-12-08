import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  ISSUED_CHEQUE_STATUSES,
  buildIssuedChequePayload,
  emptyIssuedChequeForm,
  issuedChequeApi,
  recordToIssuedChequeForm,
  type IssuedChequeFormValues,
} from '../../services/issuedChequeService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/issued-cheques-list';

export default function IssuedChequeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const chequeId = id ? Number(id) : null;
  const isEdit = chequeId !== null && !Number.isNaN(chequeId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        chequeNumber: Yup.string().required('Cheque number is required'),
        bankAccountId: Yup.string().required('Bank A/C is required'),
        chequeStatus: Yup.string().required('Status is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<IssuedChequeFormValues>(
    emptyIssuedChequeForm()
  );
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title = isEdit ? 'Edit Issued Cheque' : 'Issued Cheques';

  const bankAccounts = useMemo(
    () => accounts.filter((account) => account.isBankAccount || /bank/i.test(account.accountName)),
    [accounts]
  );

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, accountResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAccounts(accountResult.data);
      setAllGroups(groupResult.data);
    } catch {
      setBranches([]);
      setAccounts([]);
      setAllGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || chequeId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await issuedChequeApi.get(chequeId);
        if (!cancelled) setInitialValues(recordToIssuedChequeForm(record));
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load issued cheque.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, chequeId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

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
        description="Transactions → Members → Issued Cheques"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const payload = buildIssuedChequePayload(values);
          try {
            if (isEdit && chequeId) {
              await issuedChequeApi.update(chequeId, payload);
              setSuccessMessage('cheque status updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            await issuedChequeApi.create(payload);
            setSuccessMessage('Issued cheque inserted successfully.');
            helpers.resetForm({ values: emptyIssuedChequeForm() });
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save issued cheque.'));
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

            <div className="member-receipt-panel">
              <h6 className="member-receipt-panel-title">
                {isEdit ? 'Edit Cheque Status' : 'Issued Cheque Entry'}
              </h6>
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
                    Bank A/C <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="bankAccountId"
                    className="form-select"
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      const accountId = event.target.value;
                      void setFieldValue('bankAccountId', accountId);
                      const account = bankAccounts.find(
                        (row) => String(row.accountId) === accountId
                      );
                      void setFieldValue('bankAccountName', account?.accountName ?? '');
                      if (account?.accountName && !values.bankName) {
                        void setFieldValue('bankName', account.accountName);
                      }
                    }}
                  >
                    <option value="">Select</option>
                    {bankAccounts.map((account) => (
                      <option key={account.accountId} value={String(account.accountId)}>
                        {account.accountName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="bankAccountId"
                    component="div"
                    className="text-danger small"
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Bank Name</label>
                  <Field name="bankName" className="form-control" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Place</label>
                  <Field name="placeName" className="form-control" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Subscriber</label>
                  <Field name="subscriberName" className="form-control" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Cheque Number <span className="text-danger">*</span>
                  </label>
                  <Field name="chequeNumber" className="form-control" disabled={isEdit} />
                  <ErrorMessage
                    name="chequeNumber"
                    component="div"
                    className="text-danger small"
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Cheque Date</label>
                  <Field name="chequeDate" type="date" className="form-control" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Amount</label>
                  <Field name="amount" className="form-control" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Chit Group</label>
                  <Field as="select" name="groupId" className="form-select">
                    <option value="">Select</option>
                    {groupsForBranch(values.branchId).map((group) => (
                      <option key={group.groupId} value={String(group.groupId)}>
                        {group.groupCode || group.groupName}
                      </option>
                    ))}
                  </Field>
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Chit / Ticket No</label>
                  <Field name="ticketNumber" className="form-control" />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">
                    Status <span className="text-danger">*</span>
                  </label>
                  <Field as="select" name="chequeStatus" className="form-select">
                    {ISSUED_CHEQUE_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="chequeStatus"
                    component="div"
                    className="text-danger small"
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label">Status Date</label>
                  <Field name="statusDate" type="date" className="form-control" />
                </div>

                <div className="col-12">
                  <label className="form-label">Remarks</label>
                  <Field as="textarea" name="remarks" className="form-control" rows={2} />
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
                {isEdit ? 'Update' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting || (!dirty && !successMessage)}
                onClick={() => {
                  setSuccessMessage(null);
                  resetForm({
                    values: isEdit ? initialValues : emptyIssuedChequeForm(),
                  });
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
