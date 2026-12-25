import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'modules');

const catalog = new Set([
  'transactionType', 'suitFile', 'suitCause', 'legalHandover', 'court', 'advocate',
  'narration', 'memberReceipt', 'state', 'placeRoute', 'district', 'country', 'city',
  'placeBank', 'placeArea', 'branch', 'costCenter', 'costCategory', 'bank', 'account',
  'accountGroup', 'trBook',
]);

const entities = {
  'court-dairy/CourtDairyFormPage.tsx': ['', 'Diary Code'],
  'utilities/footers/FooterEntryFormPage.tsx': ['', 'Footer Code'],
  'transaction-types/TransactionTypeFormPage.tsx': ['transactionType', 'Transaction Code'],
  'surety-form-submissions/SuretyFormSubmissionFormPage.tsx': ['', 'Surety Code'],
  'surety-form-issues/SuretyFormIssueFormPage.tsx': ['', 'Surety Code'],
  'surety-form-approvals/SuretyFormApprovalFormPage.tsx': ['', 'Surety Code'],
  'suiteFileMasters/suitFiles/SuitFileFormPage.tsx': ['suitFile', 'Suit File Code'],
  'suiteFileMasters/suitCauses/SuitCauseFormPage.tsx': ['suitCause', 'Suit Cause Code'],
  'suiteFileMasters/legalHandovers/LegalHandoverFormPage.tsx': ['legalHandover', 'Handover Code'],
  'suiteFileMasters/courts/CourtFormPage.tsx': ['court', 'Court Code'],
  'suiteFileMasters/advocates/AdvocateFormPage.tsx': ['advocate', 'Advocate Code'],
  'suit-file-settlements/SuitFileSettlementFormPage.tsx': ['', 'Settlement Code'],
  'suit-file-receipts/SuitFileReceiptFormPage.tsx': ['', 'Receipt Code'],
  'suit-file-expenses/SuitFileExpenseFormPage.tsx': ['', 'Expense Code'],
  'suit-file-ep-declarations/SuitFileEpDeclarationFormPage.tsx': ['', 'EP Code'],
  'suit-file-ep-closings/SuitFileEpClosingFormPage.tsx': ['', 'EP Code'],
  'suit-file-ep-attachments/SuitFileEpAttachmentFormPage.tsx': ['', 'EP Code'],
  'suit-file-decrees/SuitFileDecreeFormPage.tsx': ['', 'Decree Code'],
  'subscription-refunds/SubscriptionRefundFormPage.tsx': ['', 'Refund Code'],
  'sub-ref-payments/SubRefPaymentFormPage.tsx': ['', 'Payment Code'],
  'standard-narrations/StandardNarrationFormPage.tsx': ['narration', 'Narration Code'],
  'staff-tr-books/TRBookIssueFormPage.tsx': ['', 'Issue Code'],
  'staff-tr-books/TRBookEntryFormPage.tsx': ['trBook', 'TR Book Code'],
  'settings/receiptCancellation/CancelMemberReceiptFormPage.tsx': ['', 'Receipt Code'],
  'removal-payments/RemovalPaymentFormPage.tsx': ['', 'Payment Code'],
  'received-cheques/ReceivedChequeFormPage.tsx': ['', 'Cheque Code'],
  'reallotments/ReallotmentFormPage.tsx': ['', 'Reallotment Code'],
  'places/states/StateFormPage.tsx': ['state', 'State Code'],
  'places/routes/PlaceRouteFormPage.tsx': ['placeRoute', 'Route Code'],
  'places/districts/DistrictFormPage.tsx': ['district', 'District Code'],
  'places/countries/CountryFormPage.tsx': ['country', 'Country Code'],
  'places/cities/CityFormPage.tsx': ['city', 'City Code'],
  'places/banks/PlaceBankFormPage.tsx': ['placeBank', 'Place Bank Code'],
  'places/areas/PlaceAreaFormPage.tsx': ['placeArea', 'Area Code'],
  'penalties/PenaltyFormPage.tsx': ['', 'Penalty Code'],
  'organization/branch/BranchFormPage.tsx': ['branch', 'Branch Code'],
  'member-transfers/MemberTransferFormPage.tsx': ['', 'Transfer Code'],
  'member-removals/MemberRemovalFormPage.tsx': ['', 'Removal Code'],
  'member-receipts/SelfChitReceiptFormPage.tsx': ['', 'Receipt Code'],
  'member-receipts/MemberReceiptFormPage.tsx': ['', 'Receipt Code'],
  'member-receipts/AdvanceReceiptFormPage.tsx': ['', 'Receipt Code'],
  'member-receipts/WeeklyReceiptFormPage.tsx': ['', 'Receipt Code'],
  'member-receipts/DailyReceiptFormPage.tsx': ['', 'Receipt Code'],
  'member-receipts/DailyAdjReceiptFormPage.tsx': ['', 'Receipt Code'],
  'issued-cheques/IssuedChequeFormPage.tsx': ['', 'Cheque Code'],
  'credit-balance-returns/CreditBalanceReturnFormPage.tsx': ['', 'Return Code'],
  'costCenters/CostCenterFormPage.tsx': ['costCenter', 'Cost Center Code'],
  'cost-categories/CostCategoryFormPage.tsx': ['costCategory', 'Category Code'],
  'chit-pledges/ChitPledgeFormPage.tsx': ['', 'Pledge Code'],
  'bid-payments/BidPaymentFormPage.tsx': ['', 'Payment Code'],
  'bid-offer-letters/BidOfferLetterFormPage.tsx': ['', 'Offer Code'],
  'bid-advances/BidAdvanceFormPage.tsx': ['', 'Advance Code'],
  'banks/BankFormPage.tsx': ['bank', 'Bank Code'],
  'bad-debit-declarations/BadDebitDeclarationFormPage.tsx': ['', 'Declaration Code'],
  'auction-entries/AuctionEntryFormPage.tsx': ['', 'Auction Code'],
  'agent-commission-payments/AgentCommissionPaymentFormPage.tsx': ['', 'Payment Code'],
  'agent-commission-bills/AgentCommissionBillFormPage.tsx': ['', 'Bill Code'],
  'agent-advance-payments/AgentAdvancePaymentFormPage.tsx': ['', 'Advance Code'],
  'accounts/AccountFormPage.tsx': ['account', 'Account Code'],
  'account-vouchers/AccountVoucherFormPage.tsx': ['', 'Voucher Code'],
  'account-groups/AccountGroupFormPage.tsx': ['accountGroup', 'Account Group Code'],
  'cash-receipts/CashReceiptFormPage.tsx': ['', 'Voucher Code'],
  'cash-payments/CashPaymentFormPage.tsx': ['', 'Voucher Code'],
  'petty-cash-receipts/PettyCashReceiptFormPage.tsx': ['', 'Voucher Code'],
  'petty-cash-payments/PettyCashPaymentFormPage.tsx': ['', 'Voucher Code'],
  'bank-payments/BankPaymentFormPage.tsx': ['', 'Voucher Code'],
  'bank-deposits/BankDepositFormPage.tsx': ['', 'Voucher Code'],
  'journal-vouchers/JournalVoucherFormPage.tsx': ['', 'Voucher Code'],
  'account-budgets/AccountBudgetPage.tsx': ['budget', 'Budget Code'],
};

