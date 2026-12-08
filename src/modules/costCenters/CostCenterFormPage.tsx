import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Building2, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { costCategoryApi, type CostCategoryRecord } from '../../services/costCategoryService';
import {
  buildCostCenterEntryPayload,
  costCenterApi,
  emptyCostCenterEntry,
  type CostCenterEntryValues,
  type CostCenterRecord,
} from '../../services/costCenterService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/cost-centers';

type FormMode = 'create' | 'edit' | 'view';

type CostCenterFormPageProps = {
  mode: FormMode;
  costCenterId?: number;
};

const schema = Yup.object({
  costCenterName: Yup.string().trim().required('Cost center is required').max(150),
  costCategoryId: Yup.string().required('Cost category is required'),
  defaultAccountId: Yup.string().nullable(),
});

export default function CostCenterFormPage({ mode, costCenterId }: CostCenterFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [categories, setCategories] = useState<CostCategoryRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [detail, setDetail] = useState<CostCenterRecord | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Cost Center'
      : mode === 'edit'
        ? 'Edit Cost Center'
        : 'Cost Center Entry';

  const description =
    mode === 'edit'
      ? 'Update cost center name, category, and linked account.'
      : mode === 'view'
        ? 'View cost center details.'
        : 'Create a cost center with category and optional default account.';

  const loadLookups = useCallback(async () => {
    try {
      const [categoryResult, accountResult] = await Promise.all([
        costCategoryApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
      ]);
      setCategories(categoryResult.data ?? []);
      setAccounts(accountResult.data ?? []);
    } catch {
      setCategories([]);
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !costCenterId || Number.isNaN(costCenterId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await costCenterApi.get(costCenterId);
        if (!cancelled) setDetail(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load cost center.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [costCenterId, isEdit]);

  const initialValues = useMemo((): CostCenterEntryValues => {
    if (!detail) return emptyCostCenterEntry();
    return {
      costCenterName: detail.costCenterName ?? '',
      costCategoryId: detail.costCategoryId ? String(detail.costCategoryId) : '',
      defaultAccountId: detail.defaultAccountId ? String(detail.defaultAccountId) : '',
    };
  }, [detail]);

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading cost center...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Cost Centers List" />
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
        backLabel="Back to Cost Centers List"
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
            const payload = buildCostCenterEntryPayload(values);
            if (mode === 'edit' && costCenterId) {
              await costCenterApi.update(costCenterId, payload);
              setSuccessMessage('Cost center updated successfully.');
            } else {
              await costCenterApi.create(payload);
              setSuccessMessage('Cost center saved successfully.');
              helpers.resetForm({ values: emptyCostCenterEntry() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save cost center.'));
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
                  <Building2 size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Cost Center Details</h3>
                  <p className="emp-entry-card-sub mb-0">Name, category, and account mapping</p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Cost Center <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="costCenterName"
                    className="form-control"
                    placeholder="Enter cost center name"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="costCenterName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Cost Category <span className="text-danger">*</span>
                  </label>
                  <Field
                    as="select"
                    name="costCategoryId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">Select cost category</option>
                    {categories.map((item) => (
                      <option key={item.categoryId} value={item.categoryId}>
                        {item.categoryName}
                        {item.status === 'Inactive' ? ' (Inactive)' : ''}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="costCategoryId"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Account</label>
                  <Field
                    as="select"
                    name="defaultAccountId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">Select account (optional)</option>
                    {accounts.map((item) => (
                      <option key={item.accountId} value={item.accountId}>
                        {item.accountName}
                        {item.accountCode ? ` (${item.accountCode})` : ''}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="defaultAccountId"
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
                  resetForm({ values: mode === 'edit' ? initialValues : emptyCostCenterEntry() });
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