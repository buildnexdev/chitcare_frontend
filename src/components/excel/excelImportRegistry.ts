/**
 * @description Creation-page Excel columns and bulk import through the existing create APIs.
 */
import { accessUserApi } from '../../services/accessUserService';
import { accountApi } from '../../services/accountService';
import { accountBudgetApi } from '../../services/accountBudgetService';
import { accountGroupApi } from '../../services/accountGroupService';
import { accountVoucherApi, type AccountVoucherType } from '../../services/accountVoucherService';
import { advocateApi } from '../../services/advocateService';
import { agentAdvancePaymentApi } from '../../services/agentAdvancePaymentService';
import { agentApi } from '../../services/agentService';
import { agentCommissionBillApi } from '../../services/agentCommissionBillService';
import { agentCommissionPaymentApi } from '../../services/agentCommissionPaymentService';
import { areaApi } from '../../services/areaService';
import { attendanceApi, ATTENDANCE_STATUSES, type AttendanceStatus } from '../../services/attendanceService';
import { auctionEntryApi } from '../../services/auctionEntryService';
import { badDebitDeclarationApi } from '../../services/badDebitDeclarationService';
import { bankApi } from '../../services/bankService';
import { bidAdvanceApi } from '../../services/bidAdvanceService';
import { bidOfferLetterApi } from '../../services/bidOfferLetterService';
import { bidPaymentApi } from '../../services/bidPaymentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { chitPledgeApi } from '../../services/chitPledgeService';
import { costCategoryApi } from '../../services/costCategoryService';
import { costCenterApi } from '../../services/costCenterService';
import { courtApi } from '../../services/courtService';
import { courtDairyApi } from '../../services/courtDairyService';
import { creditBalanceReturnApi } from '../../services/creditBalanceReturnService';
import { departmentApi, type DepartmentRecord } from '../../services/departmentService';
import { designationApi } from '../../services/designationService';
import { fdrApi } from '../../services/fdrService';
import { groupCommencementApi } from '../../services/groupCommencementService';
import { groupSubscriberApi } from '../../services/groupSubscriberService';
import { guarantorApi } from '../../services/guarantorService';
import { issuedChequeApi } from '../../services/issuedChequeService';
import { leaveApi } from '../../services/leaveService';
import { legalHandoverApi } from '../../services/legalHandoverService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import { memberReceiptApi, type ReceiptType } from '../../services/memberReceiptService';
import { memberRemovalApi } from '../../services/memberRemovalService';
import { memberTransferApi } from '../../services/memberTransferService';
import { payrollApi } from '../../services/payrollService';
import { penaltyApi } from '../../services/penaltyService';
import { psoApi } from '../../services/psoService';
import { reallotmentApi } from '../../services/reallotmentService';
import { receiptCancellationApi } from '../../services/receiptCancellationService';
import { receivedChequeApi } from '../../services/receivedChequeService';
import { removalPaymentApi } from '../../services/removalPaymentService';
import { roleApi } from '../../services/roleService';
import { routeApi } from '../../services/routeService';
import { selfChitApi } from '../../services/selfChitService';
import { staffApi } from '../../services/staffService';
import { staffTrBookEntryApi, staffTrBookIssueApi } from '../../services/staffTrBookService';
import { standardNarrationApi } from '../../services/standardNarrationService';
import { subRefPaymentApi } from '../../services/subRefPaymentService';
import { subscriptionRefundApi } from '../../services/subscriptionRefundService';
import { suitCauseApi } from '../../services/suitCauseService';
import { suitFileApi } from '../../services/suitFileService';
import { suitFileDecreeApi } from '../../services/suitFileDecreeService';
import { suitFileEpAttachmentApi } from '../../services/suitFileEpAttachmentService';
import { suitFileEpClosingApi } from '../../services/suitFileEpClosingService';
import { suitFileEpDeclarationApi } from '../../services/suitFileEpDeclarationService';
import { suitFileExpenseApi } from '../../services/suitFileExpenseService';
import { suitFileReceiptApi } from '../../services/suitFileReceiptService';
import { suitFileSettlementApi } from '../../services/suitFileSettlementService';
import { suretyFormApprovalApi } from '../../services/suretyFormApprovalService';
import { suretyFormIssueApi } from '../../services/suretyFormIssueService';
import { suretyFormSubmissionApi } from '../../services/suretyFormSubmissionService';
import { supportApi } from '../../services/supportService';
import { transactionTypeApi } from '../../services/transactionTypeService';
import { trBookApi } from '../../services/trBookService';
import type { ExcelColumn } from './excelSheet';

export type ExcelImportDefinition = {
  path: string;
  title: string;
  fileName: string;
  columns: ExcelColumn[];
  importRow: (row: Record<string, string>, lookups: ExcelLookups) => Promise<void>;
  prepareSample?: () => Promise<ExcelColumn[]>;
};

const PAGE = { page: 1, pageSize: 200 };
const today = () => new Date().toISOString().slice(0, 10);
const norm = (value: string) => value.trim().toLowerCase();

const need = (row: Record<string, string>, key: string, label: string) => {
  const value = row[key]?.trim() ?? '';
  if (!value) throw new Error(`${label} is required.`);
  return value;
};

const amount = (value: string, label: string) => {
  const parsed = Number(String(value).replace(/,/g, ''));
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${label} must be greater than zero.`);
  return parsed;
};

export const excelDate = (value: string) => {
  const text = value.trim();
  if (!text) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parts = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (parts) return `${parts[3]}-${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
  if (/^\d+(\.\d+)?$/.test(text)) {
    const serial = Math.round(Number(text));
    const utc = Date.UTC(1899, 11, 30) + serial * 86400000;
    return new Date(utc).toISOString().slice(0, 10);
  }
  return text;
};

const toFormData = (payload: Record<string, unknown>) => {
  const data = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    data.append(key, String(value));
  });
  return data;
};

const findNamed = <T>(
  rows: T[],
  value: string,
  label: string,
  names: Array<(row: T) => string | null | undefined>
) => {
  const needle = norm(value);
  const match = rows.find((row) => names.some((name) => norm(String(name(row) ?? '')) === needle));
  if (!match) throw new Error(`${label} "${value}" was not found.`);
  return match;
};

export class ExcelLookups {
  private branches?: BranchRecord[];
  private groups?: ChitGroupListRecord[];
  private departments?: DepartmentRecord[];
  private members?: MemberListRecord[];

  async branch(value: string) {
    this.branches ??= (await branchApi.list({ ...PAGE, status: 'Active' })).data ?? [];
    if (!this.branches.length) this.branches = (await branchApi.list(PAGE)).data ?? [];
    return findNamed(this.branches, value, 'Branch', [
      (row) => row.branchName,
      (row) => row.branchCode,
      (row) => String(row.branchID),
    ]);
  }

  async firstBranchName() {
    this.branches ??= (await branchApi.list({ ...PAGE, status: 'Active' })).data ?? [];
    return this.branches[0]?.branchName ?? 'Head Office';
  }

  async group(value: string) {
    this.groups ??= (await chitGroupApi.list(PAGE)).data ?? [];
    return findNamed(this.groups, value, 'Chit group', [
      (row) => row.groupCode,
      (row) => row.groupName,
      (row) => String(row.groupId),
    ]);
  }

  async department(value: string) {
    this.departments ??= (await departmentApi.list(PAGE)).data ?? [];
    return findNamed(this.departments, value, 'Department', [
      (row) => row.departmentName,
      (row) => row.departmentCode,
      (row) => String(row.departmentId),
    ]);
  }

  async member(value: string) {
    this.members ??= (await memberApi.list(PAGE)).data ?? [];
    return findNamed(this.members, value, 'Member', [
      (row) => row.memberCode,
      (row) => row.memberName,
      (row) => row.mobileNumber,
      (row) => String(row.memberId),
    ]);
  }

  async groupMember(groupValue: string, ticket: string) {
    const group = await this.group(groupValue);
    const members = (await memberReceiptApi.groupMembers(group.groupId)).data ?? [];
    const needle = norm(ticket);
    const match = members.find(
      (row) =>
        norm(String(row.ticketNumber ?? '')) === needle ||
        norm(String(row.chitNumber ?? '')) === needle ||
        norm(String(row.memberCode ?? '')) === needle
    );
    if (!match) throw new Error(`Ticket "${ticket}" was not found in ${group.groupCode}.`);
    return { group, member: match };
  }
}

const col = (key: string, header: string, sample: string, required = false): ExcelColumn => ({
  key,
  header,
  sample,
  required,
});

const ticketCols = (dateHeader: string, amountHeader = 'Amount') => [
  col('branch', 'Branch', 'Head Office', true),
  col('group', 'Group Code', 'GRP001', true),
  col('ticket', 'Ticket No', '1', true),
  col('date', dateHeader, today(), true),
  col('amount', amountHeader, '1000', true),
  col('narration', 'Narration', ''),
];

