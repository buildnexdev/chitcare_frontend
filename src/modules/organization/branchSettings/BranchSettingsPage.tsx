/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the branch settings page for the organization branch settings.
 */
import { Field, Form, Formik } from 'formik';
import {
  Building2,
  CalendarClock,
  Gavel,
  Search,
  Settings2,
  Wallet,
  WalletCards,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  branchSettingsApi,
  emptyBranchSettingsForm,
  type AccountOption,
  type BranchSettingsFormValues,
  type BranchSettingsRecord,
  type FinancialYearOption,
} from '../../../services/branchSettingsService';
import '../branch/branch-ui.css';

const COL = 'col-12 col-md-6';
const COL_THIRD = 'col-12 col-md-6 col-xl-4';
const PAGE_SIZE = 100;
const PREFIX_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\-/]*$/;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMEZONES = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'UTC'];

/*
 * This function is used to define the isValidTimezone type.
*/
const isValidTimezone = (value: string | undefined) => {
  if (!value) return true;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

/*
 * This function is used to define the prefixRule type.
*/
const prefixRule = (label: string) =>
  Yup.string()
    .trim()
    .max(20, `${label} must be at most 20 characters`)
    .matches(PREFIX_PATTERN, `${label} may contain letters, digits, - or / only`);

const settingsSchema = Yup.object({
  financialYearId: Yup.string(),
  currency: Yup.string()
    .trim()
    .required('Currency is required')
    .matches(/^[A-Za-z]{3}$/, 'Use a 3-letter currency code, e.g. INR'),
  dateFormat: Yup.string().trim().max(20),
  timezone: Yup.string()
    .trim()
    .max(50, 'Timezone must be at most 50 characters')
    .test('tz', 'Enter a valid timezone, e.g. Asia/Kolkata', isValidTimezone),
  voucherPrefix: prefixRule('Voucher prefix'),
  receiptPrefix: prefixRule('Receipt prefix'),
  invoicePrefix: prefixRule('Invoice prefix'),
  backdateLimitDays: Yup.number()
    .transform((value, original) => (original === '' || original === null ? undefined : value))
    .typeError('Enter a number of days')
    .integer('Enter whole days')
    .min(1, 'Minimum 1 day')
    .max(365, 'Maximum 365 days'),
  defaultAuctionMode: Yup.string().trim().max(30, 'Auction mode must be at most 30 characters'),
  defaultAuctionDay: Yup.string().trim().max(20, 'Auction day must be at most 20 characters'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

/*
 * This function is used to define the toFormValues type.
*/
const toFormValues = (record: BranchSettingsRecord | null): BranchSettingsFormValues =>
  record
    ? {
        financialYearId: record.financialYearId ? String(record.financialYearId) : '',
        dateFormat: record.dateFormat ?? 'DD/MM/YYYY',
        currency: record.currency ?? 'INR',
        timezone: record.timezone ?? 'Asia/Kolkata',
        defaultCashAccountId: record.defaultCashAccountId
          ? String(record.defaultCashAccountId)
          : '',
        defaultBankAccountId: record.defaultBankAccountId
          ? String(record.defaultBankAccountId)
          : '',
        voucherPrefix: record.voucherPrefix ?? 'VCH',
        receiptPrefix: record.receiptPrefix ?? 'RCP',
        invoicePrefix: record.invoicePrefix ?? 'INV',
        collectionMode: record.collectionMode ?? 'Cash',
        collectionAccountId: record.collectionAccountId ? String(record.collectionAccountId) : '',
        allowBackdatedEntries: Boolean(record.allowBackdatedEntries),
        backdateLimitDays:
          record.backdateLimitDays === null || record.backdateLimitDays === undefined
            ? ''
            : String(record.backdateLimitDays),
        defaultAuctionMode: record.defaultAuctionMode ?? '',
        defaultAuctionDay: record.defaultAuctionDay ?? '',
        status: record.hasSettings ? record.status : 'Active',
      }
    : emptyBranchSettingsForm();

/*
 * This function is used to define the accountOptions type.
*/
const accountOptions = (items: AccountOption[]) =>
  items.map((account) => (
    <option key={account.accountId} value={account.accountId}>
      {account.accountName} ({account.accountCode})
    </option>
  ));

/*
 * This function is used to define the BranchSettingsPage type.
*/
export default function BranchSettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [branches, setBranches] = useState<BranchSettingsRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [selected, setSelected] = useState<BranchSettingsRecord | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [recordLoading, setRecordLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchQuery, setBranchQuery] = useState('');

  const selectedId = Number(searchParams.get('branchId') ?? 0) || null;

  const loadBranches = useCallback(async () => {
    const first = await branchSettingsApi.list({ page: 1, pageSize: PAGE_SIZE });
    const rows = [...(first.data ?? [])];
    const pages = Math.max(1, Math.ceil((first.total ?? rows.length) / PAGE_SIZE));
    for (let page = 2; page <= pages; page += 1) {
      const next = await branchSettingsApi.list({ page, pageSize: PAGE_SIZE });
      rows.push(...(next.data ?? []));
    }
    setBranches(rows);
    return rows;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    void Promise.allSettled([loadBranches(), branchSettingsApi.lookups()]).then(
      ([branchResult, lookupResult]) => {
        if (cancelled) return;
        if (lookupResult.status === 'fulfilled') {
          setFinancialYears(lookupResult.value.financialYears ?? []);
          setAccounts(lookupResult.value.accounts ?? []);
        }
        if (branchResult.status === 'rejected') {
          setError(getApiMessage(branchResult.reason, 'Unable to load branch settings.'));
        } else if (!selectedId && branchResult.value[0]) {
          setSearchParams({ branchId: String(branchResult.value[0].branchId) }, { replace: true });
        }
        setListLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadBranches]);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }
    let cancelled = false;
    setRecordLoading(true);
    void branchSettingsApi
      .get(selectedId)
      .then((record) => {
        if (!cancelled) setSelected(record);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSelected(null);
          setError(getApiMessage(err, 'Unable to load branch settings.'));
        }
      })
      .finally(() => {
        if (!cancelled) setRecordLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const cashAccounts = useMemo(
    () => accounts.filter((item) => item.accountType.toLowerCase() === 'cash'),
    [accounts]
  );
  const bankAccounts = useMemo(
    () => accounts.filter((item) => item.accountType.toLowerCase() === 'bank'),
    [accounts]
  );
  const collectionAccounts = useMemo(
    () =>
      accounts.filter((item) => {
        const type = item.accountType.toLowerCase();
        return type === 'collection' || type === 'cash' || type === 'bank';
      }),
    [accounts]
  );

  const initialValues = useMemo(() => toFormValues(selected), [selected]);
  const configuredCount = branches.filter((item) => item.hasSettings).length;
  const visibleBranches = useMemo(() => {
    const q = branchQuery.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter((item) =>
      `${item.branchName ?? ''} ${item.branchCode ?? ''}`.toLowerCase().includes(q)
    );
  }, [branches, branchQuery]);

  const selectBranch = (branchId: number, dirty: boolean) => {
    if (branchId === selectedId) return;
    if (dirty && !window.confirm('Discard unsaved changes for this branch?')) return;
    setError(null);
    setSearchParams({ branchId: String(branchId) });
  };

  const field = (
    name: keyof BranchSettingsFormValues,
    label: string,
    {
      required,
      placeholder,
      className = COL_THIRD,
      maxLength,
      list,
      upper,
      disabled,
    }: {
      required?: boolean;
      placeholder?: string;
      className?: string;
      maxLength?: number;
      list?: string;
      upper?: boolean;
      disabled?: boolean;
    } = {},
    setFieldValue?: (name: string, value: string) => unknown
  ) => (
    <div className={className}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field
        id={name}
        name={name}
        className={`form-control${upper ? ' text-uppercase' : ''}`}
        placeholder={placeholder}
        maxLength={maxLength}
        list={list}
        disabled={disabled}
        {...(upper && setFieldValue
          ? {
              onChange: (event: ChangeEvent<HTMLInputElement>) =>
                void setFieldValue(name, event.target.value.toUpperCase().replace(/\s+/g, '')),
            }
          : {})}
      />
      <MasterFieldError name={name} />
    </div>
  );

  const select = (
    name: keyof BranchSettingsFormValues,
    label: string,
    options: ReactNode,
    { required, className = COL, disabled }: { required?: boolean; className?: string; disabled?: boolean } = {}
  ) => (
    <div className={className}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field as="select" id={name} name={name} className="form-select" disabled={disabled}>
        {options}
      </Field>
      <MasterFieldError name={name} />
    </div>
  );

  return (
    <MasterFormShell
      icon={<Settings2 size={18} />}
      title="Branch-wise Settings"
      subtitle="Utilities → Branch-wise Settings"
      listPath="/organization/branch-management"
      listLabel="Branches"
    >
      <MasterFormState loading={listLoading} error={!listLoading && !branches.length ? error : null} />
      {!listLoading && !branches.length && !error ? (
        <div className="sc-section">
          <div className="alert alert-info py-2 mb-0">No branches found. Add a branch first.</div>
        </div>
      ) : null}
      {!listLoading && branches.length ? (
        <Formik
          initialValues={initialValues}
          validationSchema={settingsSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (!selected) return;
            helpers.setStatus(null);
            try {
              await branchSettingsApi.save(selected.branchId, {
                financialYearId: values.financialYearId ? Number(values.financialYearId) : null,
                dateFormat: values.dateFormat.trim() || null,
                currency: values.currency.trim().toUpperCase(),
                timezone: values.timezone.trim() || null,
                defaultCashAccountId: values.defaultCashAccountId
                  ? Number(values.defaultCashAccountId)
                  : null,
                defaultBankAccountId: values.defaultBankAccountId
                  ? Number(values.defaultBankAccountId)
                  : null,
                voucherPrefix: values.voucherPrefix.trim() || null,
                receiptPrefix: values.receiptPrefix.trim() || null,
                invoicePrefix: values.invoicePrefix.trim() || null,
                collectionMode: values.collectionMode.trim() || null,
                collectionAccountId: values.collectionAccountId
                  ? Number(values.collectionAccountId)
                  : null,
                allowBackdatedEntries: values.allowBackdatedEntries,
                backdateLimitDays: values.backdateLimitDays
                  ? Number(values.backdateLimitDays)
                  : null,
                defaultAuctionMode: values.defaultAuctionMode.trim() || null,
                defaultAuctionDay: values.defaultAuctionDay.trim() || null,
                status: values.status,
              });
              notifySuccess(
                'Branch settings saved',
                `${selected.branchName ?? 'Branch'} settings saved successfully.`
              );
              const [fresh] = await Promise.all([
                branchSettingsApi.get(selected.branchId),
                loadBranches(),
              ]);
              setSelected(fresh);
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save branch settings.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status, dirty, resetForm }) => {
            const locked = recordLoading || !selected;
            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    {error ? (
                      <div className="sc-section pb-0">
                        <div className="alert alert-danger py-2 mb-0">{error}</div>
                      </div>
                    ) : null}

                    <MasterSection
                      icon={<Building2 size={15} />}
                      title="Branch"
                      hint="Pick a branch to view or change its settings. Branches without saved settings start from the defaults."
                    >
                      <div className="row g-2 g-md-3">
                        <div className={COL}>
                          <ReqLabel required htmlFor="settings-branch">
                            Branch
                          </ReqLabel>
                          <select
                            id="settings-branch"
                            className="form-select"
                            value={selectedId ?? ''}
                            onChange={(event) => selectBranch(Number(event.target.value), dirty)}
                          >
                            {branches.map((item) => (
                              <option key={item.branchId} value={item.branchId}>
                                {item.branchName || `Branch #${item.branchId}`}
                                {item.branchCode ? ` (${item.branchCode})` : ''}
                                {item.hasSettings ? '' : ' — not configured'}
                              </option>
                            ))}
                          </select>
                        </div>
                        {select(
                          'status',
                          'Settings Status',
                          <>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                          </>,
                          { required: true, disabled: locked }
                        )}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<CalendarClock size={15} />} title="General">
                      <div className="row g-2 g-md-3">
                        {select(
                          'financialYearId',
                          'Financial Year',
                          <>
                            <option value="">Select financial year</option>
                            {financialYears.map((year) => (
                              <option key={year.financialYearId} value={year.financialYearId}>
                                {year.yearName} ({year.yearCode})
                              </option>
                            ))}
                          </>,
                          { disabled: locked }
                        )}
                        {field(
                          'currency',
                          'Currency',
                          { required: true, placeholder: 'INR', maxLength: 3, upper: true, className: COL, disabled: locked },
                          setFieldValue
                        )}
                        {select(
                          'dateFormat',
                          'Date Format',
                          <>
                            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                          </>,
                          { disabled: locked }
                        )}
                        {field('timezone', 'Timezone', {
                          placeholder: 'Asia/Kolkata',
                          maxLength: 50,
                          list: 'branch-settings-timezones',
                          className: COL,
                          disabled: locked,
                        })}
                        <datalist id="branch-settings-timezones">
                          {TIMEZONES.map((zone) => (
                            <option key={zone} value={zone} />
                          ))}
                        </datalist>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Wallet size={15} />}
                      title="Accounts & Prefixes"
                      hint="Default ledgers used for this branch's postings, and the prefixes for generated document numbers."
                    >
                      <div className="row g-2 g-md-3">
                        {select(
                          'defaultCashAccountId',
                          'Default Cash Account',
                          <>
                            <option value="">Select cash account</option>
                            {accountOptions(cashAccounts)}
                          </>,
                          { disabled: locked }
                        )}
                        {select(
                          'defaultBankAccountId',
                          'Default Bank Account',
                          <>
                            <option value="">Select bank account</option>
                            {accountOptions(bankAccounts)}
                          </>,
                          { disabled: locked }
                        )}
                        {field(
                          'voucherPrefix',
                          'Voucher Prefix',
                          { placeholder: 'VCH', maxLength: 20, upper: true, disabled: locked },
                          setFieldValue
                        )}
                        {field(
                          'receiptPrefix',
                          'Receipt Prefix',
                          { placeholder: 'RCP', maxLength: 20, upper: true, disabled: locked },
                          setFieldValue
                        )}
                        {field(
                          'invoicePrefix',
                          'Invoice Prefix',
                          { placeholder: 'INV', maxLength: 20, upper: true, disabled: locked },
                          setFieldValue
                        )}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<WalletCards size={15} />} title="Collection">
                      <div className="row g-2 g-md-3">
                        {select(
                          'collectionMode',
                          'Collection Mode',
                          <>
                            <option value="Cash">Cash</option>
                            <option value="Bank">Bank</option>
                            <option value="UPI">UPI</option>
                            <option value="Mixed">Mixed</option>
                          </>,
                          { disabled: locked }
                        )}
                        {select(
                          'collectionAccountId',
                          'Collection Account',
                          <>
                            <option value="">Select account</option>
                            {accountOptions(collectionAccounts)}
                          </>,
                          { disabled: locked }
                        )}
                        <div className={COL}>
                          <ReqLabel htmlFor="allowBackdatedEntries">Backdated Entries</ReqLabel>
                          <div className="form-check form-switch br-switch">
                            <Field
                              type="checkbox"
                              role="switch"
                              id="allowBackdatedEntries"
                              name="allowBackdatedEntries"
                              className="form-check-input"
                              disabled={locked}
                            />
                            <label className="form-check-label" htmlFor="allowBackdatedEntries">
                              {values.allowBackdatedEntries
                                ? 'Backdating is allowed'
                                : 'Backdating is blocked'}
                            </label>
                          </div>
                        </div>
                        <div className={COL}>
                          <ReqLabel htmlFor="backdateLimitDays">Backdate Limit (Days)</ReqLabel>
                          <Field
                            id="backdateLimitDays"
                            name="backdateLimitDays"
                            type="number"
                            min={1}
                            max={365}
                            className="form-control"
                            placeholder="e.g. 7"
                            disabled={locked || !values.allowBackdatedEntries}
                          />
                          <MasterFieldError name="backdateLimitDays" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Gavel size={15} />} title="Auction Defaults">
                      <div className="row g-2 g-md-3">
                        {field('defaultAuctionMode', 'Default Auction Mode', {
                          placeholder: 'e.g. Open / Closed',
                          maxLength: 30,
                          className: COL,
                          disabled: locked,
                        })}
                        {field('defaultAuctionDay', 'Default Auction Day', {
                          placeholder: 'e.g. Sunday',
                          maxLength: 20,
                          list: 'branch-settings-weekdays',
                          className: COL,
                          disabled: locked,
                        })}
                        <datalist id="branch-settings-weekdays">
                          {WEEKDAYS.map((day) => (
                            <option key={day} value={day} />
                          ))}
                        </datalist>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <Building2 size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {recordLoading
                              ? 'Loading branch…'
                              : selected?.branchName || 'No branch selected'}
                          </div>
                          <div className="rc-side-sub">
                            {selected?.branchCode || '—'}
                            {selected
                              ? selected.hasSettings
                                ? ' · Configured'
                                : ' · Not configured yet'
                              : ''}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className={`rc-side-stat ${values.status === 'Active' ? 'is-green' : 'is-red'}`}>
                          <span>Status</span>
                          <strong>{values.status}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Collection</span>
                          <strong>{values.collectionMode || '—'}</strong>
                        </div>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Fin. Year</dt>
                        <dd>
                          {financialYears.find(
                            (year) => String(year.financialYearId) === values.financialYearId
                          )?.yearName || '—'}
                        </dd>
                        <dt>Currency</dt>
                        <dd>{values.currency || '—'}</dd>
                        <dt>Backdating</dt>
                        <dd>
                          {values.allowBackdatedEntries
                            ? values.backdateLimitDays
                              ? `Up to ${values.backdateLimitDays} days`
                              : 'Allowed'
                            : 'Blocked'}
                        </dd>
                        <dt>Prefixes</dt>
                        <dd>
                          {[values.voucherPrefix, values.receiptPrefix, values.invoicePrefix]
                            .filter(Boolean)
                            .join(' / ') || '—'}
                        </dd>
                      </dl>

                      <div className="rc-side-title">
                        Branches · {configuredCount}/{branches.length} configured
                      </div>
                      <label className="mc-search-input mb-0">
                        <Search size={14} aria-hidden="true" />
                        <input
                          className="form-control form-control-sm"
                          placeholder="Find branch"
                          aria-label="Find branch"
                          value={branchQuery}
                          onChange={(event) => setBranchQuery(event.target.value)}
                        />
                      </label>
                      <div className="br-branch-list">
                        {visibleBranches.length ? (
                          visibleBranches.map((item) => (
                            <button
                              key={item.branchId}
                              type="button"
                              className={`br-branch-item${item.branchId === selectedId ? ' is-selected' : ''}`}
                              onClick={() => selectBranch(item.branchId, dirty)}
                            >
                              <span>
                                {item.branchName || `Branch #${item.branchId}`}
                                <small>
                                  {[item.branchCode, item.financialYearName]
                                    .filter(Boolean)
                                    .join(' · ') || '—'}
                                </small>
                              </span>
                              <span
                                className={`mc-badge ${
                                  !item.hasSettings
                                    ? 'is-muted'
                                    : item.status === 'Active'
                                      ? 'is-success'
                                      : 'is-warning'
                                }`}
                              >
                                {item.hasSettings ? item.status : 'Not set'}
                              </span>
                            </button>
                          ))
                        ) : (
                          <span className="rc-lookup-empty">No branches match.</span>
                        )}
                      </div>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting || recordLoading}
                  status={typeof status === 'string' ? status : null}
                  saveLabel="Save Settings"
                  onCancel={() => resetForm()}
                />
              </Form>
            );
          }}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
