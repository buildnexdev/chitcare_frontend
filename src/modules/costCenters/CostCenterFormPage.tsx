/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost center form page for the cost centers.
 */
import { Formik, Form, Field } from 'formik';
import { Target } from 'lucide-react';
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
import { costCategoryApi, type CostCategoryRecord } from '../../services/costCategoryService';
import {
  buildCostCenterEntryPayload,
  costCenterApi,
  emptyCostCenterEntry,
  type CostCenterEntryValues,
  type CostCenterRecord,
} from '../../services/costCenterService';

const LIST_PATH = '/masters/cost-centers';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the CostCenterFormPageProps type.
*/
type CostCenterFormPageProps = {
  mode: FormMode;
  costCenterId?: number;
};

const schema = Yup.object({
  costCenterName: Yup.string()
    .trim()
    .required('Cost center is required')
    .min(2, 'Enter at least 2 characters')
    .max(150, 'Maximum 150 characters'),
  costCategoryId: Yup.string().required('Cost category is required'),
  defaultAccountId: Yup.string().nullable(),
});

/*
 * This function is used to define the CostCenterFormPage type.
*/
export default function CostCenterFormPage({ mode, costCenterId }: CostCenterFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [categories, setCategories] = useState<CostCategoryRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [detail, setDetail] = useState<CostCenterRecord | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const title =
    mode === 'view' ? 'View Cost Center' : mode === 'edit' ? 'Edit Cost Center' : 'Cost Center Entry';

  const subtitle =
    mode === 'edit'
      ? 'Update cost center name, category and linked account.'
      : mode === 'view'
        ? 'Cost center details.'
        : 'Create a cost center with a category and optional default account.';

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

  return (
    <MasterFormShell
      codeEntity="costCenter"
      codeRecordId={costCenterId}
      uniqueCodeLabel="Cost Center Code"
      uniqueCode={detail?.costCenterCode}
      icon={<Target size={18} />}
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
              const payload = buildCostCenterEntryPayload(values);
              const name = values.costCenterName.trim();
              if (mode === 'edit' && costCenterId) {
                await costCenterApi.update(costCenterId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Cost center "${name}" updated successfully.` },
                });
              } else {
                await costCenterApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Cost center "${name}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save cost center.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, dirty }) => (
            <Form noValidate>
              <MasterSection icon={<Target size={14} />} title="Cost Center Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="costCenterName">
                      Cost Center
                    </ReqLabel>
                    <Field
                      id="costCenterName"
                      name="costCenterName"
                      className="form-control"
                      placeholder="Enter cost center name"
                      maxLength={150}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="costCenterName" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="costCategoryId">
                      Cost Category
                    </ReqLabel>
                    <Field
                      as="select"
                      id="costCategoryId"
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
                    <MasterFieldError name="costCategoryId" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel htmlFor="defaultAccountId">Default Account</ReqLabel>
                    <Field
                      as="select"
                      id="defaultAccountId"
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
                    <MasterFieldError name="defaultAccountId" />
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
