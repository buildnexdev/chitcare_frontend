/**
 * @description Form-XVII chit receipt slip data and helpers.
 */
import { generalSettingsApi } from '../../services/generalSettingsService';
import { resolveUploadUrl } from '../../services/groupSubscriberService';
import {
  memberReceiptApi,
  type InstallmentPreviewRow,
  type MemberReceiptFormValues,
  type MemberReceiptRecord,
  type ReceiptPreview,
} from '../../services/memberReceiptService';
import type { SuitFileReceiptRecord } from '../../services/suitFileReceiptService';
import type { AccountVoucherFormValues, AccountVoucherRecord } from '../../services/accountVoucherService';

/**
 * @description Chit receipt company type
 */
export type ChitReceiptCompany = {
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  logoUrl: string;
};

/**
 * @description Chit receipt slip data type
 */
export type ChitReceiptSlipData = {
  company: ChitReceiptCompany;
  title: string;
  billNo: string;
  billDate: string;
  trDate: string;
  trNo: string;
  copyLabel: string;
  subscriberName: string;
  subscriberAddress: string;
  groupLabel: string;
  ticketNo: string;
  members: string;
  status: string;
  previousDues: number;
  currentInst: string;
  arrearsInst: string;
  currentDue: number;
  arrears: number;
  dueTotal: number;
  dividend: number;
  bonus: number;
  subscription: number;
  icCharges: number;
  bankCharges: number;
  others: number;
  totalReceived: number;
  chequeNo: string;
  chequeDate: string;
  bankDrawnOn: string;
  chequePlace: string;
  collectionAgent: string;
};

/**
 * @description Ones array
 */
const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const twoDigits = (value: number) => {
  if (value < 20) return ONES[value];
  const ten = TENS[Math.floor(value / 10)];
  const one = ONES[value % 10];
  return one ? `${ten} ${one}` : ten;
};

const threeDigits = (value: number) => {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  if (hundred && rest) return `${ONES[hundred]} Hundred ${twoDigits(rest)}`;
  if (hundred) return `${ONES[hundred]} Hundred`;
  return twoDigits(rest);
};

export const amountInWords = (amount: number) => {
  const rupees = Math.floor(Math.abs(amount));
  const paise = Math.round((Math.abs(amount) - rupees) * 100);
  if (rupees === 0 && paise === 0) return 'Zero Rupees Only';

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;
  const parts = [
    crore ? `${threeDigits(crore)} Crore` : '',
    lakh ? `${threeDigits(lakh)} Lakh` : '',
    thousand ? `${threeDigits(thousand)} Thousand` : '',
    rest ? threeDigits(rest) : '',
  ].filter(Boolean);

  const rupeeText = `${parts.join(' ') || 'Zero'} Rupee${rupees === 1 ? '' : 's'}`;
  const paiseText = paise ? ` and ${twoDigits(paise)} Paise` : '';
  return `${rupeeText}${paiseText} Only`;
};

export const formatSlipDate = (value: string | null | undefined) => {
  if (!value) return '—';
  const iso = String(value).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso.split('-').reverse().join('/');
  return String(value);
};

export const formatSlipMoney = (value: number | null | undefined) =>
  Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const num = (value: string | number | null | undefined) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const dash = (value: string | null | undefined) => (value && String(value).trim() ? String(value).trim() : '—');

let companyCache: ChitReceiptCompany | null = null;

export const loadReceiptCompany = async (): Promise<ChitReceiptCompany> => {
  if (companyCache) return companyCache;
  try {
    const settings = await generalSettingsApi.get();
    const company = settings.company;
    const address = [company.companyAddress, company.pincode].filter(Boolean).join(' - ');
    companyCache = {
      companyName: company.companyName || 'Chit Fund Solution',
      companyAddress: address,
      companyPhone: company.phoneNumber || '',
      logoUrl: resolveUploadUrl(company.companyLogo) || '/brand/chit-solution-logo.png',
    };
  } catch {
    companyCache = {
      companyName: 'Chit Fund Solution',
      companyAddress: '',
      companyPhone: '',
      logoUrl: '/brand/chit-solution-logo.png',
    };
  }
  return companyCache;
};

const installmentLabel = (from: number | null | undefined, to: number | null | undefined) => {
  if (from && to && from !== to) return `${from}-${to}`;
  if (from) return String(from);
  if (to) return String(to);
  return '—';
};

const previewStatus = (preview?: ReceiptPreview | null) => {
  if (!preview) return 'NPS';
  if ((preview.balance ?? 0) <= 0 && (preview.netDue ?? 0) <= 0) return 'PS';
  return preview.paid > 0 ? 'PS' : 'NPS';
};

