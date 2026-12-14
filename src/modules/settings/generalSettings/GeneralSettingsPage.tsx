/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the general settings page.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  CalendarClock,
  FileBadge,
  Globe2,
  ImageIcon,
  LayoutDashboard,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { notifyError, notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  buildGeneralSettingsPayload,
  emptyGeneralSettingsForm,
  generalSettingsApi,
  recordToForm,
  type GeneralSettingsFormValues,
  type GeneralSettingsLookups,
} from '../../../services/generalSettingsService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import { PlaceHierarchyFields } from '../../places/placeHierarchyFields';
import '../../utilities/utilityTools.css';

const PAGE_PATH = '/settings/general-settings';
const LOGO_MAX_BYTES = 1_500_000;

const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
const CIN_RE = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const WEBSITE_RE = /^(https?:\/\/)?([\w-]+\.)+[A-Za-z]{2,}(:\d+)?(\/\S*)?$/;

/*
 * This function is used to define the optionalFormat type.
*/
const optionalFormat = (pattern: RegExp, message: string) =>
  Yup.string()
    .trim()
    .test('format', message, (value) => !value || pattern.test(value));

const schema = Yup.object({
  companyName: Yup.string()
    .trim()
    .required('Company name is required')
    .min(2, 'Minimum 2 characters')
    .max(150, 'Max 150 characters'),
  companyShortName: Yup.string().trim().max(50, 'Max 50 characters'),
  companyCode: optionalFormat(/^[A-Za-z0-9_-]+$/, 'Only letters, digits, - and _').max(
    30,
    'Max 30 characters'
  ),
  companyAddress: Yup.string().trim().max(500, 'Max 500 characters'),
  pincode: Yup.string()
    .trim()
    .max(12, 'Max 12 characters')
    .test('pincode', 'Enter a valid 6-digit pincode', function (value) {
      if (!value) return true;
      const country = String(this.parent.regionalCountry ?? '').trim().toLowerCase();
      return country && country !== 'india' ? /^[A-Za-z0-9 -]{3,12}$/.test(value) : /^\d{6}$/.test(value);
    }),
  phoneNumber: Yup.string()
    .trim()
    .max(20, 'Max 20 characters')
    .test('phone', 'Enter a valid phone number (10–15 digits)', (value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, '');
      return /^\+?[\d\s-]+$/.test(value) && digits.length >= 10 && digits.length <= 15;
    }),
  emailAddress: Yup.string().trim().email('Enter a valid email').max(150, 'Max 150 characters'),
  website: optionalFormat(WEBSITE_RE, 'Enter a valid website (e.g. www.example.com)').max(
    200,
    'Max 200 characters'
  ),
  gstNumber: optionalFormat(GST_RE, 'Enter a valid 15-character GSTIN (e.g. 33ABCDE1234F1Z5)').test(
    'gst-pan',
    'GSTIN does not match the PAN number',
    function (value) {
      const pan = String(this.parent.panNumber ?? '').trim();
      if (!value || !pan || !GST_RE.test(value) || !PAN_RE.test(pan)) return true;
      return value.slice(2, 12) === pan;
    }
  ),
  panNumber: optionalFormat(PAN_RE, 'Enter a valid PAN (e.g. ABCDE1234F)'),
  cinNumber: optionalFormat(CIN_RE, 'Enter a valid 21-character CIN'),
  currency: Yup.string()
    .trim()
    .required('Currency is required')
    .matches(/^[A-Za-z]{3}$/, 'Use the 3-letter currency code (e.g. INR)'),
  currencySymbol: Yup.string().trim().required('Currency symbol is required').max(10, 'Max 10 characters'),
  decimalPlaces: Yup.number()
    .transform((value, original) => (original === '' || original === null ? undefined : value))
    .typeError('Enter a number')
    .required('Decimal places is required')
    .integer('Enter whole numbers')
    .min(0, 'Minimum 0')
    .max(6, 'Maximum 6'),
  defaultLandingPage: Yup.string()
    .trim()
    .required('Default landing page is required')
    .max(150, 'Max 150 characters')
    .matches(/^\/[\w\-/]*$/, 'Must be an app path starting with / (e.g. /dashboard/overview)'),
  defaultPageSize: Yup.string().oneOf(['10', '25', '50', '100'], 'Select a page size').required(),
  dateFormat: Yup.string()
    .oneOf(['DD-MM-YYYY', 'MM-DD-YYYY', 'YYYY-MM-DD'], 'Select a date format')
    .required(),
  timeFormat: Yup.string().oneOf(['12 Hours', '24 Hours'], 'Select a time format').required(),
  numberFormat: Yup.string()
    .oneOf(['Indian (1,00,000)', 'International (100,000)'], 'Select a number format')
    .required(),
});

