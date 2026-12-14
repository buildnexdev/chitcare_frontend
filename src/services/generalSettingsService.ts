/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the general settings service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the GeneralSettingsRecord type.
*/
export type GeneralSettingsRecord = {
  company: {
    companySettingId: number | null;
    companyName: string;
    companyShortName: string;
    companyCode: string;
    companyLogo: string;
    companyAddress: string;
    countryId: number | null;
    stateId: number | null;
    districtId: number | null;
    cityId: number | null;
    pincode: string;
    phoneNumber: string;
    emailAddress: string;
    website: string;
    gstNumber: string;
    panNumber: string;
    cinNumber: string;
  };
  regional: {
    generalPreferenceId: number | null;
    country: string;
    defaultLanguage: string;
    timeZone: string;
    dateFormat: string;
    timeFormat: string;
    currency: string;
    currencySymbol: string;
    decimalPlaces: number;
    numberFormat: string;
  };
  application: {
    applicationPreferenceId: number | null;
    defaultDashboard: string;
    defaultLandingPage: string;
    defaultPageSize: number;
    enableDarkMode: boolean;
    defaultTheme: string;
    firstDayOfWeek: string;
    enableConfirmBeforeDelete: boolean;
    enableConfirmBeforeLogout: boolean;
  };
  defaults: {
    defaultSettingId: number | null;
    defaultBranchId: number | null;
    defaultFinancialYearId: number | null;
    defaultReceiptDate: string;
    defaultVoucherDate: string;
    defaultTransactionMode: string;
    defaultPrintFormat: string;
  };
};

/*
 * This function is used to define the GeneralSettingsFormValues type.
*/
export type GeneralSettingsFormValues = {
  companyName: string;
  companyShortName: string;
  companyCode: string;
  companyLogo: string;
  companyAddress: string;
  countryId: string;
  stateId: string;
  districtId: string;
  cityId: string;
  pincode: string;
  phoneNumber: string;
  emailAddress: string;
  website: string;
  gstNumber: string;
  panNumber: string;
  cinNumber: string;
  regionalCountry: string;
  defaultLanguage: string;
  timeZone: string;
  dateFormat: string;
  timeFormat: string;
  currency: string;
  currencySymbol: string;
  decimalPlaces: string;
  numberFormat: string;
  defaultDashboard: string;
  defaultLandingPage: string;
  defaultPageSize: string;
  enableDarkMode: boolean;
  defaultTheme: string;
  firstDayOfWeek: string;
  enableConfirmBeforeDelete: boolean;
  enableConfirmBeforeLogout: boolean;
  defaultBranchId: string;
  defaultFinancialYearId: string;
  defaultReceiptDate: string;
  defaultVoucherDate: string;
  defaultTransactionMode: string;
  defaultPrintFormat: string;
};

/*
 * This function is used to define the GeneralSettingsLookups type.
*/
export type GeneralSettingsLookups = {
  branches: Array<{ branchId: number; branchCode: string; branchName: string }>;
  financialYears: Array<{ financialYearId: number; yearCode: string; yearName: string }>;
  countries: Array<{ countryId: number; countryName: string }>;
};

/*
 * This function is used to define the emptyGeneralSettingsForm type.
*/
export const emptyGeneralSettingsForm = (): GeneralSettingsFormValues => ({
  companyName: '',
  companyShortName: '',
  companyCode: '',
  companyLogo: '',
  companyAddress: '',
  countryId: '',
  stateId: '',
  districtId: '',
  cityId: '',
  pincode: '',
  phoneNumber: '',
  emailAddress: '',
  website: '',
  gstNumber: '',
  panNumber: '',
  cinNumber: '',
  regionalCountry: 'India',
  defaultLanguage: 'English',
  timeZone: 'Asia/Kolkata',
  dateFormat: 'DD-MM-YYYY',
  timeFormat: '12 Hours',
  currency: 'INR',
  currencySymbol: '₹',
  decimalPlaces: '2',
  numberFormat: 'Indian (1,00,000)',
  defaultDashboard: 'Overview',
  defaultLandingPage: '/dashboard/overview',
  defaultPageSize: '25',
  enableDarkMode: false,
  defaultTheme: 'Default',
  firstDayOfWeek: 'Monday',
  enableConfirmBeforeDelete: true,
  enableConfirmBeforeLogout: true,
  defaultBranchId: '',
  defaultFinancialYearId: '',
  defaultReceiptDate: 'Today',
  defaultVoucherDate: 'Today',
  defaultTransactionMode: 'Cash',
  defaultPrintFormat: 'PDF',
});

