import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Building2, Globe2, LayoutDashboard, Save, Settings2, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import * as Yup from 'yup';
import { PlaceHierarchyFields } from '../../places/placeHierarchyFields';
import {
  buildGeneralSettingsPayload,
  emptyGeneralSettingsForm,
  generalSettingsApi,
  recordToForm,
  type GeneralSettingsFormValues,
  type GeneralSettingsLookups,
} from '../../../services/generalSettingsService';
import '../../../styles/employee-form.css';

const schema = Yup.object({
  companyName: Yup.string().trim().required('Company name is required').max(150),
  companyShortName: Yup.string().trim().max(50).nullable(),
  companyCode: Yup.string().trim().max(30).nullable(),
  emailAddress: Yup.string().trim().email('Enter a valid email').nullable(),
  website: Yup.string().trim().max(200).nullable(),
  pincode: Yup.string().trim().max(12).nullable(),
  phoneNumber: Yup.string().trim().max(20).nullable(),
  gstNumber: Yup.string().trim().max(30).nullable(),
  panNumber: Yup.string().trim().max(20).nullable(),
  cinNumber: Yup.string().trim().max(30).nullable(),
  decimalPlaces: Yup.number()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .integer('Enter whole numbers')
    .min(0)
    .max(6)
    .nullable(),
  defaultPageSize: Yup.string().oneOf(['10', '25', '50', '100']).required(),
  dateFormat: Yup.string().oneOf(['DD-MM-YYYY', 'MM-DD-YYYY', 'YYYY-MM-DD']).required(),
  timeFormat: Yup.string().oneOf(['12 Hours', '24 Hours']).required(),
  numberFormat: Yup.string()
    .oneOf(['Indian (1,00,000)', 'International (100,000)'])
    .required(),
});

function FormSectionHint({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="d-flex align-items-start gap-2 mb-3">
      <span className="text-primary mt-1">{icon}</span>
      <div>
        <h6 className="branch-form-section-title mb-1">{title}</h6>
        <p className="text-muted small mb-0">{subtitle}</p>
      </div>
    </div>
  );
}