const codeFields = [
  'courtCode', 'advocateCode', 'suitCauseCode', 'suitFileCode', 'handoverReference',
  'bankCode', 'accountCode', 'groupCode', 'costCenterCode', 'categoryCode', 'narrationCode',
  'transactionTypeCode', 'budgetCode', 'trBookCode', 'stateCode', 'districtCode', 'cityCode',
  'countryCode', 'routeCode', 'areaCode', 'branchCode', 'receiptNumber', 'voucherSeries',
];

for (const [rel, [entity, label]] of Object.entries(entities)) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    console.log('missing', rel);
    continue;
  }
  let text = fs.readFileSync(file, 'utf8');
  if (!text.includes('<MasterFormShell')) {
    console.log('no shell', rel);
    continue;
  }
  if (text.includes('codeEntity=')) {
    console.log('already', rel);
    continue;
  }

  const recordVar = text.includes('const [record,')
    ? 'record'
    : text.includes('const [detail,')
      ? 'detail'
      : null;
  const field = recordVar
    ? codeFields.find((name) => text.includes(`${recordVar}?.${name}`) || text.includes(`${recordVar}.${name}`) || text.includes(`name="${name}"`) || text.includes(`name: '${name}'`))
    : null;
  const uniqueExpr = recordVar && field ? `${recordVar}?.${field}` : 'undefined';

  const entityProp = entity && catalog.has(entity) ? `codeEntity="${entity}"\n      ` : '';
  text = text.replace(
    /<MasterFormShell(\s)/,
    `<MasterFormShell$1${entityProp}uniqueCodeLabel="${label}"\n      uniqueCode={${uniqueExpr}}\n     `
  );
  fs.writeFileSync(file, text);
  console.log('wired', rel, uniqueExpr);
}
