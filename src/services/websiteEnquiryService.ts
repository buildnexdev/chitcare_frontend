/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 26/12/2026
 * @description Staff list of public website Join Now enquiries.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type WebsiteEnquiryRecord = {
  enquiryId: number;
  memberName: string;
  fatherName?: string;
  mobileNumber: string;
  location: string;
  address?: string;
  email?: string;
  chitAmount: number;
  groupId: number | null;
  groupName: string;
  branchId?: number | null;
  branchName?: string;
  status: string;
  createdAt: string | null;
};

export const websiteEnquiryApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/website-enquiries', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: WebsiteEnquiryRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),
};