const importTicketMoney = async (
  row: Record<string, string>,
  lookups: ExcelLookups,
  create: (payload: Record<string, unknown>) => Promise<unknown>,
  dateKey: string
) => {
  const branch = await lookups.branch(need(row, 'branch', 'Branch'));
  const group = await lookups.group(need(row, 'group', 'Group Code'));
  await create({
    branchId: branch.branchID,
    groupId: group.groupId,
    ticketNumber: need(row, 'ticket', 'Ticket No'),
    [dateKey]: excelDate(need(row, 'date', 'Date')),
    amount: amount(need(row, 'amount', 'Amount'), 'Amount'),
    paidAmt: amount(need(row, 'amount', 'Amount'), 'Amount'),
    narration: row.narration || null,
  });
};

const receiptImport =
  (receiptType: ReceiptType, mode: string) =>
  async (row: Record<string, string>, lookups: ExcelLookups) => {
    const branch = await lookups.branch(need(row, 'branch', 'Branch'));
    const { group, member } = await lookups.groupMember(need(row, 'group', 'Group Code'), need(row, 'ticket', 'Ticket No'));
    await memberReceiptApi.create({
      receiptType,
      branchId: branch.branchID,
      collectionAtBranchId: branch.branchID,
      mode: row.mode || mode,
      paymentMode: row.mode || mode,
      receiptDate: excelDate(need(row, 'date', 'Receipt Date')),
      groupId: group.groupId,
      ticketNumber: need(row, 'ticket', 'Ticket No'),
      groupMemberId: member.groupMemberId,
      subscriberName: member.subscriberName,
      receiptAmount: amount(need(row, 'amount', 'Amount'), 'Amount'),
    });
  };

const voucherImport =
  (voucherType: AccountVoucherType) =>
  async (row: Record<string, string>, lookups: ExcelLookups) => {
    const branch = await lookups.branch(need(row, 'branch', 'Branch'));
    const accounts = (await accountApi.list(PAGE)).data ?? [];
    const lineAccount = findNamed(accounts, need(row, 'account', 'Account'), 'Account', [
      (item) => item.accountName,
      (item) => item.accountCode,
    ]);
    const lines =
      voucherType === 'Journal'
        ? [
            {
              accountId: lineAccount.accountId,
              accountName: lineAccount.accountName,
              debitAmount: amount(need(row, 'debit', 'Debit'), 'Debit'),
              creditAmount: 0,
              amount: amount(need(row, 'debit', 'Debit'), 'Debit'),
            },
            {
              accountId: findNamed(accounts, need(row, 'creditAccount', 'Credit Account'), 'Credit Account', [
                (item) => item.accountName,
                (item) => item.accountCode,
              ]).accountId,
              accountName: row.creditAccount,
              debitAmount: 0,
              creditAmount: amount(need(row, 'credit', 'Credit'), 'Credit'),
              amount: amount(need(row, 'credit', 'Credit'), 'Credit'),
            },
          ]
        : [
            {
              accountId: lineAccount.accountId,
              accountName: lineAccount.accountName,
              amount: amount(need(row, 'amount', 'Amount'), 'Amount'),
              narration: row.narration || null,
            },
          ];
    await accountVoucherApi.create({
      voucherType,
      branchId: branch.branchID,
      voucherDate: excelDate(need(row, 'date', 'Voucher Date')),
      headerAccountName: row.headerAccount || null,
      headerNarration: row.narration || null,
      lines,
    });
  };

