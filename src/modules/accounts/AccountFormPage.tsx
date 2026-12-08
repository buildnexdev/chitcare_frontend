import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, MapPin, Save, WalletCards, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import {
  accountApi,
  buildAccountEntryPayload,
  detailToAccountEntry,
  emptyAccountEntry,
  TAX_TYPES,
  type AccountDetail,
  type AccountEntryBranchRow,
  type AccountEntryValues,
} from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/accounts';

type FormMode = 'create' | 'edit' | 'view';

type AccountFormPageProps = {
  mode: FormMode;
  accountId?: number;
};

const schema = Yup.object({
  accountName: Yup.string().trim().required('Account name is required').max(100),
  accountGroupId: Yup.string().required('Account group is required'),
  accessMode: Yup.string().oneOf(['All', 'Limited']).required(),
  email: Yup.string().trim().email('Enter a valid email').nullable(),
  branchRows: Yup.array().when('accessMode', {
    is: 'Limited',
    then: (branchSchema) =>
      branchSchema.test(
        'one-selected',
        'Select at least one branch for limited access',
        (rows) => (rows ?? []).some((row) => Boolean((row as AccountEntryBranchRow).selected))
      ),
    otherwise: (branchSchema) => branchSchema,
  }),
});

const toBranchRows = (branches: BranchRecord[]): AccountEntryBranchRow[] =>
  branches.map((branch) => ({
    branchId: branch.branchID,
    branchName: branch.branchName,
    branchCode: branch.branchCode ?? '',
    selected: false,
    openingBalance: '0',
    balanceType: 'Dr',
  }));

