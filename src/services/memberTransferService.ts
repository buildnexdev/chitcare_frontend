import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the MemberTransferRecord type.
*/
export type MemberTransferRecord = {
  transferId: number;
  branchId: number;
  branchName: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  transferDate: string | null;
  transferorName: string;
  transfereeName: string;
  transfereeMemberId: number | null;
  businessAgent: string | null;
  collectionAgent: string | null;
  authorizedBy: string | null;
  reasons: string | null;
  addressCorr: 'Home' | 'Office' | string;
  enrollmentDate: string | null;
  transferorAddress: string | null;
  transfereeAddress: string | null;
  nomineeName: string | null;
  nomineeRelation: string | null;
  nomineeAge: number | null;
  fillSubscriberAddress: boolean;
  nomineeDoorNo: string | null;
  nomineeStreet: string | null;
  nomineeAddress: string | null;
  nomineePhone: string | null;
  nomineeCity: string | null;
  nomineeDistrict: string | null;
  nomineeState: string | null;
  nomineeCountry: string | null;
  nomineePincode: string | null;
  status: string;
};

/*
 * This function is used to define the MemberTransferFormValues type.
*/
export type MemberTransferFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  transferDate: string;
  transferorName: string;
  transfereeName: string;
  businessAgent: string;
  collectionAgent: string;
  authorizedBy: string;
  reasons: string;
  addressCorr: 'Home' | 'Office';
  enrollmentDate: string;
  transferorAddress: string;
  transfereeAddress: string;
  nomineeName: string;
  nomineeRelation: string;
  nomineeAge: string;
  fillSubscriberAddress: boolean;
  nomineeDoorNo: string;
  nomineeStreet: string;
  nomineeAddress: string;
  nomineePhone: string;
  nomineeCity: string;
  nomineeDistrict: string;
  nomineeState: string;
  nomineeCountry: string;
  nomineePincode: string;
};

/*
 * This function is used to define the emptyMemberTransferForm type.
*/
export const emptyMemberTransferForm = (): MemberTransferFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  transferDate: new Date().toISOString().slice(0, 10),
  transferorName: '',
  transfereeName: '',
  businessAgent: '',
  collectionAgent: '',
  authorizedBy: '',
  reasons: '',
  addressCorr: 'Home',
  enrollmentDate: '',
  transferorAddress: '',
  transfereeAddress: '',
  nomineeName: '',
  nomineeRelation: '',
  nomineeAge: '',
  fillSubscriberAddress: false,
  nomineeDoorNo: '',
  nomineeStreet: '',
  nomineeAddress: '',
  nomineePhone: '',
  nomineeCity: '',
  nomineeDistrict: '',
  nomineeState: '',
  nomineeCountry: '',
  nomineePincode: '',
});

/*
 * This function is used to define the recordToMemberTransferForm type.
*/
export const recordToMemberTransferForm = (
  record: MemberTransferRecord
): MemberTransferFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: String(record.groupId || ''),
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  transferDate: record.transferDate ? String(record.transferDate).slice(0, 10) : '',
  transferorName: record.transferorName ?? '',
  transfereeName: record.transfereeName ?? '',
  businessAgent: record.businessAgent ?? '',
  collectionAgent: record.collectionAgent ?? '',
  authorizedBy: record.authorizedBy ?? '',
  reasons: record.reasons ?? '',
  addressCorr: record.addressCorr === 'Office' ? 'Office' : 'Home',
  enrollmentDate: record.enrollmentDate ? String(record.enrollmentDate).slice(0, 10) : '',
  transferorAddress: record.transferorAddress ?? '',
  transfereeAddress: record.transfereeAddress ?? '',
  nomineeName: record.nomineeName ?? '',
  nomineeRelation: record.nomineeRelation ?? '',
  nomineeAge: record.nomineeAge != null ? String(record.nomineeAge) : '',
  fillSubscriberAddress: Boolean(record.fillSubscriberAddress),
  nomineeDoorNo: record.nomineeDoorNo ?? '',
  nomineeStreet: record.nomineeStreet ?? '',
  nomineeAddress: record.nomineeAddress ?? '',
  nomineePhone: record.nomineePhone ?? '',
  nomineeCity: record.nomineeCity ?? '',
  nomineeDistrict: record.nomineeDistrict ?? '',
  nomineeState: record.nomineeState ?? '',
  nomineeCountry: record.nomineeCountry ?? '',
  nomineePincode: record.nomineePincode ?? '',
});

/*
 * This function is used to define the buildMemberTransferPayload type.
*/
export const buildMemberTransferPayload = (values: MemberTransferFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  transferDate: values.transferDate || null,
  transferorName: values.transferorName.trim() || null,
  transfereeName: values.transfereeName.trim() || null,
  businessAgent: values.businessAgent.trim() || null,
  collectionAgent: values.collectionAgent.trim() || null,
  authorizedBy: values.authorizedBy.trim() || null,
  reasons: values.reasons.trim() || null,
  addressCorr: values.addressCorr,
  enrollmentDate: values.enrollmentDate || null,
  transferorAddress: values.transferorAddress.trim() || null,
  transfereeAddress: values.transfereeAddress.trim() || null,
  nomineeName: values.nomineeName.trim() || null,
  nomineeRelation: values.nomineeRelation.trim() || null,
  nomineeAge: values.nomineeAge ? Number(values.nomineeAge) : null,
  fillSubscriberAddress: values.fillSubscriberAddress,
  nomineeDoorNo: values.nomineeDoorNo.trim() || null,
  nomineeStreet: values.nomineeStreet.trim() || null,
  nomineeAddress: values.nomineeAddress.trim() || null,
  nomineePhone: values.nomineePhone.trim() || null,
  nomineeCity: values.nomineeCity.trim() || null,
  nomineeDistrict: values.nomineeDistrict.trim() || null,
  nomineeState: values.nomineeState.trim() || null,
  nomineeCountry: values.nomineeCountry.trim() || null,
  nomineePincode: values.nomineePincode.trim() || null,
});

export const memberTransferApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/member-transfers', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: MemberTransferRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/member-transfers/${id}`).then((r) => unwrapApiData<MemberTransferRecord>(r.data)),
  preview: (groupId: number, ticketNumber: string) =>
    api
      .get('/member-transfers/preview', { params: { groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/member-transfers', payload)
      .then((r) => unwrapApiData<{ transferId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/member-transfers/${id}`, payload)
      .then((r) => unwrapApiData<{ transferId: number }>(r.data)),
  remove: (id: number) =>
    api
      .delete(`/member-transfers/${id}`)
      .then((r) => unwrapApiData<{ transferId: number }>(r.data)),
};
