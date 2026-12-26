/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account budget entry page for the account budgets.
 */
import { Formik, Form, Field, getIn, type FieldProps } from 'formik';
import { CalendarRange, List, Save, Search, Wallet, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import { FY_KEY } from '../auth/sessionSetup';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountBudgetApi,
  buildAccountBudgetEntryPayload,
  buildFyMonthLabels,
  emptyAccountBudgetEntry,
  emptyFyMonthAmounts,
  FY_MONTH_KEYS,
  type AccountBudgetDetail,
  type AccountBudgetEntryValues,
  type BudgetAllocationRow,
  type FinancialYearOption,
} from '../../services/accountBudgetService';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/chit-group-entry.css';
import '../../styles/account-budget-entry.css';
import '../../styles/list-views.css';

const LIST_PATH = '/masters/account-budgets';

/*
 * This function is used to define the MONTH_LABEL_KEYS type.
*/
const MONTH_LABEL_KEYS: Record<string, (typeof FY_MONTH_KEYS)[number]> = {
  apr: 'FY-M1',
  april: 'FY-M1',
  may: 'FY-M2',
  jun: 'FY-M3',
  june: 'FY-M3',
  jul: 'FY-M4',
  july: 'FY-M4',
  aug: 'FY-M5',
  august: 'FY-M5',
  sep: 'FY-M6',
  sept: 'FY-M6',
  september: 'FY-M6',
  oct: 'FY-M7',
  october: 'FY-M7',
  nov: 'FY-M8',
  november: 'FY-M8',
  dec: 'FY-M9',
  december: 'FY-M9',
  jan: 'FY-M10',
  january: 'FY-M10',
  feb: 'FY-M11',
  february: 'FY-M11',
  mar: 'FY-M12',
  march: 'FY-M12',
};

/*
 * This function is used to define the schema type.
*/
const schema = Yup.object({
  branchId: Yup.string().required('Branch name is required'),
  ledgerAccountId: Yup.string().required('Account name is required'),
  months: Yup.object(
    Object.fromEntries(
      FY_MONTH_KEYS.map((key) => [
        key,
        Yup.string()
          .required('Month amount is required')
          .test('amount', 'Enter a valid amount', (value) =>
            Boolean(value && /^\d{1,12}(\.\d{1,2})?$/.test(value))
          ),
      ])
    )
  ),
});

/*
 * This function is used to define the fyStartYear type.
*/
const fyStartYear = (year?: FinancialYearOption | null) => {
  if (!year) return new Date().getFullYear();
  const fromCode = year.yearCode?.match(/(20\d{2})/);
  if (fromCode) return Number(fromCode[1]);
  const fromName = year.yearName?.match(/(20\d{2})/);
  if (fromName) return Number(fromName[1]);
  return new Date().getFullYear();
};

/*
 * This function is used to define the allocationMonthKey type.
*/
const allocationMonthKey = (row: BudgetAllocationRow) => {
  if (FY_MONTH_KEYS.includes(row.periodKey as (typeof FY_MONTH_KEYS)[number])) {
    return row.periodKey as (typeof FY_MONTH_KEYS)[number];
  }
  const token = String(row.periodLabel ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)[0];
  return MONTH_LABEL_KEYS[token] ?? null;
};

/*
 * This function is used to define the monthsFromAllocations type.
*/
const monthsFromAllocations = (allocations: BudgetAllocationRow[] | undefined) => {
  const months = emptyFyMonthAmounts();
  for (const row of allocations ?? []) {
    const key = allocationMonthKey(row);
    if (key) months[key] = String(row.budgetAmount ?? 0);
  }
  return months;
};

/*
 * This function is used to define the formatMoney type.
*/
const formatMoney = (value: number) =>
  value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * This function is used to define the EntryRow type.
*/
function EntryRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </label>
  );
}

/*
 * This function is used to define the FieldError type.
*/
function FieldError({ name }: { name: string }) {
  return (
    <Field name={name}>
      {({ form }: FieldProps) => {
        const error = getIn(form.errors, name);
        const touched = getIn(form.touched, name);
        return touched && error ? <span className="gr-field-error">{String(error)}</span> : null;
      }}
    </Field>
  );
}