export default function AccountFormPage({ mode, accountId }: AccountFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [groups, setGroups] = useState<AccountGroupRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [detail, setDetail] = useState<AccountDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title =
    mode === 'view' ? 'View Account' : mode === 'edit' ? 'Edit Account' : 'Account Creation';

  const loadLookups = useCallback(async () => {
    try {
      const [groupResult, branchResult] = await Promise.all([
        accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        branchApi.list({ page: 1, pageSize: 200 }),
      ]);
      setGroups(groupResult.data ?? []);
      setBranches(branchResult.data ?? []);
    } catch {
      setGroups([]);
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !accountId || Number.isNaN(accountId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await accountApi.get(accountId);
        if (!cancelled) setDetail(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load account.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId, isEdit]);

  const initialValues = useMemo((): AccountEntryValues => {
    if (detail && branches.length) {
      return detailToAccountEntry(detail, branches);
    }
    return {
      ...emptyAccountEntry(),
      branchRows: toBranchRows(branches),
    };
  }, [detail, branches]);

  if (loading || (isEdit && !detail && !loadError)) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading account...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to list" />
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <PageHeader
        title={title}
        description="Create account name under an account group with branch access and contact details."
        backTo={LIST_PATH}
        backLabel="Back to Accounts List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = buildAccountEntryPayload(values);
            if (mode === 'edit' && accountId) {
              await accountApi.update(accountId, payload);
              setSuccessMessage('Account updated successfully.');
            } else {
              await accountApi.create(payload);
              setSuccessMessage('Account saved successfully.');
              helpers.resetForm({
                values: {
                  ...emptyAccountEntry(),
                  branchRows: toBranchRows(branches),
                },
              });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save account.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty, errors, touched }) => (
          <Form className="emp-entry-form" style={{ maxWidth: 1100 }}>
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <WalletCards size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Accounts Details</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Account name, group, tax type, and branch access
                  </p>
                </div>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Account Name <span className="text-danger">*</span>
                  </label>
                  <Field name="accountName" className="form-control" disabled={readOnly} />
                  <ErrorMessage name="accountName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Account Group <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="accountGroupId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">Select account group</option>
                    {groups.map((group) => (
                      <option key={group.groupId} value={group.groupId}>
                        {group.groupName}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="accountGroupId"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Tax Type</label>
                  <Field as="select" name="taxType" className="form-select" disabled={readOnly}>
                    {TAX_TYPES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="col-12">
                  <label className="form-label d-block">Branch Access</label>
                  <div className="d-flex flex-wrap gap-3">
                    <label className="form-check">
                      <input
                        type="radio"
                        className="form-check-input"
                        checked={values.accessMode === 'All'}
                        disabled={readOnly}
                        onChange={() => void setFieldValue('accessMode', 'All')}
                      />
                      <span className="form-check-label">Accessible To All Branches</span>
                    </label>
                    <label className="form-check">
                      <input
                        type="radio"
                        className="form-check-input"
                        checked={values.accessMode === 'Limited'}
                        disabled={readOnly}
                        onChange={() => void setFieldValue('accessMode', 'Limited')}
                      />
                      <span className="form-check-label">Limited Access</span>
                    </label>
                  </div>
                </div>
              </div>

              {values.accessMode === 'Limited' ? (
                <div className="table-responsive mt-3">
                  <table className="table table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: 44 }} />
                        <th>Branch Name</th>
                        <th style={{ width: 180 }}>Opening Balance</th>
                        <th style={{ width: 110 }}>Dr/Cr</th>
                      </tr>
                    </thead>
                    <tbody>
                      {values.branchRows.map((row, index) => (
                        <tr key={row.branchId}>
                          <td>
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={row.selected}
                              disabled={readOnly}
                              onChange={(event) =>
                                void setFieldValue(
                                  `branchRows[${index}].selected`,
                                  event.target.checked
                                )
                              }
                            />
                          </td>
                          <td>
                            <div className="fw-semibold">{row.branchName}</div>
                            <div className="text-muted small">{row.branchCode}</div>
                          </td>
                          <td>
                            <Field
                              name={`branchRows[${index}].openingBalance`}
                              type="number"
                              step="0.01"
                              className="form-control"
                              disabled={readOnly || !row.selected}
                            />
                          </td>
                          <td>
                            <Field
                              as="select"
                              name={`branchRows[${index}].balanceType`}
                              className="form-select"
                              disabled={readOnly || !row.selected}
                            >
                              <option value="Dr">Dr</option>
                              <option value="Cr">Cr</option>
                            </Field>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {touched.branchRows && typeof errors.branchRows === 'string' ? (
                    <div className="text-danger small mt-1">{errors.branchRows}</div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <MapPin size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Accounts Address Details</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Contact person, address, tax numbers, and analysis flags
                  </p>
                </div>
              </div>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">PersonName</label>
                  <Field name="personName" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-12">
                  <label className="form-label">Address1</label>
                  <Field name="address1" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-12">
                  <label className="form-label">Address2</label>
                  <Field name="address2" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-12">
                  <label className="form-label">Address3</label>
                  <Field name="address3" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Pin/Zip Code</label>
                  <Field name="pincode" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone</label>
                  <Field name="phone" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email ID</label>
                  <Field name="email" className="form-control" disabled={readOnly} />
                  <ErrorMessage name="email" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">CST No</label>
                  <Field name="cstNo" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">TIN No</label>
                  <Field name="tinNo" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">MFL No</label>
                  <Field name="mflNo" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Service Tax No</label>
                  <Field name="serviceTaxNo" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">PAN No</label>
                  <Field name="panNo" className="form-control" disabled={readOnly} />
                </div>
                <div className="col-md-6">
                  <label className="form-label d-block">Bill To Bill Adjustment</label>
                  <div className="d-flex gap-3">
                    {(['Yes', 'No'] as const).map((option) => (
                      <label key={option} className="form-check">
                        <input
                          type="radio"
                          className="form-check-input"
                          checked={values.billToBillAdjustment === option}
                          disabled={readOnly}
                          onChange={() => void setFieldValue('billToBillAdjustment', option)}
                        />
                        <span className="form-check-label">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="col-md-6">
                  <label className="form-label d-block">Cost Cen. Analysis</label>
                  <div className="d-flex gap-3">
                    {(['Yes', 'No'] as const).map((option) => (
                      <label key={option} className="form-check">
                        <input
                          type="radio"
                          className="form-check-input"
                          checked={values.costCenterAnalysis === option}
                          disabled={readOnly}
                          onChange={() => void setFieldValue('costCenterAnalysis', option)}
                        />
                        <span className="form-check-label">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-0">{successMessage}</div>
            ) : null}

            <div className="emp-entry-actions">
              {!readOnly ? (
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                disabled={isSubmitting}
                onClick={() => {
                  if (readOnly) {
                    navigate(LIST_PATH);
                    return;
                  }
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({
                    values:
                      mode === 'edit'
                        ? initialValues
                        : { ...emptyAccountEntry(), branchRows: toBranchRows(branches) },
                  });
                  setSuccessMessage(null);
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4"
              >
                <List size={15} />
                Go To List
              </Link>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
