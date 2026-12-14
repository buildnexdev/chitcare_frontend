/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the receipt form utils for the member receipts.
 */
import * as Yup from 'yup';
import { CHEQUE_MODES } from '../../services/memberReceiptService';

export const MAX_AMOUNT = 999999999;
const MONEY_RE = /^\d+(\.\d{1,2})?$/;

/*
 * This function is used to define the money type.
*/
export const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

/*
 * This function is used to define the num type.
*/
export const num = (value: string | number | null | undefined) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/*
 * This function is used to define the isoOf type.
*/
const isoOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/*
 * This function is used to define the todayIso type.
*/
export const todayIso = () => isoOf(new Date());

/*
 * This function is used to define the monthsAgoIso type.
*/
export const monthsAgoIso = (months: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return isoOf(d);
};

/*
 * This function is used to define the sanitizeMoney type.
*/
export const sanitizeMoney = (raw: string) => {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

/*
 * This function is used to define the isChequeMode type.
*/
export const isChequeMode = (mode: string | undefined) => CHEQUE_MODES.has(mode ?? '');

/*
 * This function is used to define the moneyField type.
*/
export const moneyField = (label: string) =>
  Yup.string()
    .trim()
    .test('money', `${label} must be a valid amount (max 2 decimals)`, (value) =>
      !value ? true : MONEY_RE.test(value)
    )
    .test('max', `${label} is too large`, (value) => num(value) <= MAX_AMOUNT);

const codeField = Yup.string()
  .trim()
  .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -');

/** Rules shared by every receipt entry form (header, references and instrument details). */
export const receiptBaseRules = (modes: readonly string[]) => ({
  collectionAtBranchId: Yup.string().required('Collection At is required'),
  branchId: Yup.string().required('Branch is required'),
  mode: Yup.string().oneOf([...modes], 'Select a valid mode').required('Mode is required'),
  receiptDate: Yup.string()
    .required('Date of receipt is required')
    .test('not-future', 'Receipt date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  groupId: Yup.string().required('Group is required'),
  groupMemberId: Yup.string().required('Subscriber is required'),
  receiptSeries: codeField.max(10, 'Max 10 characters'),
  receiptNo: Yup.string()
    .trim()
    .max(10, 'Max 10 digits')
    .matches(/^\d*$/, 'Receipt number must be digits only'),
  trNo: codeField.max(20, 'Max 20 characters'),
  trDate: Yup.string()
    .test('tr-required', 'TR date is required when TR No is entered', function (value) {
      return !(this.parent.trNo ?? '').trim() || Boolean(value);
    })
    .test('tr-future', 'TR date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  debitToLabel: Yup.string().trim().max(100, 'Max 100 characters'),
  receiptAmount: moneyField('Receipt amount')
    .required('Receipt amount is required')
    .test('gt0', 'Receipt amount must be greater than 0', (value) => num(value) > 0),
  subscriptionAmount: moneyField('Subscription'),
  discount: moneyField('Discount').test(
    'lte-amount',
    'Discount cannot exceed the receipt amount',
    function (value) {
      return num(value) <= num(this.parent.receiptAmount);
    }
  ),
  chequeNumber: Yup.string()
    .trim()
    .when('mode', ([mode], field) => {
      if (mode === 'DD/Cheque') {
        return field
          .required('Cheque / DD number is required')
          .matches(/^\d{6}$/, 'Cheque / DD number must be 6 digits');
      }
      if (mode === 'RTGS/NEFT') {
        return field
          .required('UTR / reference number is required')
          .matches(/^[A-Za-z0-9]{6,22}$/, 'UTR must be 6–22 letters or digits');
      }
      return field;
    }),
  chequeDate: Yup.string().when('mode', ([mode], field) => {
    if (!isChequeMode(mode)) return field;
    const base = field.required('Instrument date is required');
    if (mode === 'DD/Cheque') {
      return base.test(
        'stale',
        'Cheque / DD older than 3 months is not valid',
        (value) => !value || value >= monthsAgoIso(3)
      );
    }
    return base.test('future', 'Transfer date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    );
  }),
  chequeBank: Yup.string()
    .trim()
    .when('mode', ([mode], field) =>
      isChequeMode(mode)
        ? field.required('Bank name is required').min(2, 'Enter a valid bank name').max(100)
        : field
    ),
  chequePlace: Yup.string().trim().max(60, 'Max 60 characters'),
});