const currentInstallment = (
  from: number | null | undefined,
  to: number | null | undefined,
  history?: InstallmentPreviewRow[]
) => {
  const label = installmentLabel(from, to);
  if (label !== '—') return label;
  const due = history?.find((row) => row.due > 0);
  return due ? String(due.instNo) : '—';
};

export const emptyCompany = (): ChitReceiptCompany => ({
  companyName: 'Chit Fund Solution',
  companyAddress: '',
  companyPhone: '',
  logoUrl: '/brand/chit-solution-logo.png',
});

export const slipFromRecord = (
  record: MemberReceiptRecord,
  company: ChitReceiptCompany,
  preview?: ReceiptPreview | null,
  title = 'CHIT RECEIPT (FORM-XVII)'
): ChitReceiptSlipData => {
  const subscription = num(record.subscriptionAmount) || num(record.receiptAmount);
  const icCharges = num(record.incCharge) + num(record.enrollmentFee) + num(record.verifCharge);
  const others = num(record.otherCharges) + num(record.penalty) + num(record.totalCharges);
  const previousDues = Math.max(0, num(preview?.netDue) - num(record.receiptAmount));
  const currentDue = num(preview?.monthlySubscription) || subscription;
  const arrears = Math.max(0, previousDues);
  return {
    company,
    title,
    billNo: dash(record.receiptNumber),
    billDate: formatSlipDate(record.receiptDate),
    trDate: formatSlipDate(record.trDate || record.receiptDate),
    trNo: dash(record.trNo),
    copyLabel: 'SUBSCRIBER COPY',
    subscriberName: dash(record.subscriberName),
    subscriberAddress: dash(preview?.memberAddress),
    groupLabel: dash(record.groupCode || record.chitGroupName || preview?.chitGroupCode),
    ticketNo: dash(record.ticketNumber || preview?.ticketNumber || preview?.chitNumber),
    members: '1',
    status: previewStatus(preview),
    previousDues,
    currentInst: currentInstallment(record.installmentFrom, record.installmentTo, preview?.installmentHistory),
    arrearsInst: previousDues > 0 ? currentInstallment(record.installmentFrom, record.installmentTo, preview?.installmentHistory) : '—',
    currentDue,
    arrears,
    dueTotal: currentDue + arrears,
    dividend: 0,
    bonus: num(record.discount) + num(record.incentive),
    subscription,
    icCharges,
    bankCharges: num(record.bankCharges),
    others,
    totalReceived: num(record.receiptAmount),
    chequeNo: dash(record.chequeNumber),
    chequeDate: formatSlipDate(record.chequeDate),
    bankDrawnOn: dash(record.chequeBank),
    chequePlace: dash(record.chequePlace),
    collectionAgent: dash(record.collectionAgentName),
  };
};

export const slipFromForm = (
  values: MemberReceiptFormValues,
  company: ChitReceiptCompany,
  extras: {
    title?: string;
    receiptNumber?: string;
    address?: string;
    preview?: ReceiptPreview | null;
    groupCode?: string;
    ticket?: string;
    collectionAgent?: string;
  } = {}
): ChitReceiptSlipData => {
  const subscription = num(values.subscriptionAmount) || num(values.receiptAmount);
  const icCharges = num(values.incCharge) + num(values.enrollmentFee) + num(values.verifCharge);
  const others = num(values.otherCharges) + num(values.penalty) + num(values.totalCharges);
  const previousDues = Math.max(0, num(extras.preview?.netDue) - num(values.receiptAmount));
  const currentDue = num(extras.preview?.monthlySubscription) || subscription;
  return {
    company,
    title: extras.title || 'CHIT RECEIPT (FORM-XVII)',
    billNo: dash(extras.receiptNumber || [values.receiptSeries, values.receiptNo].filter(Boolean).join('/')),
    billDate: formatSlipDate(values.receiptDate),
    trDate: formatSlipDate(values.trDate || values.receiptDate),
    trNo: dash(values.trNo),
    copyLabel: 'SUBSCRIBER COPY',
    subscriberName: dash(values.subscriberName),
    subscriberAddress: dash(extras.address || extras.preview?.memberAddress),
    groupLabel: dash(extras.groupCode || values.chitGroupName || extras.preview?.chitGroupCode),
    ticketNo: dash(extras.ticket || values.ticketNumber),
    members: '1',
    status: previewStatus(extras.preview),
    previousDues,
    currentInst: currentInstallment(Number(values.installmentFrom) || null, Number(values.installmentTo) || null, extras.preview?.installmentHistory),
    arrearsInst: previousDues > 0 ? currentInstallment(Number(values.installmentFrom) || null, Number(values.installmentTo) || null, extras.preview?.installmentHistory) : '—',
    currentDue,
    arrears: previousDues,
    dueTotal: currentDue + previousDues,
    dividend: 0,
    bonus: num(values.discount) + num(values.incentive),
    subscription,
    icCharges,
    bankCharges: num(values.bankCharges),
    others,
    totalReceived: num(values.receiptAmount),
    chequeNo: dash(values.chequeNumber),
    chequeDate: formatSlipDate(values.chequeDate),
    bankDrawnOn: dash(values.chequeBank),
    chequePlace: dash(values.chequePlace),
    collectionAgent: dash(extras.collectionAgent),
  };
};