const definitions: ExcelImportDefinition[] = [
  {
    path: '/organization/branch-management/add',
    title: 'Branch Entry',
    fileName: 'branch-sample',
    columns: [
      col('branchName', 'Branch Name', 'Sample Branch', true),
      col('branchPincode', 'Pincode', '600001', true),
      col('branchCity', 'City', 'Chennai'),
      col('branchPhoneNumber', 'Phone', ''),
      col('branchMailId', 'Email', ''),
      col('branchAddressLine1', 'Address', ''),
    ],
    importRow: async (row) => {
      await branchApi.create({
        branchName: need(row, 'branchName', 'Branch Name'),
        branchPincode: need(row, 'branchPincode', 'Pincode'),
        branchCity: row.branchCity || null,
        branchPhoneNumber: row.branchPhoneNumber || null,
        branchMailId: row.branchMailId || null,
        branchAddressLine1: row.branchAddressLine1 || null,
      });
    },
  },
  {
    path: '/organization/department-management/add',
    title: 'Department Entry',
    fileName: 'department-sample',
    columns: [
      col('departmentName', 'Department Name', 'Sample Department', true),
      col('branch', 'Branch', 'Head Office', true),
      col('shortName', 'Short Name', 'SMPL'),
      col('description', 'Description', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await departmentApi.create({
        departmentName: need(row, 'departmentName', 'Department Name'),
        branchId: branch.branchID,
        shortName: row.shortName || null,
        description: row.description || null,
        status: 'Active',
      });
    },
  },
  {
    path: '/organization/designation-management/add',
    title: 'Designation Entry',
    fileName: 'designation-sample',
    columns: [
      col('designationName', 'Designation Name', 'Sample Designation', true),
      col('department', 'Department', 'Sample Department', true),
    ],
    importRow: async (row, lookups) => {
      const department = await lookups.department(need(row, 'department', 'Department'));
      await designationApi.create({
        designationName: need(row, 'designationName', 'Designation Name'),
        departmentId: department.departmentId,
        status: 'Active',
      });
    },
  },
  {
    path: '/organization/area-management/add',
    title: 'Area Entry',
    fileName: 'area-sample',
    columns: [
      col('areaName', 'Area Name', 'Sample Area', true),
      col('branch', 'Branch', 'Head Office', true),
      col('state', 'State', 'Tamil Nadu', true),
      col('district', 'District', 'Chennai', true),
      col('city', 'City', 'Chennai'),
      col('pincode', 'Pincode', '600001'),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await areaApi.create({
        areaName: need(row, 'areaName', 'Area Name'),
        branchId: branch.branchID,
        state: need(row, 'state', 'State'),
        district: need(row, 'district', 'District'),
        city: row.city || null,
        pincode: row.pincode || null,
        status: 'Active',
      });
    },
  },
  {
    path: '/organization/route-management/add',
    title: 'Route Entry',
    fileName: 'route-sample',
    columns: [
      col('routeName', 'Route Name', 'Sample Route', true),
      col('branch', 'Branch', 'Head Office', true),
      col('area', 'Area', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const areaIds: number[] = [];
      if (row.area) {
        const areas = (await areaApi.list(PAGE)).data ?? [];
        areaIds.push(
          findNamed(areas, row.area, 'Area', [(item) => item.areaName, (item) => item.areaCode]).areaId
        );
      }
      await routeApi.create({
        routeName: need(row, 'routeName', 'Route Name'),
        branchId: branch.branchID,
        areaIds,
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/member-management/add',
    title: 'Member Registration',
    fileName: 'member-sample',
    columns: [
      col('memberName', 'Member Name', 'Sample Member', true),
      col('mobileNumber', 'Mobile', '9876500001', true),
      col('branch', 'Branch', 'Head Office', true),
      col('fatherHusbandName', 'Father / Husband', ''),
      col('email', 'Email', ''),
      col('addressLine1', 'Address', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await memberApi.create({
        memberName: need(row, 'memberName', 'Member Name'),
        mobileNumber: need(row, 'mobileNumber', 'Mobile').replace(/\D/g, '').slice(0, 10),
        branchId: branch.branchID,
        fatherHusbandName: row.fatherHusbandName || null,
        email: row.email || null,
        addresses: row.addressLine1
          ? [{ addressType: 'Residential', addressLine1: row.addressLine1 }]
          : [],
      });
    },
  },
  {
    path: '/masters/chit-group-management/add',
    title: 'Chit Group Entry',
    fileName: 'chit-group-sample',
    columns: [
      col('groupName', 'Group Name', 'Sample Group', true),
      col('branch', 'Branch', 'Head Office', true),
      col('chitType', 'Chit Type', 'Monthly', true),
      col('numberOfMembers', 'Members', '20', true),
      col('groupStartDate', 'Start Date', today(), true),
      col('duration', 'Duration Months', '20', true),
      col('monthly', 'Monthly Subscription', '5000', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const members = Number(need(row, 'numberOfMembers', 'Members'));
      const monthly = Number(need(row, 'monthly', 'Monthly Subscription'));
      await chitGroupApi.create({
        groupName: need(row, 'groupName', 'Group Name'),
        branchId: branch.branchID,
        chitType: row.chitType || 'Monthly',
        numberOfMembers: members,
        groupStartDate: excelDate(need(row, 'groupStartDate', 'Start Date')),
        groupStatus: 'Draft',
        financial: {
          chitDurationMonths: Number(row.duration || members),
          monthlySubscriptionAmount: monthly,
          totalChitValue: members * monthly,
        },
      });
    },
  },
  {
    path: '/masters/guarantor-management/add',
    title: 'Guarantor Entry',
    fileName: 'guarantor-sample',
    columns: [
      col('guarantorName', 'Guarantor Name', 'Sample Guarantor', true),
      col('mobileNumber', 'Mobile', '9876500002', true),
      col('addressLine1', 'Address Line 1', 'Sample Street', true),
      col('state', 'State', 'Tamil Nadu', true),
      col('district', 'District', 'Chennai', true),
      col('city', 'City', 'Chennai', true),
      col('pincode', 'Pincode', '600001', true),
    ],
    importRow: async (row) => {
      await guarantorApi.create({
        guarantorName: need(row, 'guarantorName', 'Guarantor Name'),
        mobileNumber: need(row, 'mobileNumber', 'Mobile'),
        address: {
          addressLine1: need(row, 'addressLine1', 'Address Line 1'),
          state: need(row, 'state', 'State'),
          district: need(row, 'district', 'District'),
          city: need(row, 'city', 'City'),
          pincode: need(row, 'pincode', 'Pincode'),
        },
      });
    },
  },
  {
    path: '/masters/agent-management/add',
    title: 'Agent Entry',
    fileName: 'agent-sample',
    columns: [
      col('agentName', 'Agent Name', 'Sample Agent', true),
      col('mobileNumber', 'Mobile', '9876500003', true),
      col('joiningDate', 'Joining Date', today(), true),
      col('branch', 'Branch', 'Head Office'),
    ],
    importRow: async (row, lookups) => {
      const branch = row.branch ? await lookups.branch(row.branch) : null;
      await agentApi.create({
        agentName: need(row, 'agentName', 'Agent Name'),
        mobileNumber: need(row, 'mobileNumber', 'Mobile'),
        joiningDate: excelDate(need(row, 'joiningDate', 'Joining Date')),
        branchId: branch?.branchID ?? null,
      });
    },
  },
  {
    path: '/masters/account-groups/add',
    title: 'Account Group Entry',
    fileName: 'account-group-sample',
    columns: [
      col('groupName', 'Group Name', 'Sample Account Group', true),
      col('parentGroup', 'Parent Group', 'Current Assets', true),
      col('shortName', 'Short Name', ''),
    ],
    importRow: async (row) => {
      const groups = (await accountGroupApi.list(PAGE)).data ?? [];
      const parent = findNamed(groups, need(row, 'parentGroup', 'Parent Group'), 'Parent Group', [
        (item) => item.groupName,
        (item) => item.groupCode,
      ]);
      await accountGroupApi.create({
        groupName: need(row, 'groupName', 'Group Name'),
        parentGroupId: parent.groupId,
        shortName: row.shortName || null,
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/accounts/add',
    title: 'Account Entry',
    fileName: 'account-sample',
    columns: [
      col('accountName', 'Account Name', 'Sample Ledger', true),
      col('accountGroup', 'Account Group', 'Cash-in-Hand', true),
      col('openingBalance', 'Opening Balance', '0'),
    ],
    importRow: async (row) => {
      const groups = (await accountGroupApi.list(PAGE)).data ?? [];
      const group = findNamed(groups, need(row, 'accountGroup', 'Account Group'), 'Account Group', [
        (item) => item.groupName,
        (item) => item.groupCode,
      ]);
      await accountApi.create({
        accountName: need(row, 'accountName', 'Account Name'),
        accountGroupId: group.groupId,
        openingBalance: Number(row.openingBalance || 0),
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/cost-categories/add',
    title: 'Cost Category Entry',
    fileName: 'cost-category-sample',
    columns: [
      col('categoryName', 'Category Name', 'Sample Cost Category', true),
      col('expenseAccount', 'Expense Ledger', 'Sample Ledger', true),
      col('categoryType', 'Category Type', 'Indirect Cost'),
    ],
    importRow: async (row) => {
      const accounts = (await accountApi.list(PAGE)).data ?? [];
      const ledger = findNamed(accounts, need(row, 'expenseAccount', 'Expense Ledger'), 'Expense Ledger', [
        (item) => item.accountName,
        (item) => item.accountCode,
      ]);
      await costCategoryApi.create({
        categoryName: need(row, 'categoryName', 'Category Name'),
        expenseLedgerAccountId: ledger.accountId,
        categoryType: row.categoryType || 'Indirect Cost',
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/cost-centers/add',
    title: 'Cost Center Entry',
    fileName: 'cost-center-sample',
    columns: [
      col('costCenterName', 'Cost Center Name', 'Sample Cost Center', true),
      col('costCenterType', 'Type', 'Other'),
      col('branch', 'Branch', ''),
      col('department', 'Department', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = row.branch ? await lookups.branch(row.branch) : null;
      const department = row.department ? await lookups.department(row.department) : null;
      await costCenterApi.create({
        costCenterName: need(row, 'costCenterName', 'Cost Center Name'),
        costCenterType: row.costCenterType || 'Other',
        branchId: branch?.branchID ?? null,
        departmentId: department?.departmentId ?? null,
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/standard-narrations/add',
    title: 'Standard Narration Entry',
    fileName: 'narration-sample',
    columns: [
      col('narrationTitle', 'Title', 'Sample Narration', true),
      col('narrationType', 'Type', 'General', true),
      col('narrationTemplate', 'Narration', 'Received from {member_name}', true),
      col('voucherType', 'Voucher Type', 'Receipt Voucher', true),
    ],
    importRow: async (row) => {
      await standardNarrationApi.create({
        narrationTitle: need(row, 'narrationTitle', 'Title'),
        narrationType: row.narrationType || 'General',
        narrationTemplate: need(row, 'narrationTemplate', 'Narration'),
        voucherTypes: [row.voucherType || 'Receipt Voucher'],
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/transaction-types/add',
    title: 'Transaction Type Entry',
    fileName: 'transaction-type-sample',
    columns: [
      col('transactionTypeName', 'Transaction Type', 'Sample Transaction', true),
      col('shortName', 'Short Name', 'SMPL', true),
      col('voucherType', 'Voucher Type', 'Receipt Voucher', true),
      col('transactionCategory', 'Category', 'Other'),
    ],
    importRow: async (row) => {
      await transactionTypeApi.create({
        transactionTypeName: need(row, 'transactionTypeName', 'Transaction Type'),
        shortName: need(row, 'shortName', 'Short Name'),
        voucherType: row.voucherType || 'Receipt Voucher',
        transactionCategory: row.transactionCategory || 'Other',
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/account-budgets/add',
    title: 'Account Budget Entry',
    fileName: 'account-budget-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('account', 'Ledger Account', 'Sample Ledger', true),
      col('financialYear', 'Financial Year', '2026-27', true),
      col('budgetAmount', 'Budget Amount', '100000', true),
      col('budgetPeriod', 'Budget Period', 'Yearly'),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const accounts = (await accountApi.list(PAGE)).data ?? [];
      const ledger = findNamed(accounts, need(row, 'account', 'Ledger Account'), 'Ledger Account', [
        (item) => item.accountName,
        (item) => item.accountCode,
      ]);
      const meta = await accountBudgetApi.meta();
      const year = findNamed(meta.financialYears ?? [], need(row, 'financialYear', 'Financial Year'), 'Financial Year', [
        (item) => item.financialYearName,
        (item) => item.financialYearCode,
        (item) => String(item.financialYearId),
      ]);
      await accountBudgetApi.create({
        branchId: branch.branchID,
        ledgerAccountId: ledger.accountId,
        accountGroupId: ledger.accountGroupId,
        financialYearId: year.financialYearId,
        budgetAmount: amount(need(row, 'budgetAmount', 'Budget Amount'), 'Budget Amount'),
        budgetPeriod: row.budgetPeriod || 'Yearly',
        budgetType: 'Expense',
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/banks/add',
    title: 'Bank Entry',
    fileName: 'bank-sample',
    columns: [
      col('bankName', 'Bank Name', 'Sample Bank', true),
      col('ifscCode', 'IFSC', 'SBIN0000001', true),
      col('bankBranchName', 'Bank Branch', 'Main Branch', true),
      col('accountHolderName', 'Account Holder', 'Chit Company'),
      col('accountNumber', 'Account Number', ''),
    ],
    importRow: async (row) => {
      await bankApi.create({
        bankName: need(row, 'bankName', 'Bank Name'),
        ifscCode: need(row, 'ifscCode', 'IFSC'),
        bankBranchName: need(row, 'bankBranchName', 'Bank Branch'),
        accountHolderName: row.accountHolderName || 'Chit Company',
        accountNumber: row.accountNumber || null,
        confirmAccountNumber: row.accountNumber || null,
        status: 'Active',
      });
    },
  },
  {
    path: '/masters/tr-book-management/add',
    title: 'TR Book Entry',
    fileName: 'tr-book-sample',
    columns: [
      col('trBookName', 'TR Book Name', 'Sample Cash Book', true),
      col('trBookType', 'Type', 'Cash Book', true),
      col('branch', 'Branch', 'Head Office', true),
      col('financialYear', 'Financial Year', '2026-27', true),
      col('account', 'Linked Ledger', 'Cash', true),
      col('openingBalanceDate', 'Opening Date', today(), true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const accounts = (await accountApi.list(PAGE)).data ?? [];
      const ledger = findNamed(accounts, need(row, 'account', 'Linked Ledger'), 'Linked Ledger', [
        (item) => item.accountName,
        (item) => item.accountCode,
      ]);
      const meta = await trBookApi.meta();
      const year = findNamed(meta.financialYears ?? [], need(row, 'financialYear', 'Financial Year'), 'Financial Year', [
        (item) => item.financialYearName,
        (item) => item.financialYearCode,
        (item) => String(item.financialYearId),
      ]);
      await trBookApi.create({
        trBookName: need(row, 'trBookName', 'TR Book Name'),
        trBookType: row.trBookType || 'Cash Book',
        branchId: branch.branchID,
        financialYearId: year.financialYearId,
        linkedLedgerAccountId: ledger.accountId,
        openingBalanceDate: excelDate(need(row, 'openingBalanceDate', 'Opening Date')),
        status: 'Active',
      });
    },
  },
];

const receiptDef = (path: string, title: string, fileName: string, type: ReceiptType, mode: string): ExcelImportDefinition => ({
  path,
  title,
  fileName,
  columns: [
    col('branch', 'Branch', 'Head Office', true),
    col('group', 'Group Code', 'GRP001', true),
    col('ticket', 'Ticket No', '1', true),
    col('date', 'Receipt Date', today(), true),
    col('amount', 'Amount', '1000', true),
    col('mode', 'Mode', mode, true),
  ],
  importRow: receiptImport(type, mode),
});

const moneyDef = (
  path: string,
  title: string,
  fileName: string,
  create: (payload: Record<string, unknown>) => Promise<unknown>,
  dateKey: string,
  dateHeader: string
): ExcelImportDefinition => ({
  path,
  title,
  fileName,
  columns: ticketCols(dateHeader),
  importRow: (row, lookups) => importTicketMoney(row, lookups, create, dateKey),
});

const voucherDef = (path: string, title: string, fileName: string, type: AccountVoucherType): ExcelImportDefinition => ({
  path,
  title,
  fileName,
  columns:
    type === 'Journal'
      ? [
          col('branch', 'Branch', 'Head Office', true),
          col('date', 'Voucher Date', today(), true),
          col('account', 'Debit Account', 'Cash', true),
          col('debit', 'Debit', '1000', true),
          col('creditAccount', 'Credit Account', 'Bank', true),
          col('credit', 'Credit', '1000', true),
          col('narration', 'Narration', ''),
        ]
      : [
          col('branch', 'Branch', 'Head Office', true),
          col('date', 'Voucher Date', today(), true),
          col('account', 'Account', 'Cash', true),
          col('amount', 'Amount', '1000', true),
          col('headerAccount', 'Header Account', ''),
          col('narration', 'Narration', ''),
        ],
  importRow: voucherImport(type),
});

const more: ExcelImportDefinition[] = [
  {
    path: '/suite-file-masters/courts/add',
    title: 'Court Entry',
    fileName: 'court-sample',
    columns: [
      col('courtName', 'Court Name', 'Sample Court', true),
      col('courtShort', 'Short Name', 'SC', true),
      col('branch', 'Branch', 'Head Office', true),
      col('cityName', 'City', 'Chennai', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await courtApi.create({
        courtName: need(row, 'courtName', 'Court Name'),
        courtShort: need(row, 'courtShort', 'Short Name'),
        branchId: branch.branchID,
        cityName: need(row, 'cityName', 'City'),
      });
    },
  },
  {
    path: '/suite-file-masters/advocates/add',
    title: 'Advocate Entry',
    fileName: 'advocate-sample',
    columns: [
      col('advocateName', 'Advocate Name', 'Sample Advocate', true),
      col('advocateShort', 'Short Name', 'SA', true),
      col('branch', 'Branch', 'Head Office', true),
      col('appointmentDate', 'Appointment Date', today(), true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await advocateApi.create({
        advocateName: need(row, 'advocateName', 'Advocate Name'),
        advocateShort: need(row, 'advocateShort', 'Short Name'),
        branchId: branch.branchID,
        appointmentDate: excelDate(need(row, 'appointmentDate', 'Appointment Date')),
      });
    },
  },
  {
    path: '/suite-file-masters/suit-causes/add',
    title: 'Suit Cause Entry',
    fileName: 'suit-cause-sample',
    columns: [col('suitCauseName', 'Suit Cause', 'Sample Cause', true)],
    importRow: async (row) => {
      await suitCauseApi.create({ suitCauseName: need(row, 'suitCauseName', 'Suit Cause') });
    },
  },
  {
    path: '/user-access/role-management/add',
    title: 'Role Entry',
    fileName: 'role-sample',
    columns: [
      col('roleName', 'Role Name', 'Sample Role', true),
      col('description', 'Description', ''),
    ],
    importRow: async (row) => {
      await roleApi.create({
        roleName: need(row, 'roleName', 'Role Name'),
        description: row.description || null,
        isActive: true,
      });
    },
  },
  {
    path: '/user-access/user-creation/add',
    title: 'User Creation',
    fileName: 'user-creation-sample',
    columns: [
      col('phoneNumber', 'Phone Number', '9876500004', true),
      col('username', 'Username', 'sampleuser', true),
      col('email', 'Mail ID', 'sampleuser@example.com', true),
      col('password', 'Password', 'ChangeMe@123', true),
      col('branch', 'Branch', 'Head Office', true),
      col('role', 'Role', 'Branch Manger', true),
      col('fingerprintAuth', 'Fingerprint Auth', '0'),
    ],
    importRow: async (row, lookups) => {
      const phoneNumber = need(row, 'phoneNumber', 'Phone Number');
      if (!/^[0-9]{10}$/.test(phoneNumber)) throw new Error('Phone Number must be 10 digits.');
      const email = need(row, 'email', 'Mail ID');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Mail ID is not valid.');
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const access = await accessUserApi.lookups();
      const role = findNamed(access.roles ?? [], need(row, 'role', 'Role'), 'Role', [
        (item) => item.roleName,
        (item) => item.roleCode,
      ]);
      const password = need(row, 'password', 'Password');
      if (password.length < 6) throw new Error('Password must be at least 6 characters.');
      await accessUserApi.create({
        phoneNumber,
        mobileNumber: phoneNumber,
        username: need(row, 'username', 'Username'),
        email,
        password,
        confirmPassword: password,
        branchId: branch.branchID,
        defaultBranchId: branch.branchID,
        roleId: role.roleId,
        fingerprintAuth: row.fingerprintAuth === '1' || row.fingerprintAuth.toLowerCase() === 'yes',
      });
    },
  },
  {
    path: '/user-access/user-management/add',
    title: 'User Management Entry',
    fileName: 'user-management-sample',
    columns: [
      col('phoneNumber', 'Phone Number', '9876500005', true),
      col('username', 'Username', 'sampleuser2', true),
      col('password', 'Password', 'ChangeMe@123', true),
      col('branch', 'Branch', 'Head Office', true),
      col('role', 'Role', 'Employee', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const access = await accessUserApi.lookups();
      const role = findNamed(access.roles ?? [], need(row, 'role', 'Role'), 'Role', [
        (item) => item.roleName,
        (item) => item.roleCode,
      ]);
      const password = need(row, 'password', 'Password');
      await accessUserApi.create({
        phoneNumber: need(row, 'phoneNumber', 'Phone Number'),
        mobileNumber: need(row, 'phoneNumber', 'Phone Number'),
        username: need(row, 'username', 'Username'),
        password,
        confirmPassword: password,
        branchId: branch.branchID,
        defaultBranchId: branch.branchID,
        roleId: role.roleId,
      });
    },
  },
  {
    path: '/settings/receipt-cancellation/add',
    title: 'Cancel Member Receipt',
    fileName: 'receipt-cancellation-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('subscriberName', 'Subscriber', 'Sample Member', true),
      col('groupCode', 'Group Code', 'GRP001', true),
      col('ticket', 'Ticket No', '1', true),
      col('receiptNumber', 'Receipt Number', 'MR/1', true),
      col('amount', 'Amount', '1000', true),
      col('reason', 'Reason', 'Other', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await receiptCancellationApi.create({
        branchId: branch.branchID,
        subscriberName: need(row, 'subscriberName', 'Subscriber'),
        groupCode: need(row, 'groupCode', 'Group Code'),
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        receiptNumber: need(row, 'receiptNumber', 'Receipt Number'),
        receiptAmount: amount(need(row, 'amount', 'Amount'), 'Amount'),
        cancellationDate: today(),
        cancellationReason: row.reason || 'Other',
      });
    },
  },
];

const staffPages = ['/masters/staffpage/new', '/hr/employees/new', '/hr/employee-information/new'];

const extraPages: ExcelImportDefinition[] = [
  ...staffPages.map((path) => ({
    path,
    title: 'Staff Entry',
    fileName: 'staff-sample',
    columns: [
      col('staffName', 'Staff Name', 'Sample Staff', true),
      col('branch', 'Branch', 'Head Office', true),
      col('role', 'Role', 'Employee', true),
      col('mobile', 'Mobile', '9876500006', true),
      col('password', 'Password', 'ChangeMe@123', true),
    ],
    importRow: async (row: Record<string, string>, lookups: ExcelLookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const roles = (await roleApi.list(PAGE)).data ?? [];
      const role = findNamed(roles, need(row, 'role', 'Role'), 'Role', [
        (item) => item.roleName,
        (item) => item.roleCode,
      ]);
      const formData = new FormData();
      formData.append(
        'payload',
        JSON.stringify({
          staffName: need(row, 'staffName', 'Staff Name'),
          branchId: branch.branchID,
          roleId: role.roleID,
          mobile: need(row, 'mobile', 'Mobile'),
          password: need(row, 'password', 'Password'),
          registrationDate: today(),
          dateOfJoining: today(),
        })
      );
      await staffApi.create(formData);
    },
  })),
  {
    path: '/masters/members/enrolment-entry',
    title: 'Enrolment Entry',
    fileName: 'enrolment-sample',
    columns: [
      col('group', 'Group Code', 'GRP001', true),
      col('member', 'Member Code', 'MEM001', true),
      col('ticket', 'Ticket No', '2', true),
      col('date', 'Enrolment Date', today(), true),
      col('amount', 'Subscription Amount', '5000', true),
    ],
    importRow: async (row, lookups) => {
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      const member = await lookups.member(need(row, 'member', 'Member Code'));
      await groupSubscriberApi.create(
        toFormData({
          groupId: group.groupId,
          memberId: member.memberId,
          ticketNumber: need(row, 'ticket', 'Ticket No'),
          enrollmentDate: excelDate(need(row, 'date', 'Enrolment Date')),
          subscriptionAmount: amount(need(row, 'amount', 'Subscription Amount'), 'Subscription Amount'),
          firstInstallmentDueDate: excelDate(need(row, 'date', 'Enrolment Date')),
          mobileNumber: member.mobileNumber,
        })
      );
    },
  },
  {
    path: '/chit-group/group-subscribers/add',
    title: 'Group Subscriber Entry',
    fileName: 'group-subscriber-sample',
    columns: [
      col('group', 'Group Code', 'GRP001', true),
      col('member', 'Member Code', 'MEM001', true),
      col('ticket', 'Ticket No', '2', true),
      col('date', 'Enrolment Date', today(), true),
      col('amount', 'Subscription Amount', '5000', true),
    ],
    importRow: async (row, lookups) => {
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      const member = await lookups.member(need(row, 'member', 'Member Code'));
      await groupSubscriberApi.create(
        toFormData({
          groupId: group.groupId,
          memberId: member.memberId,
          ticketNumber: need(row, 'ticket', 'Ticket No'),
          enrollmentDate: excelDate(need(row, 'date', 'Enrolment Date')),
          subscriptionAmount: amount(need(row, 'amount', 'Subscription Amount'), 'Subscription Amount'),
          firstInstallmentDueDate: excelDate(need(row, 'date', 'Enrolment Date')),
          mobileNumber: member.mobileNumber,
        })
      );
    },
  },
  {
    path: '/masters/members/self-chit-entry',
    title: 'Self Chit Entry',
    fileName: 'self-chit-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('member', 'Primary Member', 'MEM001', true),
      col('members', 'Member Codes', 'MEM001,MEM002', true),
      col('remarks', 'Remarks', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const primary = await lookups.member(need(row, 'member', 'Primary Member'));
      const memberIds = [];
      for (const code of need(row, 'members', 'Member Codes').split(',')) {
        memberIds.push((await lookups.member(code)).memberId);
      }
      await selfChitApi.create({
        branchId: branch.branchID,
        primaryMemberId: primary.memberId,
        memberIds,
        remarks: row.remarks || null,
      });
    },
  },
  {
    path: '/chit-group/pso-information/add',
    title: 'PSO Entry',
    fileName: 'pso-sample',
    columns: [
      col('psoNumber', 'PSO Number', 'PSO-SAMPLE-1', true),
      col('psoDate', 'PSO Date', today(), true),
      col('psoValidityDate', 'Validity Date', today(), true),
      col('registrarOffice', 'Registrar Office', 'Registrar of Chits - Chennai', true),
      col('group', 'Group Code', 'GRP001', true),
      col('branch', 'Branch', 'Head Office', true),
      col('chitValue', 'Chit Value', '100000', true),
      col('tickets', 'Tickets', '20', true),
      col('duration', 'Duration', '20', true),
      col('installments', 'Installments', '20', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await psoApi.create(
        toFormData({
          psoNumber: need(row, 'psoNumber', 'PSO Number'),
          psoDate: excelDate(need(row, 'psoDate', 'PSO Date')),
          psoValidityDate: excelDate(need(row, 'psoValidityDate', 'Validity Date')),
          registrarOffice: need(row, 'registrarOffice', 'Registrar Office'),
          groupId: group.groupId,
          branchId: branch.branchID,
          chitValue: need(row, 'chitValue', 'Chit Value'),
          numberOfTickets: need(row, 'tickets', 'Tickets'),
          chitDuration: need(row, 'duration', 'Duration'),
          numberOfInstallments: need(row, 'installments', 'Installments'),
          psoStatus: 'Pending',
        })
      );
    },
  },
  {
    path: '/chit-group/fdr-information/add',
    title: 'FDR Entry',
    fileName: 'fdr-sample',
    columns: [
      col('fdrNumber', 'FDR Number', 'FDR-SAMPLE-1', true),
      col('fdrDate', 'FDR Date', today(), true),
      col('group', 'Group Code', 'GRP001', true),
      col('branch', 'Branch', 'Head Office', true),
      col('depositorName', 'Depositor', 'Chit Company', true),
      col('depositAmount', 'Deposit Amount', '100000', true),
      col('interestRate', 'Interest Rate', '7', true),
      col('depositPeriod', 'Period Months', '12', true),
      col('depositStartDate', 'Start Date', today(), true),
      col('maturityDate', 'Maturity Date', today(), true),
      col('maturityAmount', 'Maturity Amount', '107000', true),
      col('psoNumber', 'PSO Number', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      let psoId: number | null = null;
      if (row.psoNumber) {
        const psos = (await psoApi.list(PAGE)).data ?? [];
        psoId = findNamed(psos, row.psoNumber, 'PSO', [(item) => item.psoNumber]).psoId;
      }
      await fdrApi.create(
        toFormData({
          fdrNumber: need(row, 'fdrNumber', 'FDR Number'),
          fdrDate: excelDate(need(row, 'fdrDate', 'FDR Date')),
          groupId: group.groupId,
          branchId: branch.branchID,
          psoId,
          depositorName: need(row, 'depositorName', 'Depositor'),
          depositAmount: need(row, 'depositAmount', 'Deposit Amount'),
          interestRate: need(row, 'interestRate', 'Interest Rate'),
          depositPeriod: need(row, 'depositPeriod', 'Period Months'),
          depositStartDate: excelDate(need(row, 'depositStartDate', 'Start Date')),
          maturityDate: excelDate(need(row, 'maturityDate', 'Maturity Date')),
          maturityAmount: need(row, 'maturityAmount', 'Maturity Amount'),
          depositType: 'Cumulative',
          fdrStatus: 'Active',
        })
      );
    },
  },
  {
    path: '/chit-group/group-commencement/add',
    title: 'Group Commencement Entry',
    fileName: 'group-commencement-sample',
    columns: [
      col('group', 'Group Code', 'GRP001', true),
      col('branch', 'Branch', 'Head Office', true),
      col('psoNumber', 'PSO Number', 'PSO-SAMPLE-1', true),
      col('fdrNumber', 'FDR Number', 'FDR-SAMPLE-1', true),
      col('date', 'Commencement Date', today(), true),
      col('firstAuctionDate', 'First Auction Date', today()),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      const psos = (await psoApi.list(PAGE)).data ?? [];
      const fdrs = (await fdrApi.list(PAGE)).data ?? [];
      const pso = findNamed(psos, need(row, 'psoNumber', 'PSO Number'), 'PSO', [(item) => item.psoNumber]);
      const fdr = findNamed(fdrs, need(row, 'fdrNumber', 'FDR Number'), 'FDR', [(item) => item.fdrNumber]);
      await groupCommencementApi.create(
        toFormData({
          groupId: group.groupId,
          branchId: branch.branchID,
          psoId: pso.psoId,
          fdrId: fdr.fdrId,
          commencementDate: excelDate(need(row, 'date', 'Commencement Date')),
          firstAuctionDate: excelDate(row.firstAuctionDate || row.date),
        })
      );
    },
  },
  {
    path: '/masters/tr-book-entries/new',
    title: 'TR Book Series Entry',
    fileName: 'tr-book-series-sample',
    columns: [
      col('bookSeries', 'Book Series', 'TR', true),
      col('bookNo', 'Book No', '1', true),
      col('fromNo', 'From', '1', true),
      col('toNo', 'To', '50', true),
    ],
    importRow: async (row) => {
      await staffTrBookEntryApi.create({
        bookSeries: need(row, 'bookSeries', 'Book Series'),
        bookNo: Number(need(row, 'bookNo', 'Book No')),
        fromNo: Number(need(row, 'fromNo', 'From')),
        toNo: Number(need(row, 'toNo', 'To')),
      });
    },
  },
  {
    path: '/masters/tr-book-issues/new',
    title: 'TR Book Issue',
    fileName: 'tr-book-issue-sample',
    columns: [
      col('bookSeries', 'Book Series', 'TR', true),
      col('bookNo', 'Book No', '1', true),
      col('allottedDate', 'Allotted Date', today(), true),
      col('staff', 'Allotted To', 'Sample Staff', true),
    ],
    importRow: async (row) => {
      const staff = (await staffApi.list({ page: 1, pageSize: 200 })).data ?? [];
      const person = findNamed(staff, need(row, 'staff', 'Allotted To'), 'Allotted To', [
        (item) => item.staffName,
        (item) => item.staffCode,
      ]);
      await staffTrBookIssueApi.create({
        bookSeries: need(row, 'bookSeries', 'Book Series'),
        bookNo: Number(need(row, 'bookNo', 'Book No')),
        allottedDate: excelDate(need(row, 'allottedDate', 'Allotted Date')),
        allottedToStaffId: person.staffId,
      });
    },
  },
  {
    path: '/suite-file-masters/legal-handovers/add',
    title: 'Legal Handover Entry',
    fileName: 'legal-handover-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('group', 'Group Code', 'GRP001', true),
      col('ticket', 'Ticket No', '1', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const { group, member } = await lookups.groupMember(need(row, 'group', 'Group Code'), need(row, 'ticket', 'Ticket No'));
      await legalHandoverApi.create({
        branchId: branch.branchID,
        chitGroupId: group.groupId,
        groupMemberId: member.groupMemberId,
      });
    },
  },
  {
    path: '/suite-file-masters/suit-files/add',
    title: 'Suit File Entry',
    fileName: 'suit-file-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('group', 'Group Code', 'GRP001', true),
      col('ticket', 'Ticket No', '1', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const { group, member } = await lookups.groupMember(need(row, 'group', 'Group Code'), need(row, 'ticket', 'Ticket No'));
      await suitFileApi.create({
        branchId: branch.branchID,
        chitGroupId: group.groupId,
        groupMemberId: member.groupMemberId,
      });
    },
  },
  receiptDef('/transactions/members/member-receipt-entry', 'Member Receipt Entry', 'member-receipt-sample', 'Member', 'Cash'),
  receiptDef('/transactions/members/daily-receipt-entry', 'Daily Receipt Entry', 'daily-receipt-sample', 'Daily', 'Cash'),
  receiptDef('/transactions/members/daily-adj-receipt-entry', 'Daily Adjustment Receipt', 'daily-adj-receipt-sample', 'DailyAdj', 'Cash'),
  receiptDef('/transactions/members/self-chit-receipt-entry', 'Self Chit Receipt', 'self-chit-receipt-sample', 'SelfChit', 'Cash'),
  receiptDef('/transactions/members/weekly-receipt-entry', 'Weekly Receipt Entry', 'weekly-receipt-sample', 'Weekly', 'Cash'),
  receiptDef('/transactions/members/advance-receipt-entry', 'Advance Receipt Entry', 'advance-receipt-sample', 'Advance', 'Cash'),
  moneyDef('/transactions/members/bid-payment-entry', 'Bid Payment Entry', 'bid-payment-sample', bidPaymentApi.create, 'paymentDate', 'Payment Date'),
  moneyDef('/transactions/members/bid-advance-entry', 'Bid Advance Entry', 'bid-advance-sample', bidAdvanceApi.create, 'paymentDate', 'Payment Date'),
  moneyDef('/transactions/members/payments-to-member-removal-entry', 'Removal Payment Entry', 'removal-payment-sample', removalPaymentApi.create, 'paymentDate', 'Payment Date'),
  moneyDef('/transactions/members/payments-to-sub-ref-entry', 'Subscription Refund Payment', 'sub-ref-payment-sample', subRefPaymentApi.create, 'paymentDate', 'Payment Date'),
  moneyDef('/transactions/members/credit-balance-return-entry', 'Credit Balance Return', 'credit-balance-sample', creditBalanceReturnApi.create, 'paymentDate', 'Payment Date'),
  {
    path: '/transactions/members/subscription-refund-entry',
    title: 'Subscription Refund Entry',
    fileName: 'subscription-refund-sample',
    columns: ticketCols('Refund Date', 'Refund Amount'),
    importRow: (row, lookups) => importTicketMoney(row, lookups, subscriptionRefundApi.create, 'refundDate'),
  },
  {
    path: '/transactions/members/auction-entry',
    title: 'Auction Entry',
    fileName: 'auction-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('group', 'Group Code', 'GRP001', true),
      col('ticket', 'Ticket No', '1', true),
      col('auctionDate', 'Auction Date', today(), true),
      col('dueDate', 'Due Date', today(), true),
      col('auctionNo', 'Auction No', '1', true),
      col('bidAmount', 'Bid Amount', '1000', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await auctionEntryApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        auctionDate: excelDate(need(row, 'auctionDate', 'Auction Date')),
        dueDate: excelDate(need(row, 'dueDate', 'Due Date')),
        auctionNo: Number(need(row, 'auctionNo', 'Auction No')),
        bidAmount: Number(need(row, 'bidAmount', 'Bid Amount')),
      });
    },
  },
  {
    path: '/transactions/members/bid-offer-letter-entry',
    title: 'Bid Offer Letter Entry',
    fileName: 'bid-offer-sample',
    columns: ticketCols('Received Date', 'Bid Offer Amount'),
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await bidOfferLetterApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        receivedDate: excelDate(need(row, 'date', 'Received Date')),
        bidOfferAmount: amount(need(row, 'amount', 'Bid Offer Amount'), 'Bid Offer Amount'),
      });
    },
  },
  {
    path: '/transactions/members/member-removal-entry',
    title: 'Member Removal Entry',
    fileName: 'member-removal-sample',
    columns: ticketCols('Removal Date'),
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await memberRemovalApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        removalDate: excelDate(need(row, 'date', 'Removal Date')),
      });
    },
  },
  {
    path: '/transactions/members/member-transfer-entry',
    title: 'Member Transfer Entry',
    fileName: 'member-transfer-sample',
    columns: [...ticketCols('Transfer Date'), col('transfereeName', 'Transfer To', 'Sample Member', true)],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await memberTransferApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        transferDate: excelDate(need(row, 'date', 'Transfer Date')),
        transfereeName: need(row, 'transfereeName', 'Transfer To'),
      });
    },
  },
  {
    path: '/transactions/members/bad-debit-declaration-entry',
    title: 'Bad Debit Declaration',
    fileName: 'bad-debit-sample',
    columns: ticketCols('Declare Date'),
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await badDebitDeclarationApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        declareDate: excelDate(need(row, 'date', 'Declare Date')),
      });
    },
  },
  {
    path: '/transactions/members/re-allotment-entry',
    title: 'Re-allotment Entry',
    fileName: 'reallotment-sample',
    columns: ticketCols('Reallotment Date'),
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await reallotmentApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        reallotmentDate: excelDate(need(row, 'date', 'Reallotment Date')),
      });
    },
  },
  {
    path: '/transactions/members/penalties-entry',
    title: 'Penalty Entry',
    fileName: 'penalty-sample',
    columns: ticketCols('Transaction Date'),
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const group = await lookups.group(need(row, 'group', 'Group Code'));
      await penaltyApi.create({
        branchId: branch.branchID,
        groupId: group.groupId,
        ticketNumber: need(row, 'ticket', 'Ticket No'),
        transactionDate: excelDate(need(row, 'date', 'Transaction Date')),
        othersAmount: amount(need(row, 'amount', 'Amount'), 'Amount'),
        totalAmount: amount(need(row, 'amount', 'Amount'), 'Amount'),
      });
    },
  },
  {
    path: '/transactions/members/received-cheques',
    title: 'Received Cheque Entry',
    fileName: 'received-cheque-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('chequeNumber', 'Cheque Number', '100001', true),
      col('status', 'Status', 'Received', true),
      col('amount', 'Amount', '1000'),
      col('chequeDate', 'Cheque Date', today()),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await receivedChequeApi.create({
        branchId: branch.branchID,
        chequeNumber: need(row, 'chequeNumber', 'Cheque Number'),
        status: row.status || 'Received',
        amount: row.amount ? Number(row.amount) : null,
        chequeDate: excelDate(row.chequeDate) || null,
      });
    },
  },
  {
    path: '/transactions/members/issued-cheques',
    title: 'Issued Cheque Entry',
    fileName: 'issued-cheque-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('chequeNumber', 'Cheque Number', '200001', true),
      col('status', 'Status', 'Issued', true),
      col('amount', 'Amount', '1000'),
      col('chequeDate', 'Cheque Date', today()),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await issuedChequeApi.create({
        branchId: branch.branchID,
        chequeNumber: need(row, 'chequeNumber', 'Cheque Number'),
        chequeStatus: row.status || 'Issued',
        amount: row.amount ? Number(row.amount) : null,
        chequeDate: excelDate(row.chequeDate) || null,
      });
    },
  },
  voucherDef('/transactions/accounts/cash-receipts', 'Cash Receipt', 'cash-receipt-sample', 'CashReceipt'),
  voucherDef('/transactions/accounts/cash-payments', 'Cash Payment', 'cash-payment-sample', 'CashPayment'),
  voucherDef('/transactions/accounts/petty-cash-receipts', 'Petty Cash Receipt', 'petty-cash-receipt-sample', 'PettyCashReceipt'),
  voucherDef('/transactions/accounts/petty-cash-payments', 'Petty Cash Payment', 'petty-cash-payment-sample', 'PettyCashPayment'),
  voucherDef('/transactions/accounts/bank-deposit-entry', 'Bank Deposit', 'bank-deposit-sample', 'BankDeposit'),
  voucherDef('/transactions/accounts/bank-payments', 'Bank Payment', 'bank-payment-sample', 'BankPayment'),
  voucherDef('/transactions/accounts/journal-voucher', 'Journal Voucher', 'journal-voucher-sample', 'Journal'),
  {
    path: '/hr/attendance/attendance-entry',
    title: 'Attendance Entry',
    fileName: 'attendance-sample',
    columns: [
      col('date', 'Date', today(), true),
      col('employee', 'Employee Code', 'EMP001', true),
      col('status', 'Status', 'Present', true),
      col('inTime', 'In Time', '09:30'),
      col('outTime', 'Out Time', '18:00'),
      col('remarks', 'Remarks', ''),
    ],
    importRow: async (row) => {
      const date = excelDate(need(row, 'date', 'Date'));
      const sheet = await attendanceApi.daily(date);
      const employee = findNamed(sheet.data, need(row, 'employee', 'Employee Code'), 'Employee', [
        (item) => item.employeeCode,
        (item) => item.fullName,
        (item) => String(item.userID),
      ]);
      const status = need(row, 'status', 'Status') as AttendanceStatus;
      if (!ATTENDANCE_STATUSES.includes(status)) throw new Error(`Status "${status}" is not valid.`);
      await attendanceApi.saveDaily(date, [
        {
          userID: employee.userID,
          status,
          inTime: row.inTime || '',
          outTime: row.outTime || '',
          remarks: row.remarks || '',
        },
      ]);
    },
  },
  {
    path: '/hr/leave-management/leave-type-entry',
    title: 'Leave Type Entry',
    fileName: 'leave-type-sample',
    columns: [
      col('leaveCode', 'Leave Code', 'CL', true),
      col('leaveName', 'Leave Name', 'Casual Leave', true),
      col('annualQuota', 'Annual Quota', '12', true),
      col('isPaid', 'Paid', 'Yes'),
    ],
    importRow: async (row) => {
      await leaveApi.createType({
        leaveCode: need(row, 'leaveCode', 'Leave Code'),
        leaveName: need(row, 'leaveName', 'Leave Name'),
        annualQuota: need(row, 'annualQuota', 'Annual Quota'),
        isPaid: !['no', '0', 'false'].includes(row.isPaid.toLowerCase()),
        carryForward: false,
        description: '',
      });
    },
  },
  {
    path: '/hr/leave-management/leave-application',
    title: 'Leave Application',
    fileName: 'leave-application-sample',
    columns: [
      col('employee', 'Employee Code', 'EMP001', true),
      col('leaveType', 'Leave Type', 'Casual Leave', true),
      col('fromDate', 'From Date', today(), true),
      col('toDate', 'To Date', today(), true),
      col('reason', 'Reason', 'Personal'),
    ],
    importRow: async (row) => {
      const lookups = await leaveApi.lookups();
      const employee = findNamed(lookups.employees, need(row, 'employee', 'Employee Code'), 'Employee', [
        (item) => item.employeeCode,
        (item) => item.fullName,
      ]);
      const leaveType = findNamed(lookups.leaveTypes, need(row, 'leaveType', 'Leave Type'), 'Leave Type', [
        (item) => item.leaveName,
        (item) => item.leaveCode,
      ]);
      await leaveApi.createApplication({
        userID: employee.userID,
        leaveTypeID: leaveType.leaveTypeID,
        fromDate: excelDate(need(row, 'fromDate', 'From Date')),
        toDate: excelDate(need(row, 'toDate', 'To Date')),
        halfDay: false,
        reason: row.reason || '',
      });
    },
  },
  {
    path: '/hr/payroll/salary-structure',
    title: 'Salary Structure',
    fileName: 'salary-structure-sample',
    columns: [
      col('employee', 'Employee Code', 'EMP001', true),
      col('basicSalary', 'Basic Salary', '15000', true),
      col('hra', 'HRA', '3000'),
      col('allowances', 'Allowances', '2000'),
      col('paymentMode', 'Payment Mode', 'Bank Transfer'),
      col('effectiveDate', 'Effective Date', today()),
    ],
    importRow: async (row) => {
      const lookups = await leaveApi.lookups();
      const employee = findNamed(lookups.employees, need(row, 'employee', 'Employee Code'), 'Employee', [
        (item) => item.employeeCode,
        (item) => item.fullName,
      ]);
      await payrollApi.saveStructure(employee.userID, {
        basicSalary: need(row, 'basicSalary', 'Basic Salary'),
        hra: row.hra || 0,
        allowances: row.allowances || 0,
        pfDeduction: 0,
        esiDeduction: 0,
        otherDeductions: 0,
        salaryPaymentMode: row.paymentMode || 'Bank Transfer',
        salaryEffectiveDate: excelDate(row.effectiveDate) || today(),
      });
    },
  },
  {
    path: '/hr/payroll/salary-processing',
    title: 'Salary Processing',
    fileName: 'salary-processing-sample',
    columns: [
      col('month', 'Month', today().slice(0, 7), true),
      col('branch', 'Branch', ''),
      col('remarks', 'Remarks', ''),
    ],
    importRow: async (row, lookups) => {
      const branch = row.branch ? await lookups.branch(row.branch) : null;
      await payrollApi.process({
        month: need(row, 'month', 'Month').slice(0, 7),
        branchId: branch ? String(branch.branchID) : undefined,
        remarks: row.remarks || undefined,
      });
    },
  },
  {
    path: '/hr/payroll/salary-payment',
    title: 'Salary Payment',
    fileName: 'salary-payment-sample',
    columns: [
      col('employee', 'Employee Code', 'EMP001', true),
      col('month', 'Month', today().slice(0, 7), true),
      col('paidOn', 'Paid On', today(), true),
      col('paymentMode', 'Payment Mode', 'Bank Transfer', true),
      col('reference', 'Reference', ''),
    ],
    importRow: async (row) => {
      const payments = await payrollApi.payments({
        month: need(row, 'month', 'Month').slice(0, 7),
        search: need(row, 'employee', 'Employee Code'),
        page: 1,
        pageSize: 50,
      });
      const line = payments.data.find(
        (item) =>
          item.paymentStatus === 'Unpaid' &&
          (norm(String(item.employeeCode ?? '')) === norm(row.employee) ||
            norm(String(item.fullName ?? '')) === norm(row.employee))
      );
      if (!line) throw new Error(`Unpaid salary was not found for ${row.employee}.`);
      await payrollApi.pay({
        lineIDs: [line.lineID],
        paidOn: excelDate(need(row, 'paidOn', 'Paid On')),
        paymentMode: need(row, 'paymentMode', 'Payment Mode'),
        paymentReference: row.reference || '',
      });
    },
  },
  {
    path: '/support/tickets/new',
    title: 'New Support Ticket',
    fileName: 'support-ticket-sample',
    columns: [
      col('subject', 'Subject', 'Sample ticket', true),
      col('category', 'Category', 'General', true),
      col('priority', 'Priority', 'Normal', true),
      col('description', 'Description', 'Sample description', true),
    ],
    importRow: async (row) => {
      await supportApi.create({
        subject: need(row, 'subject', 'Subject'),
        category: need(row, 'category', 'Category'),
        priority: need(row, 'priority', 'Priority'),
        description: need(row, 'description', 'Description'),
      });
    },
  },
];

const guarantorTicket = (
  path: string,
  title: string,
  fileName: string,
  create: (payload: Record<string, unknown>) => Promise<unknown>
): ExcelImportDefinition => ({
  path,
  title,
  fileName,
  columns: [
    col('branch', 'Branch', 'Head Office', true),
    col('group', 'Group Code', 'GRP001', true),
    col('ticket', 'Ticket No', '1', true),
    col('guarantor', 'Guarantor', 'Sample Guarantor', true),
  ],
  importRow: async (row, lookups) => {
    const branch = await lookups.branch(need(row, 'branch', 'Branch'));
    const group = await lookups.group(need(row, 'group', 'Group Code'));
    const guarantors = (await guarantorApi.list(PAGE)).data ?? [];
    const guarantor = findNamed(guarantors, need(row, 'guarantor', 'Guarantor'), 'Guarantor', [
      (item) => item.guarantorName,
      (item) => item.guarantorCode,
      (item) => item.mobileNumber,
    ]);
    await create({
      branchId: branch.branchID,
      groupId: group.groupId,
      ticketNumber: need(row, 'ticket', 'Ticket No'),
      guarantors: [{ guarantorId: guarantor.guarantorId }],
      guarantorId: guarantor.guarantorId,
    });
  },
});

const suitFileTicket = (
  path: string,
  title: string,
  fileName: string,
  create: (payload: Record<string, unknown>) => Promise<unknown>,
  extra: (row: Record<string, string>) => Record<string, unknown>,
  columns: ExcelColumn[]
): ExcelImportDefinition => ({
  path,
  title,
  fileName,
  columns,
  importRow: async (row, lookups) => {
    const branch = await lookups.branch(need(row, 'branch', 'Branch'));
    await create({
      branchId: branch.branchID,
      suitFileNo: row.suitFileNo || undefined,
      epNo: row.epNo || undefined,
      ...extra(row),
    });
  },
});

const remaining: ExcelImportDefinition[] = [
  guarantorTicket('/transactions/guarantors/surety-forms-issue-entry', 'Surety Form Issue', 'surety-issue-sample', suretyFormIssueApi.create),
  guarantorTicket('/transactions/guarantors/surety-forms-submission-entry', 'Surety Form Submission', 'surety-submission-sample', suretyFormSubmissionApi.create),
  guarantorTicket('/transactions/guarantors/surety-forms-approval-entry', 'Surety Form Approval', 'surety-approval-sample', suretyFormApprovalApi.create),
  guarantorTicket('/transactions/guarantors/chit-pledge-information-entry', 'Chit Pledge Entry', 'chit-pledge-sample', chitPledgeApi.create),
  {
    path: '/transactions/agents/agent-commission-bill-entry',
    title: 'Agent Commission Bill',
    fileName: 'agent-commission-bill-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('agent', 'Agent', 'Sample Agent', true),
      col('date', 'Billing Date', today(), true),
      col('from', 'From Date', today()),
      col('to', 'To Date', today()),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const agents = (await agentApi.list(PAGE)).data ?? [];
      const agent = findNamed(agents, need(row, 'agent', 'Agent'), 'Agent', [
        (item) => item.agentName,
        (item) => item.agentCode,
      ]);
      await agentCommissionBillApi.create({
        branchId: branch.branchID,
        agentId: agent.agentId,
        billingDate: excelDate(need(row, 'date', 'Billing Date')),
        fromDate: excelDate(row.from || row.date),
        toDate: excelDate(row.to || row.date),
      });
    },
  },
  {
    path: '/transactions/agents/agent-commission-payment-entry',
    title: 'Agent Commission Payment',
    fileName: 'agent-commission-payment-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('billNo', 'Bill No', '1', true),
      col('date', 'Payment Date', today(), true),
      col('amount', 'Amount', '1000', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      await agentCommissionPaymentApi.create({
        branchId: branch.branchID,
        billNo: need(row, 'billNo', 'Bill No'),
        paymentDate: excelDate(need(row, 'date', 'Payment Date')),
        amount: amount(need(row, 'amount', 'Amount'), 'Amount'),
      });
    },
  },
  {
    path: '/transactions/agents/agent-advance-payment-entry',
    title: 'Agent Advance Payment',
    fileName: 'agent-advance-sample',
    columns: [
      col('branch', 'Branch', 'Head Office', true),
      col('agent', 'Agent', 'Sample Agent', true),
      col('date', 'Payment Date', today(), true),
      col('amount', 'Amount', '1000', true),
    ],
    importRow: async (row, lookups) => {
      const branch = await lookups.branch(need(row, 'branch', 'Branch'));
      const agents = (await agentApi.list(PAGE)).data ?? [];
      const agent = findNamed(agents, need(row, 'agent', 'Agent'), 'Agent', [
        (item) => item.agentName,
        (item) => item.agentCode,
      ]);
      await agentAdvancePaymentApi.create({
        branchId: branch.branchID,
        agentId: agent.agentId,
        paymentDate: excelDate(need(row, 'date', 'Payment Date')),
        amount: amount(need(row, 'amount', 'Amount'), 'Amount'),
      });
    },
  },
  suitFileTicket(
    '/transactions/suite-file/suite-file-expenses-entry',
    'Suite File Expense',
    'suite-expense-sample',
    suitFileExpenseApi.create,
    (row) => ({
      expenseDate: excelDate(need(row, 'date', 'Expense Date')),
      amount: row.amount ? Number(row.amount) : undefined,
    }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('suitFileNo', 'Suit File No', 'SF001', true),
      col('date', 'Expense Date', today(), true),
      col('amount', 'Amount', '500'),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/court-dairy-entry',
    'Court Diary Entry',
    'court-diary-sample',
    courtDairyApi.create,
    (row) => ({ entryDate: excelDate(need(row, 'date', 'Entry Date')) }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('suitFileNo', 'Suit File No', 'SF001', true),
      col('date', 'Entry Date', today(), true),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/decree-details-entry',
    'Decree Details Entry',
    'decree-sample',
    suitFileDecreeApi.create,
    (row) => ({
      principalAmount: amount(need(row, 'principal', 'Principal Amount'), 'Principal Amount'),
      decreeAmount: amount(need(row, 'amount', 'Decree Amount'), 'Decree Amount'),
    }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('suitFileNo', 'Suit File No', 'SF001', true),
      col('principal', 'Principal Amount', '10000', true),
      col('amount', 'Decree Amount', '10000', true),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/ep-declaration-entry',
    'EP Declaration Entry',
    'ep-declaration-sample',
    suitFileEpDeclarationApi.create,
    (row) => ({ epDate: excelDate(need(row, 'date', 'EP Date')) }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('suitFileNo', 'Suit File No', 'SF001', true),
      col('date', 'EP Date', today(), true),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/ep-attachments-entry',
    'EP Attachment Entry',
    'ep-attachment-sample',
    suitFileEpAttachmentApi.create,
    (row) => ({
      epAttachDate: excelDate(need(row, 'date', 'Attach Date')),
      attachType: need(row, 'attachType', 'Attach Type'),
    }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('epNo', 'EP Number', 'EP001', true),
      col('date', 'Attach Date', today(), true),
      col('attachType', 'Attach Type', 'Salary', true),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/suite-file-settlement-entry',
    'Suite File Settlement',
    'suite-settlement-sample',
    suitFileSettlementApi.create,
    (row) => ({ settleDate: excelDate(need(row, 'date', 'Settlement Date')) }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('suitFileNo', 'Suit File No', 'SF001', true),
      col('date', 'Settlement Date', today(), true),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/ep-closing-entry',
    'EP Closing Entry',
    'ep-closing-sample',
    suitFileEpClosingApi.create,
    (row) => ({ closingDate: excelDate(need(row, 'date', 'Closing Date')) }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('epNo', 'EP Number', 'EP001', true),
      col('date', 'Closing Date', today(), true),
    ]
  ),
  suitFileTicket(
    '/transactions/suite-file/suite-filed-receipt-entry',
    'Suite File Receipt',
    'suite-receipt-sample',
    suitFileReceiptApi.create,
    (row) => ({
      receiptDate: excelDate(need(row, 'date', 'Receipt Date')),
      groupId: undefined,
      ticketNumber: row.ticket || undefined,
      amount: row.amount ? Number(row.amount) : undefined,
    }),
    [
      col('branch', 'Branch', 'Head Office', true),
      col('date', 'Receipt Date', today(), true),
      col('group', 'Group Code', 'GRP001'),
      col('ticket', 'Ticket No', '1'),
      col('amount', 'Amount', '1000'),
    ]
  ),
];

const registry = new Map<string, ExcelImportDefinition>();
[...definitions, ...more, ...extraPages, ...remaining].forEach((item) => registry.set(item.path, item));

export const excelImportForPath = (pathname: string) => registry.get(pathname.split('?')[0]) ?? null;

export const prepareSampleColumns = async (definition: ExcelImportDefinition) => {
  const lookups = new ExcelLookups();
  const branchName = await lookups.firstBranchName().catch(() => 'Head Office');
  let roleName = '';
  if (definition.columns.some((column) => column.key === 'role')) {
    const access = await accessUserApi.lookups().catch(() => null);
    roleName = access?.roles?.[0]?.roleName ?? '';
  }
  return definition.columns.map((column) => {
    if (column.key === 'branch' || column.header === 'Branch') {
      return { ...column, sample: column.sample === 'Head Office' || !column.sample ? branchName : column.sample };
    }
    if (column.key === 'role' && roleName) return { ...column, sample: roleName };
    return column;
  });
};
