import { Formik, Form, Field, ErrorMessage } from 'formik';
import { CalendarRange, Save, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountBudgetApi,
  buildAccountBudgetEntryPayload,
  buildFyMonthLabels,
  emptyAccountBudgetEntry,
  emptyFyMonthAmounts,
  FY_MONTH_KEYS,
  type AccountBudgetEntryValues,
  type FinancialYearOption,
} from '../../services/accountBudgetService';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/account-budgets';

const schema = Yup.object({
  branchId: Yup.string().required('Branch name is required'),
  ledgerAccountId: Yup.string().required('Account name is required'),
});

const fyStartYear = (year?: FinancialYearOption | null) => {
  if (!year) return new Date().getFullYear();
  const fromCode = year.yearCode?.match(/(\d{4})/);
  if (fromCode) return Number(fromCode[1]);
  const fromName = year.yearName?.match(/(\d{4})/);
  if (fromName) return Number(fromName[1]);
  return new Date().getFullYear();
};

export default function AccountBudgetEntryPage() {
  const navigate = useNavigate();
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [budgetId, setBudgetId] = useState<number | null>(null);
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [loadingLookups, setLoadingLookups] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [initialValues, setInitialValues] = useState<AccountBudgetEntryValues>(
    emptyAccountBudgetEntry()
  );

  const loadLookups = useCallback(async () => {
    setLoadingLookups(true);
    try {
      const [branchResult, accountResult, meta] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
        accountBudgetApi.meta(),
      ]);
      setBranches(branchResult.data ?? []);
      setAccounts(accountResult.data ?? []);
      const years = meta.financialYears ?? [];
      setFinancialYears(years);
      const active =
        years.find((item) => item.status === 'Active') ?? years[0] ?? null;
      setInitialValues((current) => ({
        ...current,
        financialYearId: active ? String(active.financialYearId) : '',
      }));
    } catch {
      setBranches([]);
      setAccounts([]);
      setFinancialYears([]);
    } finally {
      setLoadingLookups(false);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  const selectedFy = useMemo(
    () =>
      financialYears.find(
        (item) => String(item.financialYearId) === initialValues.financialYearId
      ) ?? null,
    [financialYears, initialValues.financialYearId]
  );

  if (loadingLookups) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading account budget...</p>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <PageHeader
        title="Account Budget"
        description="Create year-wise monthly budget details by branch and account."
        backTo={LIST_PATH}
        backLabel="Back to Account Budget List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          helpers.setStatus(null);
          const account = accounts.find(
            (item) => String(item.accountId) === values.ledgerAccountId
          );
          if (!account) {
            helpers.setStatus('Select a valid account.');
            helpers.setSubmitting(false);
            return;
          }
          if (!detailsLoaded) {
            helpers.setStatus('Click Get Details before saving monthly budget values.');
            helpers.setSubmitting(false);
            return;
          }
          try {
            const labels = buildFyMonthLabels(
              fyStartYear(
                financialYears.find(
                  (item) => String(item.financialYearId) === values.financialYearId
                ) ?? selectedFy
              )
            );
            const payload = buildAccountBudgetEntryPayload(
              values,
              account.accountName,
              labels
            );
            if (budgetId) {
              await accountBudgetApi.update(budgetId, payload);
              setSuccessMessage('Account budget updated successfully.');
            } else {
              const created = await accountBudgetApi.create(payload);
              setBudgetId(created.budgetId);
              setSuccessMessage('Account budget saved successfully.');
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save account budget.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, setValues, isSubmitting, status, resetForm }) => {
          const labels = buildFyMonthLabels(
            fyStartYear(
              financialYears.find(
                (item) => String(item.financialYearId) === values.financialYearId
              ) ?? selectedFy
            )
          );

          const loadDetails = async () => {
            setSuccessMessage(null);
            if (!values.branchId || !values.ledgerAccountId) {
              return;
            }
            setLoadingDetails(true);
            try {
              const detail = await accountBudgetApi.lookup({
                branchId: Number(values.branchId),
                ledgerAccountId: Number(values.ledgerAccountId),
                financialYearId: values.financialYearId
                  ? Number(values.financialYearId)
                  : undefined,
              });
              const months = emptyFyMonthAmounts();
              if (detail?.allocations?.length) {
                for (const row of detail.allocations) {
                  const key = FY_MONTH_KEYS.includes(row.periodKey as (typeof FY_MONTH_KEYS)[number])
                    ? row.periodKey
                    : FY_MONTH_KEYS[(row.periodOrder || 1) - 1];
                  if (key) months[key] = String(row.budgetAmount ?? 0);
                }
                setBudgetId(detail.budgetId);
              } else {
                setBudgetId(null);
              }
              await setValues({
                ...values,
                months,
              });
              setDetailsLoaded(true);
            } catch {
              setBudgetId(null);
              await setValues({
                ...values,
                months: emptyFyMonthAmounts(),
              });
              setDetailsLoaded(true);
            } finally {
              setLoadingDetails(false);
            }
          };

          return (
            <Form className="emp-entry-form" style={{ maxWidth: 980 }}>
              <div className="emp-entry-card">
                <div className="emp-entry-card-head">
                  <span className="emp-entry-card-icon">
                    <CalendarRange size={16} />
                  </span>
                  <div>
                    <h3 className="emp-entry-card-title">Account Budget Details</h3>
                    <p className="emp-entry-card-sub mb-0">
                      Select branch and account, then load monthly budget rows
                    </p>
                  </div>
                </div>

                <div className="row g-3 align-items-end">
                  <div className="col-md-3">
                    <label className="form-label">
                      Branch Name <span className="text-danger">*</span>
                    </label>
                    <Field
                      as="select"
                      name="branchId"
                      className="form-select"
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('branchId', event.target.value);
                        setDetailsLoaded(false);
                        setBudgetId(null);
                      }}
                    >
                      <option value="">Select branch</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={branch.branchID}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                    <ErrorMessage name="branchId" component="div" className="text-danger small" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">
                      Account Name <span className="text-danger">*</span>
                    </label>
                    <Field
                      as="select"
                      name="ledgerAccountId"
                      className="form-select"
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('ledgerAccountId', event.target.value);
                        setDetailsLoaded(false);
                        setBudgetId(null);
                      }}
                    >
                      <option value="">Select account</option>
                      {accounts.map((account) => (
                        <option key={account.accountId} value={account.accountId}>
                          {account.accountName}
                        </option>
                      ))}
                    </Field>
                    <ErrorMessage
                      name="ledgerAccountId"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label">Financial Year</label>
                    <Field
                      as="select"
                      name="financialYearId"
                      className="form-select"
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('financialYearId', event.target.value);
                        setDetailsLoaded(false);
                        setBudgetId(null);
                      }}
                    >
                      <option value="">Active year</option>
                      {financialYears.map((year) => (
                        <option key={year.financialYearId} value={year.financialYearId}>
                          {year.yearName || year.yearCode}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-auto">
                    <button
                      type="button"
                      className="btn btn-success d-inline-flex align-items-center gap-2"
                      disabled={
                        loadingDetails || !values.branchId || !values.ledgerAccountId
                      }
                      onClick={() => void loadDetails()}
                    >
                      <Search size={15} />
                      {loadingDetails ? 'Loading...' : 'Get Details'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="emp-entry-card">
                <div className="emp-entry-card-head">
                  <span className="emp-entry-card-icon">
                    <CalendarRange size={16} />
                  </span>
                  <div>
                    <h3 className="emp-entry-card-title">Month Wise Account Budget Details</h3>
                    <p className="emp-entry-card-sub mb-0">
                      {detailsLoaded
                        ? 'Enter monthly expense amounts for the financial year'
                        : 'Load details first to edit monthly amounts'}
                    </p>
                  </div>
                </div>

                <div className="row g-3">
                  {FY_MONTH_KEYS.map((key, index) => (
                    <div key={key} className="col-md-6">
                      <label className="form-label">
                        {labels[index]} <span className="text-danger">*</span>
                      </label>
                      <Field
                        name={`months.${key}`}
                        type="number"
                        step="0.01"
                        className="form-control"
                        disabled={!detailsLoaded || isSubmitting}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
              {successMessage ? (
                <div className="alert alert-success py-2 mb-0">{successMessage}</div>
              ) : null}

              <div className="emp-entry-actions">
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting || !detailsLoaded}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                  onClick={() => {
                    resetForm({
                      values: {
                        ...emptyAccountBudgetEntry(),
                        financialYearId: values.financialYearId,
                      },
                    });
                    setBudgetId(null);
                    setDetailsLoaded(false);
                    setSuccessMessage(null);
                  }}
                >
                  <X size={15} />
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary px-4"
                  onClick={() => navigate(LIST_PATH)}
                >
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
