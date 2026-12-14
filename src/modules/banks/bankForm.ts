/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank form for the banks.
 */
import * as Yup from 'yup';
import {
  emptyBankForm,
  type BankDetail,
  type BankFormValues,
} from '../../services/bankService';

/*
 * This function is used to define the bankMoney type.
*/
export const bankMoney = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the bankSchema type.
*/
export const bankSchema = (isEdit: boolean) =>
  Yup.object({
    bankName: Yup.string().trim().required('Bank name is required'),
    bankType: Yup.string().required('Bank type is required'),
    accountHolderName: Yup.string().trim().required('Account holder name is required'),
    accountType: Yup.string().required('Account type is required'),
    ifscCode: Yup.string()
      .trim()
      .required('IFSC code is required')
      .matches(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, 'Enter a valid 11-character IFSC code'),
    bankBranchName: Yup.string().trim().required('Bank branch name is required'),
    accountNumber: isEdit
      ? Yup.string().trim()
      : Yup.string().trim().required('Account number is required'),
    confirmAccountNumber: Yup.string().when('accountNumber', {
      is: (value: string) => Boolean(value && value.trim()),
      then: (s) =>
        s
          .required('Confirm the account number')
          .oneOf([Yup.ref('accountNumber')], 'Account numbers must match'),
      otherwise: (s) => s.nullable(),
    }),
    pincode: Yup.string()
      .trim()
      .matches(/^\d{6}$/, { message: 'Enter a 6-digit pincode', excludeEmptyString: true }),
    bankEmail: Yup.string().trim().email('Enter a valid email'),
    branchIds: Yup.array().when('branchScope', {
      is: 'Selected Branches',
      then: (s) => s.min(1, 'Select at least one branch'),
      otherwise: (s) => s,
    }),
    approvalLevel: Yup.string().when('approvalRequired', {
      is: true,
      then: (s) => s.required('Approval level is required'),
      otherwise: (s) => s.nullable(),
    }),
  });

/*
 * This function is used to define the str type.
*/
const str = (value: string | null | undefined) => value ?? '';

/*
 * This function is used to define the idStr type.
*/
const idStr = (value: number | null | undefined) => (value ? String(value) : '');

/*
 * This function is used to define the numStr type.
*/
const numStr = (value: number | null | undefined) =>
  value === null || value === undefined ? '' : String(value);

/*
 * This function is used to define the bankToForm type.
*/
export const bankToForm = (detail: BankDetail): BankFormValues => ({
  ...emptyBankForm(),
  bankCode: detail.bankCode,
  bankName: detail.bankName,
  bankShortName: str(detail.bankShortName),
  bankType: detail.bankType,
  description: str(detail.description),
  status: detail.status,
  accountHolderName: detail.accountHolderName,
  accountNumber: '',
  confirmAccountNumber: '',
  accountType: detail.accountType,
  ifscCode: detail.ifscCode,
  micrCode: str(detail.micrCode),
  bankBranchName: detail.bankBranchName,
  branchAddress: str(detail.branchAddress),
  city: str(detail.city),
  district: str(detail.district),
  state: str(detail.state),
  pincode: str(detail.pincode),
  companyName: detail.companyName ?? 'Chit Solution',
  branchScope: detail.branchScope,
  branchIds: detail.branchIds.map(String),
  defaultBranchId: idStr(detail.defaultBranchId),
  responsiblePersonId: idStr(detail.responsiblePersonId),
  accountUsages: detail.accountUsages,
  linkedLedgerAccountId: idStr(detail.linkedLedgerAccountId),
  openingBalance: String(detail.openingBalance ?? 0),
  openingBalanceType: detail.openingBalanceType,
  openingBalanceDate: str(detail.openingBalanceDate),
  reconciliationRequired: detail.reconciliationRequired,
  allowDirectPosting: detail.allowDirectPosting,
  allowBankTransfers: detail.allowBankTransfers,
  allowChequeTransactions: detail.allowChequeTransactions,
  allowOnlineTransactions: detail.allowOnlineTransactions,
  upiId: str(detail.upiId),
  upiEnabled: detail.upiEnabled,
  netBankingEnabled: detail.netBankingEnabled,
  neftEnabled: detail.neftEnabled,
  rtgsEnabled: detail.rtgsEnabled,
  impsEnabled: detail.impsEnabled,
  chequeEnabled: detail.chequeEnabled,
  minimumTransferAmount: numStr(detail.minimumTransferAmount),
  maximumTransferAmount: numStr(detail.maximumTransferAmount),
  approvalRequired: detail.approvalRequired,
  approvalLevel: str(detail.approvalLevel),
  customerId: str(detail.customerId),
  bankContactNumber: str(detail.bankContactNumber),
  bankEmail: str(detail.bankEmail),
  relationshipManager: str(detail.relationshipManager),
  accountOpeningDate: str(detail.accountOpeningDate),
  accountClosingDate: str(detail.accountClosingDate),
  supportingDocuments: str(detail.supportingDocuments),
  remarks: str(detail.remarks),
});

