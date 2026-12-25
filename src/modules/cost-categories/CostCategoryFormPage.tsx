/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost category form page for the cost categories.
 */
import { Formik, Form, Field } from 'formik';
import { FolderTree } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  buildCostCategoryEntryPayload,
  costCategoryApi,
  emptyCostCategoryEntry,
  type CostCategoryDetail,
  type CostCategoryEntryValues,
} from '../../services/costCategoryService';

const LIST_PATH = '/masters/cost-categories';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the CostCategoryFormPageProps type.
*/
type CostCategoryFormPageProps = {
  mode: FormMode;
  categoryId?: number;
};

const schema = Yup.object({
  categoryName: Yup.string()
    .trim()
    .required('Cost category is required')
    .min(2, 'Enter at least 2 characters')
    .max(150, 'Maximum 150 characters'),
  expenseLedgerAccountId: Yup.string().required('Account is required'),
});

/*
 * This function is used to define the CostCategoryFormPage type.
*/
export default function CostCategoryFormPage({ mode, categoryId }: CostCategoryFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [detail, setDetail] = useState<CostCategoryDetail | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Cost Category'
      : mode === 'edit'
        ? 'Edit Cost Category'
        : 'Cost Category Entry';

  const subtitle =
    mode === 'edit'
      ? 'Update the cost category name and linked expense account.'
      : mode === 'view'
        ? 'Cost category details.'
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

  return (
    <MasterFormShell
      codeEntity="costCategory"
      codeRecordId={categoryId}
      uniqueCodeLabel="Category Code"
      uniqueCode={detail?.categoryCode}
      icon={<FolderTree size={18} />}
      title={title}
      subtitle={subtitle}
      listPath={LIST_PATH}
    >
      {loading || loadError ? (
        <MasterFormState loading={loading} error={loadError} />
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const payload = buildCostCategoryEntryPayload(values);
              const name = values.categoryName.trim();
              if (mode === 'edit' && categoryId) {
                await costCategoryApi.update(categoryId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Cost category "${name}" updated successfully.` },
                });
              } else {
                await costCategoryApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Cost category "${name}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save cost category.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, dirty }) => (
            <Form noValidate>
              <MasterSection icon={<FolderTree size={14} />} title="Cost Category Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6">
                    <ReqLabel required htmlFor="categoryName">
                      Cost Category
                    </ReqLabel>
                    <Field
                      id="categoryName"
                      name="categoryName"
                      className="form-control"
                      placeholder="Enter cost category name"
                      maxLength={150}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="categoryName" />
                  </div>
                  <div className="col-12 col-md-6">
                    <ReqLabel required htmlFor="expenseLedgerAccountId">
                      Expense Ledger Account
                    </ReqLabel>
                    <Field
                      as="select"
                      id="expenseLedgerAccountId"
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
                    <MasterFieldError name="expenseLedgerAccountId" />
                  </div>
                </div>
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status as string | null}
                onCancel={() => {
                  if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
                  navigate(LIST_PATH);
                }}
              />
            </Form>
          )}
        </Formik>
      )}
    </MasterFormShell>
  );
}
