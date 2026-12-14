/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account budget entry page for the account budgets.
 */
import { Formik, Form, Field } from 'formik';
import { CalendarRange, IndianRupee, Search, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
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

const LIST_PATH = '/masters/account-budgets';

const schema = Yup.object({
  branchId: Yup.string().required('Branch name is required'),
  ledgerAccountId: Yup.string().required('Account name is required'),
  months: Yup.object(
    Object.fromEntries(
      FY_MONTH_KEYS.map((key) => [
        key,
        Yup.string()
          .nullable()
          .test('amount', 'Enter a valid amount', (value) => !value || /^\d{1,12}(\.\d{1,2})?$/.test(value)),
      ])
    )
  ),
});

/*
 * This function is used to define the fyStartYear type.
*/
const fyStartYear = (year?: FinancialYearOption | null) => {
  if (!year) return new Date().getFullYear();
  const fromCode = year.yearCode?.match(/(\d{4})/);
  if (fromCode) return Number(fromCode[1]);
  const fromName = year.yearName?.match(/(\d{4})/);
  if (fromName) return Number(fromName[1]);
  return new Date().getFullYear();
};

/*
 * This function is used to define the formatMoney type.
*/
const formatMoney = (value: number) =>
  value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * This function is used to define the AccountBudgetEntryPage type.
*/
export default function AccountBudgetEntryPage() {
  const navigate = useNavigate();
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [budgetId, setBudgetId] = useState<number | null>(null);
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [loadingLookups, setLoadingLookups] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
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
      const active = years.find((item) => item.status === 'Active') ?? years[0] ?? null;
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

  return (
    <MasterFormShell
      icon={<Wallet size={18} />}
      title="Account Budget Entry"
      subtitle="Create year-wise monthly budget details by branch and account."
      listPath={LIST_PATH}
    >
      {loadingLookups ? (
        <MasterFormState loading />
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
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
              const payload = buildAccountBudgetEntryPayload(values, account.accountName, labels);
              if (budgetId) {
                await accountBudgetApi.update(budgetId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Budget for "${account.accountName}" updated successfully.` },
                });
              } else {
                await accountBudgetApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Budget for "${account.accountName}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save account budget.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, setValues, isSubmitting, status, dirty }) => {
            const labels = buildFyMonthLabels(
              fyStartYear(
                financialYears.find(
                  (item) => String(item.financialYearId) === values.financialYearId
                ) ?? selectedFy
              )
            );
            const annualTotal = FY_MONTH_KEYS.reduce(
              (sum, key) => sum + (Number(values.months?.[key] ?? 0) || 0),
              0
            );

            const resetDetails = () => {
              setDetailsLoaded(false);
              setBudgetId(null);
            };

            const loadDetails = async () => {
              if (!values.branchId || !values.ledgerAccountId) return;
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
                    const key = FY_MONTH_KEYS.includes(
                      row.periodKey as (typeof FY_MONTH_KEYS)[number]
                    )
                      ? row.periodKey
                      : FY_MONTH_KEYS[(row.periodOrder || 1) - 1];
                    if (key) months[key] = String(row.budgetAmount ?? 0);
                  }
                  setBudgetId(detail.budgetId);
                } else {
                  setBudgetId(null);
                }
                await setValues({ ...values, months });
                setDetailsLoaded(true);
              } catch {
                setBudgetId(null);
                await setValues({ ...values, months: emptyFyMonthAmounts() });
                setDetailsLoaded(true);
              } finally {
                setLoadingDetails(false);
              }
            };

            return (
              <Form noValidate>
                <MasterSection icon={<Wallet size={14} />} title="Budget Details">
                  <div className="row g-2 g-md-3 align-items-end">
                    <div className="col-12 col-md-6 col-lg-3">
                      <ReqLabel required htmlFor="branchId">
                        Branch Name
                      </ReqLabel>
                      <Field
                        as="select"
                        id="branchId"
                        name="branchId"
                        className="form-select"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('branchId', event.target.value);
                          resetDetails();
                        }}
                      >
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={branch.branchID}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <MasterFieldError name="branchId" />
                    </div>
                    <div className="col-12 col-md-6 col-lg-4">
                      <ReqLabel required htmlFor="ledgerAccountId">
                        Account Name
                      </ReqLabel>
                      <Field
                        as="select"
                        id="ledgerAccountId"
                        name="ledgerAccountId"
                        className="form-select"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('ledgerAccountId', event.target.value);
                          resetDetails();
                        }}
                      >
                        <option value="">Select account</option>
                        {accounts.map((account) => (
                          <option key={account.accountId} value={account.accountId}>
                            {account.accountName}
                          </option>
                        ))}
                      </Field>
                      <MasterFieldError name="ledgerAccountId" />
                    </div>
                    <div className="col-12 col-md-6 col-lg-3">
                      <ReqLabel htmlFor="financialYearId">Financial Year</ReqLabel>
                      <Field
                        as="select"
                        id="financialYearId"
                        name="financialYearId"
                        className="form-select"
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('financialYearId', event.target.value);
                          resetDetails();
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
                    <div className="col-12 col-md-6 col-lg-2">
                      <button
                        type="button"
                        className="sc-btn sc-btn--soft-primary w-100 justify-content-center"
                        disabled={loadingDetails || !values.branchId || !values.ledgerAccountId}
                        onClick={() => void loadDetails()}
                      >
                        <Search size={15} />
                        {loadingDetails ? 'Loading...' : 'Get Details'}
                      </button>
                    </div>
                  </div>
                  {detailsLoaded ? (
                    <div className="mt-2">
                      <span className={`mc-badge ${budgetId ? 'is-warning' : 'is-success'}`}>
                        {budgetId ? 'Existing budget — editing' : 'New budget'}
                      </span>
                    </div>
                  ) : null}
                </MasterSection>

                <MasterSection
                  icon={<CalendarRange size={14} />}
                  title="Month-wise Budget"
                  hint={
                    detailsLoaded
                      ? 'Enter the monthly budget amount for each month of the financial year.'
                      : 'Select branch and account, then click Get Details to edit monthly amounts.'
                  }
                >
                  <div className="row g-2 g-md-3">
                    {FY_MONTH_KEYS.map((key, index) => (
                      <div key={key} className="col-6 col-md-4 col-lg-3">
                        <ReqLabel htmlFor={`months.${key}`}>{labels[index]}</ReqLabel>
                        <div className="input-group">
                          <span className="input-group-text">
                            <IndianRupee size={13} />
                          </span>
                          <Field
                            id={`months.${key}`}
                            name={`months.${key}`}
                            inputMode="decimal"
                            className="form-control text-end"
                            placeholder="0.00"
                            disabled={!detailsLoaded || isSubmitting}
                          />
                        </div>
                        <MasterFieldError name={`months.${key}`} />
                      </div>
                    ))}
                  </div>
                  <div className="d-flex justify-content-end mt-3">
                    <div className="mc-stat is-blue" style={{ minWidth: 240 }}>
                      <span>Annual Budget</span>
                      <strong>₹ {formatMoney(annualTotal)}</strong>
                    </div>
                  </div>
                </MasterSection>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status as string | null}
                  onCancel={() => {
                    if (dirty && !window.confirm('Discard unsaved changes?')) return;
                    navigate(LIST_PATH);
                  }}
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