/*
 * This function is used to define the Values type.
*/
type Values = GeneralSettingsFormValues;

/*
 * This function is used to define the previewDate type.
*/
const previewDate = (format: string) => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  if (format === 'MM-DD-YYYY') return `${mm}-${dd}-${yyyy}`;
  if (format === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  return `${dd}-${mm}-${yyyy}`;
};

/*
 * This function is used to define the previewTime type.
*/
const previewTime = (format: string) =>
  new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: format !== '24 Hours',
  });

/*
 * This function is used to define the previewNumber type.
*/
const previewNumber = (values: Values) => {
  const places = Math.min(6, Math.max(0, Number.parseInt(String(values.decimalPlaces), 10) || 0));
  const locale = values.numberFormat.startsWith('International') ? 'en-US' : 'en-IN';
  const amount = (1234567.891).toLocaleString(locale, {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
  return `${values.currencySymbol || ''}${amount}`;
};

/*
 * This function is used to define the SelectField type.
*/
function SelectField({
  name,
  label,
  options,
  required,
  col = 'col-12 col-md-6 col-lg-4',
  children,
}: {
  name: keyof Values;
  label: string;
  options?: string[];
  required?: boolean;
  col?: string;
  children?: ReactNode;
}) {
  return (
    <div className={col}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field as="select" id={name} name={name} className="form-select">
        {children ??
          options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
      </Field>
      <MasterFieldError name={name} />
    </div>
  );
}

/*
 * This function is used to define the GeneralSettingsPage type.
*/
export default function GeneralSettingsPage() {
  const nav = resolveBackNavigation(PAGE_PATH);
  const backTo = nav?.backTo || '/';

  const [initialValues, setInitialValues] = useState<Values>(emptyGeneralSettingsForm());
  const [lookups, setLookups] = useState<GeneralSettingsLookups>({
    branches: [],
    financialYears: [],
    countries: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setLogoError(null);
    try {
      const [settings, lookupData] = await Promise.all([
        generalSettingsApi.get(),
        generalSettingsApi.lookups(),
      ]);
      setInitialValues(recordToForm(settings));
      setLookups(lookupData);
      setFormKey((value) => value + 1);
    } catch (err: unknown) {
      setLoadError(getApiMessage(err, 'Unable to load general settings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    try {
      const saved = await generalSettingsApi.save(buildGeneralSettingsPayload(values));
      setInitialValues(recordToForm(saved));
      setFormKey((value) => value + 1);
      notifySuccess('Settings saved successfully.');
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to save general settings.');
      helpers.setStatus(message);
      notifyError('Save failed', message);
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const onLogoChange = (
    event: ChangeEvent<HTMLInputElement>,
    setValues: (updater: (cur: Values) => Values) => unknown
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setLogoError('Company logo must be an image file.');
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      setLogoError('Company logo must be under 1.5 MB.');
      return;
    }
    setLogoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const companyLogo = String(reader.result ?? '');
      void setValues((cur) => ({ ...cur, companyLogo }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <MasterFormShell
      icon={<Settings2 size={18} />}
      title="General Settings"
      subtitle="Utilities → General Settings"
      listPath={backTo}
      listLabel={nav ? nav.backLabel : 'Back'}
    >
      {loading || loadError ? (
        <MasterFormState loading={loading} error={loadError} />
      ) : (
        <Formik<Values>
          key={formKey}
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, isSubmitting, status, setFieldValue, setValues, dirty }) => {
            const invalid = (name: keyof Values) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const textField = (
              name: keyof Values,
              label: string,
              options: {
                required?: boolean;
                maxLength?: number;
                col?: string;
                placeholder?: string;
                upper?: boolean;
                inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'url';
              } = {}
            ) => (
              <div className={options.col ?? 'col-12 col-md-6 col-lg-4'}>
                <ReqLabel required={options.required} htmlFor={name}>
                  {label}
                </ReqLabel>
                <Field
                  id={name}
                  name={name}
                  maxLength={options.maxLength}
                  placeholder={options.placeholder}
                  inputMode={options.inputMode}
                  className={`form-control${invalid(name)}`}
                  onChange={
                    options.upper
                      ? (event: ChangeEvent<HTMLInputElement>) => {
                          const next = event.target.value.toUpperCase().replace(/\s/g, '');
                          void setValues((cur) => ({ ...cur, [name]: next }));
                        }
                      : undefined
                  }
                />
                <MasterFieldError name={name} />
              </div>
            );
            const toggle = (name: keyof Values, title: string, description: string) => (
              <label className="ut-toggle" htmlFor={name}>
                <span className="ut-toggle-text">
                  <strong>{title}</strong>
                  <span>{description}</span>
                </span>
                <span className="form-check form-switch">
                  <Field type="checkbox" role="switch" id={name} name={name} className="form-check-input" />
                </span>
              </label>
            );

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection
                      icon={<Building2 size={15} />}
                      title="Company Information"
                      hint="Legal identity shown on receipts, reports and printouts."
                    >
                      <div className="row g-2 g-md-3">
                        {textField('companyName', 'Company Name', {
                          required: true,
                          maxLength: 150,
                          col: 'col-12 col-md-6',
                        })}
                        {textField('companyShortName', 'Short Name', { maxLength: 50, col: 'col-6 col-md-3' })}
                        {textField('companyCode', 'Company Code', { maxLength: 30, col: 'col-6 col-md-3' })}
                        <div className="col-12">
                          <ReqLabel htmlFor="companyLogoFile">Company Logo</ReqLabel>
                          <div className="ut-logo">
                            <span className="ut-logo-preview">
                              {values.companyLogo ? (
                                <img src={values.companyLogo} alt="Company logo preview" />
                              ) : (
                                <ImageIcon size={20} />
                              )}
                            </span>
                            <div className="ut-logo-body">
                              <input
                                id="companyLogoFile"
                                type="file"
                                accept="image/*"
                                className={`form-control${logoError ? ' is-invalid' : ''}`}
                                onChange={(event) => onLogoChange(event, setValues)}
                              />
                              <div className="d-flex align-items-center gap-2 mt-1">
                                <span className="small text-muted">PNG / JPG / SVG, up to 1.5 MB.</span>
                                {values.companyLogo ? (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-link text-danger p-0"
                                    onClick={() => void setFieldValue('companyLogo', '')}
                                  >
                                    Remove logo
                                  </button>
                                ) : null}
                              </div>
                              {logoError ? <div className="gr-field-error">{logoError}</div> : null}
                            </div>
                          </div>
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<MapPin size={15} />}
                      title="Address & Contact"
                      hint="Registered office address and the contact details printed on documents."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12">
                          <ReqLabel htmlFor="companyAddress">Company Address</ReqLabel>
                          <Field
                            as="textarea"
                            id="companyAddress"
                            name="companyAddress"
                            rows={2}
                            maxLength={500}
                            className={`form-control${invalid('companyAddress')}`}
                          />
                          <MasterFieldError name="companyAddress" />
                        </div>
                        <PlaceHierarchyFields
                          level="area"
                          initial={{
                            countryId: values.countryId,
                            stateId: values.stateId,
                            districtId: values.districtId,
                            cityId: values.cityId,
                          }}
                          setFieldValue={(field, value) => void setFieldValue(field, value)}
                          readOnly={false}
                        />
                        {textField('pincode', 'Pincode', {
                          maxLength: 12,
                          inputMode: 'numeric',
                          placeholder: 'e.g. 600001',
                        })}
                        {textField('phoneNumber', 'Phone Number', {
                          maxLength: 20,
                          inputMode: 'tel',
                          placeholder: 'e.g. +91 98765 43210',
                        })}
                        {textField('emailAddress', 'Email Address', {
                          maxLength: 150,
                          inputMode: 'email',
                          placeholder: 'info@company.com',
                        })}
                        {textField('website', 'Website', {
                          maxLength: 200,
                          inputMode: 'url',
                          placeholder: 'www.company.com',
                          col: 'col-12 col-md-6',
                        })}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<FileBadge size={15} />}
                      title="Tax & Registration"
                      hint="Entered in capitals. GSTIN characters 3–12 must match the PAN."
                    >
                      <div className="row g-2 g-md-3">
                        {textField('gstNumber', 'GST Number', {
                          maxLength: 15,
                          upper: true,
                          placeholder: '33ABCDE1234F1Z5',
                        })}
                        {textField('panNumber', 'PAN Number', {
                          maxLength: 10,
                          upper: true,
                          placeholder: 'ABCDE1234F',
                        })}
                        {textField('cinNumber', 'CIN Number', {
                          maxLength: 21,
                          upper: true,
                          placeholder: 'U65992TN2020PTC123456',
                        })}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Globe2 size={15} />}
                      title="Regional Settings"
                      hint="Language, time zone and how dates, times and amounts are displayed."
                    >
                      <div className="row g-2 g-md-3">
                        <SelectField name="regionalCountry" label="Country">
                          <option value="">Select country</option>
                          {lookups.countries.map((country) => (
                            <option key={country.countryId} value={country.countryName}>
                              {country.countryName}
                            </option>
                          ))}
                          {values.regionalCountry &&
                          !lookups.countries.some((c) => c.countryName === values.regionalCountry) ? (
                            <option value={values.regionalCountry}>{values.regionalCountry}</option>
                          ) : null}
                        </SelectField>
                        <SelectField
                          name="defaultLanguage"
                          label="Default Language"
                          options={['English', 'Tamil', 'Hindi']}
                        />
                        <SelectField
                          name="timeZone"
                          label="Time Zone"
                          options={['Asia/Kolkata', 'Asia/Dubai', 'UTC']}
                        />
                        <SelectField
                          name="dateFormat"
                          label="Date Format"
                          required
                          options={['DD-MM-YYYY', 'MM-DD-YYYY', 'YYYY-MM-DD']}
                        />
                        <SelectField
                          name="timeFormat"
                          label="Time Format"
                          required
                          options={['12 Hours', '24 Hours']}
                        />
                        <SelectField
                          name="numberFormat"
                          label="Number Format"
                          required
                          options={['Indian (1,00,000)', 'International (100,000)']}
                        />
                        {textField('currency', 'Currency', {
                          required: true,
                          maxLength: 3,
                          upper: true,
                          placeholder: 'INR',
                        })}
                        {textField('currencySymbol', 'Currency Symbol', {
                          required: true,
                          maxLength: 10,
                          placeholder: '₹',
                        })}
                        <div className="col-12 col-md-6 col-lg-4">
                          <ReqLabel required htmlFor="decimalPlaces">
                            Decimal Places
                          </ReqLabel>
                          <Field
                            id="decimalPlaces"
                            name="decimalPlaces"
                            type="number"
                            min={0}
                            max={6}
                            className={`form-control${invalid('decimalPlaces')}`}
                          />
                          <MasterFieldError name="decimalPlaces" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<LayoutDashboard size={15} />}
                      title="Application Preferences"
                      hint="Dashboard, theme and confirmation behaviour for all users."
                    >
                      <div className="row g-2 g-md-3 mb-3">
                        <SelectField
                          name="defaultDashboard"
                          label="Default Dashboard"
                          options={['Overview', 'Collections', 'Auctions']}
                        />
                        {textField('defaultLandingPage', 'Default Landing Page', {
                          required: true,
                          maxLength: 150,
                          placeholder: '/dashboard/overview',
                        })}
                        <SelectField
                          name="defaultPageSize"
                          label="Default Page Size"
                          required
                          options={['10', '25', '50', '100']}
                        />
                        <SelectField
                          name="defaultTheme"
                          label="Default Theme"
                          options={['Default', 'Compact', 'Contrast']}
                        />
                        <SelectField
                          name="firstDayOfWeek"
                          label="First Day of Week"
                          options={['Sunday', 'Monday']}
                        />
                      </div>
                      <div className="ut-toggle-list">
                        {toggle('enableDarkMode', 'Dark Mode', 'Use the dark colour theme by default.')}
                        {toggle(
                          'enableConfirmBeforeDelete',
                          'Confirm Before Delete',
                          'Ask for confirmation before deleting records.'
                        )}
                        {toggle(
                          'enableConfirmBeforeLogout',
                          'Confirm Before Logout',
                          'Ask for confirmation before signing out.'
                        )}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<SlidersHorizontal size={15} />}
                      title="Default Application Values"
                      hint="Pre-filled values for new transactions and vouchers."
                    >
                      <div className="row g-2 g-md-3">
                        <SelectField name="defaultBranchId" label="Default Branch">
                          <option value="">Select branch</option>
                          {lookups.branches.map((branch) => (
                            <option key={branch.branchId} value={String(branch.branchId)}>
                              {branch.branchCode} — {branch.branchName}
                            </option>
                          ))}
                        </SelectField>
                        <SelectField name="defaultFinancialYearId" label="Default Financial Year">
                          <option value="">Select financial year</option>
                          {lookups.financialYears.map((year) => (
                            <option key={year.financialYearId} value={String(year.financialYearId)}>
                              {year.yearCode} — {year.yearName}
                            </option>
                          ))}
                        </SelectField>
                        <SelectField
                          name="defaultTransactionMode"
                          label="Default Transaction Mode"
                          options={['Cash', 'Bank', 'UPI', 'Cheque']}
                        />
                        <SelectField
                          name="defaultReceiptDate"
                          label="Default Receipt Date"
                          options={['Today', 'Last Working Day', 'Blank']}
                        />
                        <SelectField
                          name="defaultVoucherDate"
                          label="Default Voucher Date"
                          options={['Today', 'Last Working Day', 'Blank']}
                        />
                        <SelectField
                          name="defaultPrintFormat"
                          label="Default Print Format"
                          options={['PDF', 'HTML', 'Thermal']}
                        />
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="ut-side-logo" aria-hidden="true">
                          {values.companyLogo ? (
                            <img src={values.companyLogo} alt="" />
                          ) : (
                            <Building2 size={18} />
                          )}
                        </span>
                        <div>
                          <div className="rc-side-name">{values.companyName.trim() || 'Company name'}</div>
                          <div className="rc-side-sub">
                            {[values.companyShortName.trim(), values.companyCode.trim()]
                              .filter(Boolean)
                              .join(' · ') || 'Short name · Code'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-title">
                        <CalendarClock size={14} /> Format Preview
                      </div>
                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Date</span>
                          <strong>{previewDate(values.dateFormat)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Time</span>
                          <strong>{previewTime(values.timeFormat)}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green">
                        <span>Amount</span>
                        <strong>{previewNumber(values)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Email</dt>
                        <dd>{values.emailAddress.trim() || '—'}</dd>
                        <dt>Phone</dt>
                        <dd>{values.phoneNumber.trim() || '—'}</dd>
                        <dt>GSTIN</dt>
                        <dd>{values.gstNumber.trim() || '—'}</dd>
                        <dt>Time zone</dt>
                        <dd>{values.timeZone || '—'}</dd>
                        <dt>Page size</dt>
                        <dd>{values.defaultPageSize} rows</dd>
                      </dl>

                      <div className="ut-note">
                        <Settings2 size={15} />
                        <span>
                          Changes are written to the company, preference and default settings tables,
                          and every changed field is kept in settings history.
                        </span>
                      </div>
                    </div>
                  </aside>
                </div>

                {status ? (
                  <div className="sc-section pt-0">
                    <div className="alert alert-danger py-2 mb-0">{status}</div>
                  </div>
                ) : null}
                <footer className="sc-actions sc-actions--wrap">
                  {dirty ? (
                    <span className="small text-muted me-auto align-self-center">You have unsaved changes.</span>
                  ) : null}
                  <button
                    type="button"
                    className="sc-btn sc-btn--ghost"
                    disabled={isSubmitting}
                    onClick={() => void load()}
                  >
                    <RotateCcw size={15} />
                    Reset
                  </button>
                  <button type="submit" className="sc-btn sc-btn--success" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 size={15} className="ut-spin" /> : <Save size={15} />}
                    {isSubmitting ? 'Saving…' : 'Save Changes'}
                  </button>
                </footer>
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