/*
 * This function is used to define the text type.
*/
const text = (value: string) => value.trim() || null;

/*
 * This function is used to define the optionalNumber type.
*/
const optionalNumber = (value: string) => (value ? Number(value) : null);

/*
 * This function is used to define the buildBankPayload type.
*/
export const buildBankPayload = (values: BankFormValues) => ({
  bankCode: text(values.bankCode),
  bankName: values.bankName.trim(),
  bankShortName: text(values.bankShortName),
  bankType: values.bankType,
  description: text(values.description),
  status: values.status,
  accountHolderName: values.accountHolderName.trim(),
  accountNumber: text(values.accountNumber),
  confirmAccountNumber: text(values.confirmAccountNumber),
  accountType: values.accountType,
  ifscCode: values.ifscCode.trim().toUpperCase(),
  micrCode: text(values.micrCode),
  bankBranchName: values.bankBranchName.trim(),
  branchAddress: text(values.branchAddress),
  city: text(values.city),
  district: text(values.district),
  state: text(values.state),
  pincode: text(values.pincode),
  companyName: values.companyName,
  branchScope: values.branchScope,
  branchIds: values.branchScope === 'All Branches' ? [] : values.branchIds.map(Number),
  defaultBranchId: optionalNumber(values.defaultBranchId),
  responsiblePersonId: optionalNumber(values.responsiblePersonId),
  accountUsages: values.accountUsages,
  linkedLedgerAccountId: optionalNumber(values.linkedLedgerAccountId),
  openingBalance: values.openingBalance ? Number(values.openingBalance) : 0,
  openingBalanceType: values.openingBalanceType,
  openingBalanceDate: values.openingBalanceDate || null,
  reconciliationRequired: values.reconciliationRequired,
  allowDirectPosting: values.allowDirectPosting,
  allowBankTransfers: values.allowBankTransfers,
  allowChequeTransactions: values.allowChequeTransactions,
  allowOnlineTransactions: values.allowOnlineTransactions,
  upiId: text(values.upiId),
  upiEnabled: values.upiEnabled,
  netBankingEnabled: values.netBankingEnabled,
  neftEnabled: values.neftEnabled,
  rtgsEnabled: values.rtgsEnabled,
  impsEnabled: values.impsEnabled,
  chequeEnabled: values.chequeEnabled,
  minimumTransferAmount: optionalNumber(values.minimumTransferAmount),
  maximumTransferAmount: optionalNumber(values.maximumTransferAmount),
  approvalRequired: values.approvalRequired,
  approvalLevel: values.approvalLevel || null,
  customerId: text(values.customerId),
  bankContactNumber: text(values.bankContactNumber),
  bankEmail: text(values.bankEmail),
  relationshipManager: text(values.relationshipManager),
  accountOpeningDate: values.accountOpeningDate || null,
  accountClosingDate: values.accountClosingDate || null,
  supportingDocuments: text(values.supportingDocuments),
  remarks: text(values.remarks),
});