/*
 * This function is used to define the AccountBudgetEntryPage type.
*/
export default function AccountBudgetEntryPage() {
  /* Use navigate */
  const navigate = useNavigate();
  /* Use location */
  const location = useLocation();
  const { budgetId: routeBudgetId } = useParams<{ budgetId?: string }>();
  /* Use mode */
  const mode = location.pathname.endsWith('/view')
    ? 'view'
    : location.pathname.endsWith('/edit')
      ? 'edit'
      : 'create';
  /* Use readOnly */
  const readOnly = mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');
  /* Use budgetIdParam */
  const budgetIdParam = routeBudgetId ? Number(routeBudgetId) : null;

  /* Use branches */
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  /* Use accounts */
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [budgetId, setBudgetId] = useState<number | null>(budgetIdParam);
  const [budgetCode, setBudgetCode] = useState<string | null>(null);
  const [budgetStatus, setBudgetStatus] = useState('Active');
  const [detailsLoaded, setDetailsLoaded] = useState(mode !== 'create');
  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [initialValues, setInitialValues] = useState<AccountBudgetEntryValues>(
    emptyAccountBudgetEntry()
  );

  /* Load page */
  const loadPage = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [branchResult, accountResult, meta] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        accountApi.list({ page: 1, pageSize: 500, status: 'Active' }),
        accountBudgetApi.meta(),
      ]);
      const years = meta.financialYears ?? [];
      setBranches(branchResult.data ?? []);
      setAccounts(accountResult.data ?? []);
      setFinancialYears(years);

      const sessionFy = localStorage.getItem(FY_KEY);
      const active =
        years.find((item) => String(item.financialYearId) === sessionFy) ??
        years.find((item) => item.status === 'Active') ??
        years[0] ??
        null;

      if (mode === 'create') {
        setInitialValues({
          ...emptyAccountBudgetEntry(),
          financialYearId: active ? String(active.financialYearId) : '',
        });
        setDetailsLoaded(false);
        setBudgetId(null);
        setBudgetCode(null);
        return;
      }

      if (!budgetIdParam) {
        setLoadError('Account budget was not found.');
        return;
      }

      const detail: AccountBudgetDetail = await accountBudgetApi.get(budgetIdParam);
      setBudgetId(detail.budgetId);
      setBudgetCode(detail.budgetCode);
      setBudgetStatus(detail.status);
      setDetailsLoaded(true);
      setInitialValues({
        branchId: String(detail.branchId),
        ledgerAccountId: String(detail.ledgerAccountId),
        financialYearId: String(detail.financialYearId),
        months: monthsFromAllocations(detail.allocations),
      });

      if (
        detail.ledgerAccountId &&
        !(accountResult.data ?? []).some((item) => item.accountId === detail.ledgerAccountId)
      ) {
        setAccounts((current) => [
          ...current,
          {
            accountId: detail.ledgerAccountId,
            accountCode: detail.ledgerAccountCode ?? '',
            accountName: detail.ledgerAccountName ?? `Account ${detail.ledgerAccountId}`,
          } as AccountListRecord,
        ]);
      }
    } catch (err: unknown) {
      setLoadError(getApiMessage(err, 'Unable to load account budget.'));
    } finally {
      setLoading(false);
    }
  }, [budgetIdParam, mode]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  /* Selected FY */
  const selectedFy = useMemo(
    () =>
      financialYears.find(
        (item) => String(item.financialYearId) === initialValues.financialYearId
      ) ?? null,
    [financialYears, initialValues.financialYearId]
  );

  /* Title */
  const title =
    mode === 'view' ? 'View Account Budget' : mode === 'edit' ? 'Edit Account Budget' : 'Account Budget';

  /* Loading */
  if (loading) {
    return (
      <div className="cg-entry-page account-budget-entry-page">
        <p className="mb-0">Loading account budget...</p>
      </div>
    );
  }

  /* Load error */
  if (loadError) {
    return (
      <div className="cg-entry-page account-budget-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  return (
    <div className="cg-entry-page account-budget-entry-page">
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        validateOnBlur
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          setFieldValue,
          setValues,
          validateForm,
          setTouched,
          setStatus,
          setSubmitting,
          isSubmitting,
          status,
          dirty,
        }) => {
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
          const monthsLocked = readOnly || !detailsLoaded || budgetStatus === 'Closed';

          const resetDetails = () => {
            if (mode !== 'create') return;
            setDetailsLoaded(false);
            setBudgetId(null);
            setBudgetCode(null);
          };

          const loadDetails = async () => {
            if (!values.branchId || !values.ledgerAccountId) {
              setStatus('Select branch name and account name before Get Details.');
              return;
            }
            setLoadingDetails(true);
            setStatus(null);
            try {
              const detail = await accountBudgetApi.lookup({
                branchId: Number(values.branchId),
                ledgerAccountId: Number(values.ledgerAccountId),
                financialYearId: values.financialYearId
                  ? Number(values.financialYearId)
                  : undefined,
              });
              if (detail?.budgetId) {
                setBudgetId(detail.budgetId);
                setBudgetCode(detail.budgetCode);
                setBudgetStatus(detail.status);
                await setValues({
                  ...values,
                  months: monthsFromAllocations(detail.allocations),
                });
              } else {
                setBudgetId(null);
                setBudgetCode(null);
                setBudgetStatus('Active');
                await setValues({ ...values, months: emptyFyMonthAmounts() });
              }
              setDetailsLoaded(true);
            } catch {
              setBudgetId(null);
              setBudgetCode(null);
              await setValues({ ...values, months: emptyFyMonthAmounts() });
              setDetailsLoaded(true);
            } finally {
              setLoadingDetails(false);
            }
          };

          const saveBudget = async () => {
            if (readOnly || budgetStatus === 'Closed') return;
            setStatus(null);
            if (!detailsLoaded) {
              setStatus('Click Get Details before saving monthly budget values.');
              return;
            }
            const formErrors = await validateForm();
            const errorFields = Object.keys(formErrors);
            if (errorFields.length > 0) {
              await setTouched(
                {
                  branchId: true,
                  ledgerAccountId: true,
                  months: Object.fromEntries(FY_MONTH_KEYS.map((key) => [key, true])),
                },
                false
              );
              setStatus('Please fix the highlighted fields before saving.');
              return;
            }
            const account = accounts.find(
              (item) => String(item.accountId) === values.ledgerAccountId
            );
            if (!account) {
              setStatus('Select a valid account.');
              return;
            }
            setSubmitting(true);
            try {
              const payload = {
                ...buildAccountBudgetEntryPayload(values, account.accountName, labels),
                budgetCode: budgetCode || undefined,
                budgetName:
                  mode === 'edit' && budgetId
                    ? undefined
                    : `${account.accountName} Budget`,
              };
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
              setStatus(getApiMessage(err, 'Unable to save account budget.'));
              setSubmitting(false);
            }
          };

          const leaveForm = () => {
            if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
            navigate(LIST_PATH);
          };

          const renderMonth = (key: (typeof FY_MONTH_KEYS)[number], index: number) => (
            <div key={key} className="budget-month">
              <label className="budget-month-label" htmlFor={`months.${key}`}>
                {labels[index]}
                <em>*</em>
              </label>
              <span className="cg-entry-colon">:</span>
              <Field
                id={`months.${key}`}
                name={`months.${key}`}
                type="text"
                inputMode="decimal"
                disabled={monthsLocked || isSubmitting}
              />
              <FieldError name={`months.${key}`} />
            </div>
          );

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Wallet size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity={mode === 'create' && !budgetId ? 'budget' : undefined}
                  label="Budget Code"
                  value={budgetCode}
                  recordId={budgetId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Wallet size={15} aria-hidden="true" />
                  Account Budget Details
                </h3>
                <div className="budget-lookup-row">
                  <div>
                    <EntryRow label="Branch Name" required>
                      <Field
                        as="select"
                        id="branchId"
                        name="branchId"
                        disabled={readOnly || mode === 'edit'}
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
                    </EntryRow>
                    <FieldError name="branchId" />
                  </div>
                  <div>
                    <EntryRow label="Account Name" required>
                      <Field
                        as="select"
                        id="ledgerAccountId"
                        name="ledgerAccountId"
                        disabled={readOnly || mode === 'edit'}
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
                    </EntryRow>
                    <FieldError name="ledgerAccountId" />
                  </div>
                  {mode === 'create' ? (
                    <button
                      type="button"
                      className="budget-get-btn"
                      disabled={
                        loadingDetails || !values.branchId || !values.ledgerAccountId || readOnly
                      }
                      onClick={() => void loadDetails()}
                    >
                      <Search size={14} />
                      {loadingDetails ? 'Loading...' : 'Get Details'}
                    </button>
                  ) : null}
                </div>
                {detailsLoaded ? (
                  <p className="budget-lookup-note">
                    {budgetId ? 'Existing budget loaded.' : 'New budget for the selected branch and account.'}
                  </p>
                ) : (
                  <p className="budget-lookup-note">
                    Select branch and account, then click Get Details.
                  </p>
                )}
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <CalendarRange size={15} aria-hidden="true" />
                  Month Wise Account Budget Details
                </h3>
                <div className="budget-month-grid">
                  <div>
                    {FY_MONTH_KEYS.slice(0, 6).map((key, index) => renderMonth(key, index))}
                  </div>
                  <div>
                    {FY_MONTH_KEYS.slice(6).map((key, index) => renderMonth(key, index + 6))}
                  </div>
                </div>
                <p className="budget-annual-total">
                  <span>Annual Budget</span>
                  <span>₹ {formatMoney(annualTotal)}</span>
                </p>
              </section>

              <div className="cg-entry-actions">
                <div className="cg-entry-buttons">
                  {!readOnly && canSave && budgetStatus !== 'Closed' ? (
                    <button
                      type="button"
                      className="cg-entry-save"
                      disabled={isSubmitting}
                      onClick={() => {
                        void saveBudget();
                      }}
                    >
                      <Save size={14} />
                      {isSubmitting ? 'Saving' : 'Save'}
                    </button>
                  ) : null}
                  <button type="button" className="cg-entry-cancel" onClick={leaveForm}>
                    <X size={14} />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  <button type="button" className="cg-entry-list" onClick={leaveForm}>
                    <List size={14} />
                    Go To List
                  </button>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