export const slipFromSuitFile = (
  record: SuitFileReceiptRecord,
  company: ChitReceiptCompany
): ChitReceiptSlipData => ({
  company,
  title: 'CHIT RECEIPT (FORM-XVII)',
  billNo: dash([record.receiptSeries, record.receiptNo].filter(Boolean).join(' / ') || String(record.receiptId)),
  billDate: formatSlipDate(record.receiptDate),
  trDate: formatSlipDate(record.trDate || record.receiptDate),
  trNo: dash(record.trNo),
  copyLabel: 'SUBSCRIBER COPY',
  subscriberName: dash(record.subscriberName),
  subscriberAddress: '—',
  groupLabel: dash(record.groupCode || record.groupName),
  ticketNo: dash(record.ticketNumber),
  members: '1',
  status: num(record.netDue) > 0 ? 'NPS' : 'PS',
  previousDues: Math.max(0, num(record.netDue) - num(record.receiptAmount)),
  currentInst: '—',
  arrearsInst: '—',
  currentDue: num(record.payable) || num(record.receiptAmount),
  arrears: Math.max(0, num(record.netDue) - num(record.receiptAmount)),
  dueTotal: num(record.netDue) || num(record.receiptAmount),
  dividend: 0,
  bonus: 0,
  subscription: num(record.onAccount) || num(record.receiptAmount),
  icCharges: 0,
  bankCharges: 0,
  others: num(record.totalCharges) || num(record.penalty),
  totalReceived: num(record.receiptAmount),
  chequeNo: dash(record.chequeNumber),
  chequeDate: formatSlipDate(record.chequeDate),
  bankDrawnOn: dash(record.chequeBank),
  chequePlace: dash(record.chequePlace),
  collectionAgent: '—',
});

export const slipFromSuitFileForm = (
  values: {
    receiptSeries: string;
    receiptNo: string;
    receiptDate: string;
    trDate: string;
    trNo: string;
    subscriberName: string;
    ticketNumber: string;
    receiptAmount: string;
    onAccount: string;
    totalCharges: string;
    chequeNumber: string;
    chequeDate: string;
    chequeBank: string;
    chequePlace: string;
    memberAddress?: string;
    chitGroupCode?: string;
    payable?: string;
    netDue?: string;
    penalty?: string;
  },
  company: ChitReceiptCompany,
  groupCode?: string
): ChitReceiptSlipData => {
  const received = num(values.receiptAmount);
  const netDue = num(values.netDue);
  const previousDues = Math.max(0, netDue - received);
  return {
    company,
    title: 'CHIT RECEIPT (FORM-XVII)',
    billNo: dash([values.receiptSeries, values.receiptNo].filter(Boolean).join(' / ')),
    billDate: formatSlipDate(values.receiptDate),
    trDate: formatSlipDate(values.trDate || values.receiptDate),
    trNo: dash(values.trNo),
    copyLabel: 'SUBSCRIBER COPY',
    subscriberName: dash(values.subscriberName),
    subscriberAddress: dash(values.memberAddress),
    groupLabel: dash(groupCode || values.chitGroupCode),
    ticketNo: dash(values.ticketNumber),
    members: '1',
    status: netDue > 0 ? 'NPS' : 'PS',
    previousDues,
    currentInst: '—',
    arrearsInst: '—',
    currentDue: num(values.payable) || received,
    arrears: previousDues,
    dueTotal: netDue || received,
    dividend: 0,
    bonus: 0,
    subscription: num(values.onAccount) || received,
    icCharges: 0,
    bankCharges: 0,
    others: num(values.totalCharges) || num(values.penalty),
    totalReceived: received,
    chequeNo: dash(values.chequeNumber),
    chequeDate: formatSlipDate(values.chequeDate),
    bankDrawnOn: dash(values.chequeBank),
    chequePlace: dash(values.chequePlace),
    collectionAgent: '—',
  };
};

const voucherCheque = (
  lines: Array<{
    chequeNumber?: string | null;
    chequeDate?: string | null;
    chequeBank?: string | null;
    chequePlace?: string | null;
  }>
) => lines.find((line) => line.chequeNumber || line.chequeDate || line.chequeBank) ?? null;