export default function GeneralSettingsPage() {
  const [initialValues, setInitialValues] = useState<GeneralSettingsFormValues>(
    emptyGeneralSettingsForm()
  );
  const [lookups, setLookups] = useState<GeneralSettingsLookups>({
    branches: [],
    financialYears: [],
    countries: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [settings, lookupData] = await Promise.all([
        generalSettingsApi.get(),
        generalSettingsApi.lookups(),
      ]);
      setInitialValues(recordToForm(settings));
      setLookups(lookupData);
      setFormKey((value) => value + 1);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load general settings.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onLogoChange = (
    event: ChangeEvent<HTMLInputElement>,
    setFieldValue: (field: string, value: string) => void
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError('Company logo must be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFieldValue('companyLogo', String(reader.result ?? ''));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">General Settings</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Company, regional, application and default values
          </p>
        </div>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}
      {success ? <div className="alert alert-success py-2">{success}</div> : null}
      {loading ? <div className="text-muted py-4"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div> : null}

      {!loading ? (
        <Formik
          key={formKey}
          initialValues={initialValues}
          validationSchema={schema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            setError(null);
            setSuccess(null);
            try {
              const saved = await generalSettingsApi.save(buildGeneralSettingsPayload(values));
              setInitialValues(recordToForm(saved));
              setFormKey((value) => value + 1);
              setSuccess('Settings saved successfully.');
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save general settings.';
              setError(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, isSubmitting, setFieldValue }) => (
            <Form className="emp-page">
              <section className="branch-form-section">
                <FormSectionHint
                  icon={<Building2 size={18} />}
                  title="A. Company Information"
                  subtitle="Legal identity, address and tax identifiers"
                />
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">
                      Company Name <span className="req">*</span>
                    </label>
                    <Field name="companyName" className="form-control" />
                    <ErrorMessage name="companyName" component="div" className="text-danger small" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Company Short Name</label>
                    <Field name="companyShortName" className="form-control" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Company Code</label>
                    <Field name="companyCode" className="form-control" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Company Logo</label>
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control"
                      onChange={(event) => onLogoChange(event, setFieldValue)}
                    />
                    {values.companyLogo ? (
                      <div className="mt-2">
                        <img
                          src={values.companyLogo}
                          alt="Company logo preview"
                          style={{ maxHeight: 64, maxWidth: 160, objectFit: 'contain' }}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-link text-danger"
                          onClick={() => void setFieldValue('companyLogo', '')}
                        >
                          Remove
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Company Address</label>
                    <Field
                      as="textarea"
                      name="companyAddress"
                      className="form-control"
                      rows={3}
                    />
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
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Pincode</label>
                    <Field name="pincode" className="form-control" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Phone Number</label>
                    <Field name="phoneNumber" className="form-control" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Email Address</label>
                    <Field name="emailAddress" className="form-control" />
                    <ErrorMessage
                      name="emailAddress"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label branch-form-label">Website</label>
                    <Field name="website" className="form-control" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">GST Number</label>
                    <Field name="gstNumber" className="form-control" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">PAN Number</label>
                    <Field name="panNumber" className="form-control" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">CIN Number</label>
                    <Field name="cinNumber" className="form-control" />
                  </div>
                </div>
              </section>

              <section className="branch-form-section">
                <FormSectionHint
                  icon={<Globe2 size={18} />}
                  title="B. Regional Settings"
                  subtitle="Language, timezone, date/time and currency formats"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Country</label>
                    <Field as="select" name="regionalCountry" className="form-select">
                      <option value="">Select country</option>
                      {lookups.countries.map((country) => (
                        <option key={country.countryId} value={country.countryName}>
                          {country.countryName}
                        </option>
                      ))}
                      {!lookups.countries.some((c) => c.countryName === values.regionalCountry) &&
                      values.regionalCountry ? (
                        <option value={values.regionalCountry}>{values.regionalCountry}</option>
                      ) : null}
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Language</label>
                    <Field as="select" name="defaultLanguage" className="form-select">
                      <option value="English">English</option>
                      <option value="Tamil">Tamil</option>
                      <option value="Hindi">Hindi</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Time Zone</label>
                    <Field as="select" name="timeZone" className="form-select">
                      <option value="Asia/Kolkata">Asia/Kolkata</option>
                      <option value="Asia/Dubai">Asia/Dubai</option>
                      <option value="UTC">UTC</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Date Format</label>
                    <Field as="select" name="dateFormat" className="form-select">
                      <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                      <option value="MM-DD-YYYY">MM-DD-YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Time Format</label>
                    <Field as="select" name="timeFormat" className="form-select">
                      <option value="12 Hours">12 Hours</option>
                      <option value="24 Hours">24 Hours</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Currency</label>
                    <Field name="currency" className="form-control" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Currency Symbol</label>
                    <Field name="currencySymbol" className="form-control" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Decimal Places</label>
                    <Field name="decimalPlaces" type="number" min={0} max={6} className="form-control" />
                    <ErrorMessage
                      name="decimalPlaces"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Number Format</label>
                    <Field as="select" name="numberFormat" className="form-select">
                      <option value="Indian (1,00,000)">Indian (1,00,000)</option>
                      <option value="International (100,000)">International (100,000)</option>
                    </Field>
                  </div>
                </div>
              </section>

              <section className="branch-form-section">
                <FormSectionHint
                  icon={<LayoutDashboard size={18} />}
                  title="C. Application Preferences"
                  subtitle="Dashboard, theme and confirmation behaviour"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Dashboard</label>
                    <Field as="select" name="defaultDashboard" className="form-select">
                      <option value="Overview">Overview</option>
                      <option value="Collections">Collections</option>
                      <option value="Auctions">Auctions</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Landing Page</label>
                    <Field name="defaultLandingPage" className="form-control" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Page Size</label>
                    <Field as="select" name="defaultPageSize" className="form-select">
                      <option value="10">10</option>
                      <option value="25">25</option>
                      <option value="50">50</option>
                      <option value="100">100</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Theme</label>
                    <Field as="select" name="defaultTheme" className="form-select">
                      <option value="Default">Default</option>
                      <option value="Compact">Compact</option>
                      <option value="Contrast">Contrast</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">First Day of Week</label>
                    <Field as="select" name="firstDayOfWeek" className="form-select">
                      <option value="Sunday">Sunday</option>
                      <option value="Monday">Monday</option>
                    </Field>
                  </div>
                  <div className="col-md-4 d-flex align-items-end">
                    <div className="form-check">
                      <Field
                        type="checkbox"
                        name="enableDarkMode"
                        className="form-check-input"
                        id="enableDarkMode"
                      />
                      <label className="form-check-label" htmlFor="enableDarkMode">
                        Enable Dark Mode
                      </label>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="form-check">
                      <Field
                        type="checkbox"
                        name="enableConfirmBeforeDelete"
                        className="form-check-input"
                        id="enableConfirmBeforeDelete"
                      />
                      <label className="form-check-label" htmlFor="enableConfirmBeforeDelete">
                        Enable Confirmation Before Delete
                      </label>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="form-check">
                      <Field
                        type="checkbox"
                        name="enableConfirmBeforeLogout"
                        className="form-check-input"
                        id="enableConfirmBeforeLogout"
                      />
                      <label className="form-check-label" htmlFor="enableConfirmBeforeLogout">
                        Enable Confirmation Before Logout
                      </label>
                    </div>
                  </div>
                </div>
              </section>

              <section className="branch-form-section mb-0">
                <FormSectionHint
                  icon={<SlidersHorizontal size={18} />}
                  title="D. Default Application Values"
                  subtitle="Branch, financial year and transaction defaults"
                />
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Branch</label>
                    <Field as="select" name="defaultBranchId" className="form-select">
                      <option value="">Select branch</option>
                      {lookups.branches.map((branch) => (
                        <option key={branch.branchId} value={String(branch.branchId)}>
                          {branch.branchCode} — {branch.branchName}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Financial Year</label>
                    <Field as="select" name="defaultFinancialYearId" className="form-select">
                      <option value="">Select financial year</option>
                      {lookups.financialYears.map((year) => (
                        <option key={year.financialYearId} value={String(year.financialYearId)}>
                          {year.yearCode} — {year.yearName}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Receipt Date</label>
                    <Field as="select" name="defaultReceiptDate" className="form-select">
                      <option value="Today">Today</option>
                      <option value="Last Working Day">Last Working Day</option>
                      <option value="Blank">Blank</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Voucher Date</label>
                    <Field as="select" name="defaultVoucherDate" className="form-select">
                      <option value="Today">Today</option>
                      <option value="Last Working Day">Last Working Day</option>
                      <option value="Blank">Blank</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Transaction Mode</label>
                    <Field as="select" name="defaultTransactionMode" className="form-select">
                      <option value="Cash">Cash</option>
                      <option value="Bank">Bank</option>
                      <option value="UPI">UPI</option>
                      <option value="Cheque">Cheque</option>
                    </Field>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label branch-form-label">Default Print Format</label>
                    <Field as="select" name="defaultPrintFormat" className="form-select">
                      <option value="PDF">PDF</option>
                      <option value="HTML">HTML</option>
                      <option value="Thermal">Thermal</option>
                    </Field>
                  </div>
                </div>
              </section>

              <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => void load()}
                  disabled={isSubmitting}
                >
                  Reset
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                  <Save size={16} className="me-1" />
                  {isSubmitting ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </Form>
          )}
        </Formik>
      ) : null}

      {!loading ? (
        <div className="text-muted small mt-3 d-flex align-items-center gap-2">
          <Settings2 size={14} />
          Changes are written to company, preference and default settings tables with history.
        </div>
      ) : null}
    </div>
  );
}
