import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Layers3, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  buildCostCategoryEntryPayload,
  costCategoryApi,
  emptyCostCategoryEntry,
  type CostCategoryDetail,
  type CostCategoryEntryValues,
} from '../../services/costCategoryService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/cost-categories';

type FormMode = 'create' | 'edit' | 'view';

type CostCategoryFormPageProps = {
  mode: FormMode;
  categoryId?: number;
};

const schema = Yup.object({
  categoryName: Yup.string().trim().required('Cost category is required').max(150),
  expenseLedgerAccountId: Yup.string().required('Account is required'),
});

export default function CostCategoryFormPage({ mode, categoryId }: CostCategoryFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [detail, setDetail] = useState<CostCategoryDetail | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Cost Category'
      : mode === 'edit'
        ? 'Edit Cost Category'
        : 'Cost Category Entry';

  const description =
    mode === 'edit'
      ? 'Update the cost category name and linked expense account.'
      : mode === 'view'
        ? 'View cost category details.'
        : 'Create a cost category linked to an expense ledger account.';

  const loadAccounts = useCallback(async () => {
    try {
      const result = await accountApi.list({ page: 1, pageSize: 500, status: 'Active' });
      setAccounts(result.data ?? []);
    } catch {
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    if (!isEdit || !categoryId || Number.isNaN(categoryId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await costCategoryApi.get(categoryId);
        if (!cancelled) setDetail(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load cost category.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [categoryId, isEdit]);

  const initialValues = useMemo((): CostCategoryEntryValues => {
    if (!detail) return emptyCostCategoryEntry();
    return {
      categoryName: detail.categoryName ?? '',
      expenseLedgerAccountId: detail.expenseLedgerAccountId
        ? String(detail.expenseLedgerAccountId)
        : '',
    };
  }, [detail]);

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading cost category...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Cost Category List" />
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <PageHeader
        title={title}
        description={description}
        backTo={LIST_PATH}
        backLabel="Back to Cost Category List"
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
            const payload = buildCostCategoryEntryPayload(values);
            if (mode === 'edit' && categoryId) {
              await costCategoryApi.update(categoryId, payload);
              setSuccessMessage('Cost category updated successfully.');
            } else {
              await costCategoryApi.create(payload);
              setSuccessMessage('Cost category saved successfully.');
              helpers.resetForm({ values: emptyCostCategoryEntry() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save cost category.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, resetForm, dirty }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <Layers3 size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Cost Category Details</h3>
                  <p className="emp-entry-card-sub mb-0">Category name and expense account</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Cost Category <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="categoryName"
                    className="form-control"
                    placeholder="Enter cost category name"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="categoryName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Account <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="expenseLedgerAccountId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">Select account</option>
                    {accounts.map((item) => (
                      <option key={item.accountId} value={item.accountId}>
                        {item.accountName}
                        {item.accountCode ? ` (${item.accountCode})` : ''}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="expenseLedgerAccountId"
                    component="div"
                    className="text-danger small"
                  />
                </div>
              </div>
            </div>

            {status ? <div className="alert alert-danger py-2 mb-3">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-3">{successMessage}</div>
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
                    values: mode === 'edit' ? initialValues : emptyCostCategoryEntry(),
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