export const slipFromVoucher = (
  record: AccountVoucherRecord,
  company: ChitReceiptCompany
): ChitReceiptSlipData => {
  const cheque = voucherCheque(record.lines || []);
  const received = num(record.grandTotal);
  const party = dash(record.headerAccountName || record.lines?.[0]?.accountName);
  return {
    company,
    title: 'CHIT RECEIPT (FORM-XVII)',
    billNo: dash(`${record.voucherSeries} ${record.voucherNo}`.trim()),
    billDate: formatSlipDate(record.voucherDate),
    trDate: formatSlipDate(record.voucherDate),
    trNo: dash(record.transactionCode),
    copyLabel: 'SUBSCRIBER COPY',
    subscriberName: party,
    subscriberAddress: dash(record.headerNarration),
    groupLabel: dash(record.branchName),
    ticketNo: '—',
    members: '1',
    status: 'PS',
    previousDues: 0,
    currentInst: '—',
    arrearsInst: '—',
    currentDue: received,
    arrears: 0,
    dueTotal: received,
    dividend: 0,
    bonus: 0,
    subscription: received,
    icCharges: 0,
    bankCharges: 0,
    others: 0,
    totalReceived: received,
    chequeNo: dash(cheque?.chequeNumber),
    chequeDate: formatSlipDate(cheque?.chequeDate),
    bankDrawnOn: dash(cheque?.chequeBank),
    chequePlace: dash(cheque?.chequePlace),
    collectionAgent: '—',
  };
};

export const slipFromVoucherForm = (
  values: AccountVoucherFormValues,
  company: ChitReceiptCompany,
  extras: { transactionCode?: string; grandTotal?: number } = {}
): ChitReceiptSlipData => {
  const cheque = voucherCheque(values.lines || []);
  const received =
    extras.grandTotal ??
    (num(values.grandTotal) ||
      values.lines.reduce((sum, line) => sum + num(line.amount || line.creditAmount || line.debitAmount), 0));
  return {
    company,
    title: 'CHIT RECEIPT (FORM-XVII)',
    billNo: dash(`${values.voucherSeries} ${values.voucherNo}`.trim()),
    billDate: formatSlipDate(values.voucherDate),
    trDate: formatSlipDate(values.voucherDate),
    trNo: dash(extras.transactionCode),
    copyLabel: 'SUBSCRIBER COPY',
    subscriberName: dash(values.headerAccountName || values.lines[0]?.accountName),
    subscriberAddress: dash(values.headerNarration),
    groupLabel: '—',
    ticketNo: '—',
    members: '1',
    status: 'PS',
    previousDues: 0,
    currentInst: '—',
    arrearsInst: '—',
    currentDue: received,
    arrears: 0,
    dueTotal: received,
    dividend: 0,
    bonus: 0,
    subscription: received,
    icCharges: 0,
    bankCharges: 0,
    others: 0,
    totalReceived: received,
    chequeNo: dash(cheque?.chequeNumber),
    chequeDate: formatSlipDate(cheque?.chequeDate),
    bankDrawnOn: dash(cheque?.chequeBank),
    chequePlace: dash(cheque?.chequePlace),
    collectionAgent: '—',
  };
};

export const slipFromCancelReceipt = (
  values: {
    receiptDate: string;
    subscriberName: string;
    groupCode: string;
    ticketNumber: string;
    receiptSeries: string;
    receiptNo: string;
    receiptAmount: string;
    cancellationReason?: string;
  },
  company: ChitReceiptCompany
): ChitReceiptSlipData => {
  const received = num(values.receiptAmount);
  return {
    company,
    title: 'CHIT RECEIPT (FORM-XVII)',
    billNo: dash([values.receiptSeries, values.receiptNo].filter(Boolean).join(' / ')),
    billDate: formatSlipDate(values.receiptDate),
    trDate: formatSlipDate(values.receiptDate),
    trNo: '—',
    copyLabel: 'SUBSCRIBER COPY',
    subscriberName: dash(values.subscriberName),
    subscriberAddress: dash(values.cancellationReason),
    groupLabel: dash(values.groupCode),
    ticketNo: dash(values.ticketNumber),
    members: '1',
    status: 'NPS',
    previousDues: 0,
    currentInst: '—',
    arrearsInst: '—',
    currentDue: received,
    arrears: 0,
    dueTotal: received,
    dividend: 0,
    bonus: 0,
    subscription: received,
    icCharges: 0,
    bankCharges: 0,
    others: 0,
    totalReceived: received,
    chequeNo: '—',
    chequeDate: '—',
    bankDrawnOn: '—',
    chequePlace: '—',
    collectionAgent: '—',
  };
};

export const loadSlipFromReceiptId = async (receiptId: number, title?: string) => {
  const [company, record] = await Promise.all([loadReceiptCompany(), memberReceiptApi.get(receiptId)]);
  let preview: ReceiptPreview | null = null;
  if (record.groupMemberId) {
    try {
      preview = await memberReceiptApi.preview(record.groupMemberId);
    } catch {
      preview = null;
    }
  }
  return slipFromRecord(record, company, preview, title);
};
