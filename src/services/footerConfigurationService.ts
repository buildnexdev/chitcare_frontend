import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the FooterConfigurationRecord type.
*/
export type FooterConfigurationRecord = {
  footerConfigId: number;
  configurationName: string;
  documentTypes: string[];
  companyName: string;
  companyAddress: string;
  phoneNumber: string;
  emailAddress: string;
  website: string;
  footerText: string;
  termsAndConditions: string;
  authorizedPersonName: string;
  designation: string;
  signatureImage: string;
  status: 'Active' | 'Inactive';
};

/*
 * This function is used to define the FooterConfigurationFormValues type.
*/
export type FooterConfigurationFormValues = {
  configurationName: string;
  documentTypes: string[];
  companyName: string;
  companyAddress: string;
  phoneNumber: string;
  emailAddress: string;
  website: string;
  footerText: string;
  termsAndConditions: string;
  authorizedPersonName: string;
  designation: string;
  signatureImage: string;
  status: 'Active' | 'Inactive';
};

/*
 * This function is used to define the emptyFooterConfigurationForm type.
*/
export const emptyFooterConfigurationForm = (): FooterConfigurationFormValues => ({
  configurationName: '',
  documentTypes: [],
  companyName: '',
  companyAddress: '',
  phoneNumber: '',
  emailAddress: '',
  website: '',
  footerText: '',
  termsAndConditions: '',
  authorizedPersonName: '',
  designation: '',
  signatureImage: '',
  status: 'Active',
});

export const footerConfigurationApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/footer-configuration', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: FooterConfigurationRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  lookups: () =>
    api
      .get('/footer-configuration/lookups')
      .then((response) => unwrapApiData<{ documentTypes: string[] }>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/footer-configuration', payload)
      .then((response) => unwrapApiData<{ footerConfigId: number }>(response.data)),

  update: (footerConfigId: number, payload: Record<string, unknown>) =>
    api
      .put(`/footer-configuration/${footerConfigId}`, payload)
      .then((response) => unwrapApiData<{ footerConfigId: number }>(response.data)),

  deactivate: (footerConfigId: number) =>
    api
      .patch(`/footer-configuration/${footerConfigId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ footerConfigId: number; status: string }>(response.data)
      ),
};