/*
 * This function is used to define the recordToForm type.
*/
export const recordToForm = (record: GeneralSettingsRecord): GeneralSettingsFormValues => ({
  companyName: record.company.companyName ?? '',
  companyShortName: record.company.companyShortName ?? '',
  companyCode: record.company.companyCode ?? '',
  companyLogo: record.company.companyLogo ?? '',
  companyAddress: record.company.companyAddress ?? '',
  countryId: record.company.countryId ? String(record.company.countryId) : '',
  stateId: record.company.stateId ? String(record.company.stateId) : '',
  districtId: record.company.districtId ? String(record.company.districtId) : '',
  cityId: record.company.cityId ? String(record.company.cityId) : '',
  pincode: record.company.pincode ?? '',
  phoneNumber: record.company.phoneNumber ?? '',
  emailAddress: record.company.emailAddress ?? '',
  website: record.company.website ?? '',
  gstNumber: record.company.gstNumber ?? '',
  panNumber: record.company.panNumber ?? '',
  cinNumber: record.company.cinNumber ?? '',
  regionalCountry: record.regional.country || 'India',
  defaultLanguage: record.regional.defaultLanguage || 'English',
  timeZone: record.regional.timeZone || 'Asia/Kolkata',
  dateFormat: record.regional.dateFormat || 'DD-MM-YYYY',
  timeFormat: record.regional.timeFormat || '12 Hours',
  currency: record.regional.currency || 'INR',
  currencySymbol: record.regional.currencySymbol || '₹',
  decimalPlaces: String(record.regional.decimalPlaces ?? 2),
  numberFormat: record.regional.numberFormat || 'Indian (1,00,000)',
  defaultDashboard: record.application.defaultDashboard || 'Overview',
  defaultLandingPage: record.application.defaultLandingPage || '/dashboard/overview',
  defaultPageSize: String(record.application.defaultPageSize || 25),
  enableDarkMode: Boolean(record.application.enableDarkMode),
  defaultTheme: record.application.defaultTheme || 'Default',
  firstDayOfWeek: record.application.firstDayOfWeek || 'Monday',
  enableConfirmBeforeDelete: Boolean(record.application.enableConfirmBeforeDelete),
  enableConfirmBeforeLogout: Boolean(record.application.enableConfirmBeforeLogout),
  defaultBranchId: record.defaults.defaultBranchId ? String(record.defaults.defaultBranchId) : '',
  defaultFinancialYearId: record.defaults.defaultFinancialYearId
    ? String(record.defaults.defaultFinancialYearId)
    : '',
  defaultReceiptDate: record.defaults.defaultReceiptDate || 'Today',
  defaultVoucherDate: record.defaults.defaultVoucherDate || 'Today',
  defaultTransactionMode: record.defaults.defaultTransactionMode || 'Cash',
  defaultPrintFormat: record.defaults.defaultPrintFormat || 'PDF',
});

/*
 * This function is used to define the buildGeneralSettingsPayload type.
*/
export const buildGeneralSettingsPayload = (values: GeneralSettingsFormValues) => ({
  company: {
    companyName: values.companyName,
    companyShortName: values.companyShortName,
    companyCode: values.companyCode,
    companyLogo: values.companyLogo,
    companyAddress: values.companyAddress,
    countryId: values.countryId,
    stateId: values.stateId,
    districtId: values.districtId,
    cityId: values.cityId,
    pincode: values.pincode,
    phoneNumber: values.phoneNumber,
    emailAddress: values.emailAddress,
    website: values.website,
    gstNumber: values.gstNumber,
    panNumber: values.panNumber,
    cinNumber: values.cinNumber,
  },
  regional: {
    country: values.regionalCountry,
    defaultLanguage: values.defaultLanguage,
    timeZone: values.timeZone,
    dateFormat: values.dateFormat,
    timeFormat: values.timeFormat,
    currency: values.currency,
    currencySymbol: values.currencySymbol,
    decimalPlaces: values.decimalPlaces,
    numberFormat: values.numberFormat,
  },
  application: {
    defaultDashboard: values.defaultDashboard,
    defaultLandingPage: values.defaultLandingPage,
    defaultPageSize: values.defaultPageSize,
    enableDarkMode: values.enableDarkMode,
    defaultTheme: values.defaultTheme,
    firstDayOfWeek: values.firstDayOfWeek,
    enableConfirmBeforeDelete: values.enableConfirmBeforeDelete,
    enableConfirmBeforeLogout: values.enableConfirmBeforeLogout,
  },
  defaults: {
    defaultBranchId: values.defaultBranchId,
    defaultFinancialYearId: values.defaultFinancialYearId,
    defaultReceiptDate: values.defaultReceiptDate,
    defaultVoucherDate: values.defaultVoucherDate,
    defaultTransactionMode: values.defaultTransactionMode,
    defaultPrintFormat: values.defaultPrintFormat,
  },
});

export const generalSettingsApi = {
  get: () =>
    api.get('/general-settings').then((response) => unwrapApiData<GeneralSettingsRecord>(response.data)),

  lookups: () =>
    api
      .get('/general-settings/lookups')
      .then((response) => unwrapApiData<GeneralSettingsLookups>(response.data)),

  save: (payload: ReturnType<typeof buildGeneralSettingsPayload>) =>
    api
      .put('/general-settings', payload)
      .then((response) => unwrapApiData<GeneralSettingsRecord>(response.data)),
};
