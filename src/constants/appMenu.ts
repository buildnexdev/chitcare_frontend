/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 10/12/2026
 * @description This file contains the app menu for the application.
*/

/*
 * This function is used to define the AppMenuLeaf type.
*/
export type AppMenuLeaf = {
  label: string;
  path: string;
  page?:
    | 'dashboard'
    | 'branch'
    | 'department'
    | 'designation'
    | 'area'
    | 'route'
    | 'branchSettings'
    | 'staff'
    | 'staffList'
    | 'role'
    | 'customer'
    | 'chitGroup'
    | 'chitGroupCreate'
    | 'pso'
    | 'fdr'
    | 'groupCommencement'
    | 'groupSubscribers'
    | 'enrollment'
    | 'enrollmentList'
    | 'selfChit'
    | 'selfChitList'
    | 'guarantor'
    | 'guarantorList'
    | 'agent'
    | 'agentList'
    | 'agentOpeningBalance'
    | 'accountGroup'
    | 'accountGroupList'
    | 'account'
    | 'accountList'
    | 'costCategory'
    | 'costCategoryList'
    | 'costCenter'
    | 'costCenterList'
    | 'standardNarration'
    | 'standardNarrationList'
    | 'transactionType'
    | 'transactionTypeList'
    | 'accountBudget'
    | 'accountTree'
    | 'bank'
    | 'trBook'
    | 'trBookEntry'
    | 'trBookEntryList'
    | 'trBookIssue'
    | 'trBookIssueList'
    | 'suiteFileMasters'
    | 'court'
    | 'advocate'
    | 'suitCause'
    | 'legalHandover'
    | 'suitFile'
    | 'placeCountry'
    | 'placeState'
    | 'placeDistrict'
    | 'placeCity'
    | 'placeRoute'
    | 'placeArea'
    | 'placeBank'
    | 'generalSettings'
    | 'accountsPosting'
    | 'footerConfiguration'
    | 'footerEntry'
    | 'footerEntryList'
    | 'receiptCancellation'
    | 'wrongPosting'
    | 'databaseBackup'
    | 'dailyEnrollRegister'
    | 'groupWiseMemberRegister'
    | 'memberAccountCopy'
    | 'dailyMemberAccountCopy'
    | 'weeklyMemberAccountCopy'
    | 'collectionAgentMemberList'
    | 'transferAgentMemberList'
    | 'areaWiseMemberList'
    | 'companyInvestmentVacantChits'
    | 'memberAccountCopyInstWise'
    | 'dailyCollectionRegister'
    | 'dayToDayCollectionRegister'
    | 'monthlyCollectionAnalysis'
    | 'collectionAgentWise'
    | 'groupWiseCollectionStatement'
    | 'obcAtOtherBranch'
    | 'obcAtOurBranch'
    | 'dcrSummary'
    | 'dcrNew'
    | 'collectionMonthWise'
    | 'dividendList'
    | 'bidRegister2'
    | 'sbList'
    | 'guarantorsList'
    | 'groupWiseDividendList2'
    | 'auctionChart'
    | 'fdrReleaseStatement'
    | 'minutesFillingRegister'
    | 'groupWiseOutstanding'
    | 'collectionAgentWiseOutstanding'
    | 'selfChitWiseOutstanding'
    | 'groupWiseOutstandingMonthWise'
    | 'agentWiseOutstanding'
    | 'areaWiseOutstanding'
    | 'collectionAgentWiseDefaultStatement'
    | 'honoredChequeRegister'
    | 'chequeReturnStatement'
    | 'bankWiseDcrRegister'
    | 'bpAdjustmentRegister'
    | 'agentCommissionAdjustmentRegister'
    | 'transferAdjustments'
    | 'removalAdjustmentsRegister'
    | 'removalMemberList'
    | 'removalMemberAccountCopy'
    | 'reallotmentRegister'
    | 'firstAuctionLetter'
    | 'noAuctionLetter'
    | 'openAuctionLetter'
    | 'yearEndingNotice'
    | 'chequeReturnLetter'
    | 'ucplLetter'
    | 'prlLetter'
    | 'prlgLetter'
    | 'mrclLetter'
    | 'finalReminderNotice'
    | 'legalNotice'
    | 'specimenA'
    | 'specimenB'
    | 'noticesIssuedSummary'
    | 'noticesIssuedRegister'
    | 'bidPaymentReport'
    | 'bidPaymentRegisterII'
    | 'bidPayableOutstanding'
    | 'removalMembersPayableRegister'
    | 'agentCommissionPayableRegister'
    | 'agentWiseEnrollRegister'
    | 'agentLedgerSummary'
    | 'businessAgentReport'
    | 'balanceSheet'
    | 'verticalBalanceSheet'
    | 'profitAndLoss'
    | 'trialBalance'
    | 'pettyCashLedger'
    | 'cashBook'
    | 'dayBook'
    | 'pettyCashBook'
    | 'bankBook'
    | 'jvRegister'
    | 'brsReport'
    | 'memberWiseOutstanding'
    | 'collectionAgentSummary'
    | 'personsReport'
    | 'subscriberWiseDailyAccountCopy'
    | 'advanceReceiptCollectionRegister'
    | 'advanceReceiptCollectionAdjustments'
    | 'consolidationReport'
    | 'memberReceipt'
    | 'memberReceiptList'
    | 'dailyReceipt'
    | 'dailyReceiptList'
    | 'dailyAdjReceipt'
    | 'dailyAdjReceiptList'
    | 'selfChitReceipt'
    | 'selfChitReceiptList'
    | 'weeklyReceipt'
    | 'weeklyReceiptList'
    | 'advanceReceipt'
    | 'advanceReceiptList'
    | 'subscriptionRefund'
    | 'subscriptionRefundList'
    | 'subRefPayment'
    | 'subRefPaymentList'
    | 'receivedCheque'
    | 'receivedChequeList'
    | 'issuedCheque'
    | 'issuedChequeList'
    | 'bidOfferLetter'
    | 'bidOfferLetterList'
    | 'auctionEntry'
    | 'auctionEntryList'
    | 'bidPayment'
    | 'bidPaymentList'
    | 'memberRemoval'
    | 'memberRemovalList'
    | 'memberTransfer'
    | 'memberTransferList'
    | 'removalPayment'
    | 'removalPaymentList'
    | 'badDebitDeclaration'
    | 'badDebitDeclarationList'
    | 'bidAdvance'
    | 'bidAdvanceList'
    | 'creditBalanceReturn'
    | 'creditBalanceReturnList'
    | 'reallotment'
    | 'reallotmentList'
    | 'penalty'
    | 'penaltyList'
    | 'suretyFormIssue'
    | 'suretyFormIssueList'
    | 'suretyFormSubmission'
    | 'suretyFormSubmissionList'
    | 'suretyFormApproval'
    | 'suretyFormApprovalList'
    | 'chitPledge'
    | 'chitPledgeList'
    | 'agentCommissionBill'
    | 'agentCommissionBillList'
    | 'agentCommissionPayment'
    | 'agentCommissionPaymentList'
    | 'agentAdvancePayment'
    | 'agentAdvancePaymentList'
    | 'cashReceipt'
    | 'cashReceiptList'
    | 'cashPayment'
    | 'cashPaymentList'
    | 'pettyCashReceipt'
    | 'pettyCashReceiptList'
    | 'pettyCashPayment'
    | 'pettyCashPaymentList'
    | 'bankDeposit'
    | 'bankDepositList'
    | 'bankPayment'
    | 'bankPaymentList'
    | 'journalVoucher'
    | 'journalVoucherList'
    | 'suitFileExpense'
    | 'suitFileExpenseList'
    | 'courtDairy'
    | 'courtDairyList'
    | 'suitFileDecree'
    | 'suitFileDecreeList'
    | 'suitFileEpDeclaration'
    | 'suitFileEpDeclarationList'
    | 'suitFileEpAttachment'
    | 'suitFileEpAttachmentList'
    | 'suitFileSettlement'
    | 'suitFileSettlementList'
    | 'suitFileEpClosing'
    | 'suitFileEpClosingList'
    | 'suitFileReceipt'
    | 'suitFileReceiptList'
    | 'posDownload'
    | 'posUpload'
    | 'userManagement'
    | 'userAccessControl'
    | 'assignUserRights'
    | 'loginHistory'
    | 'auditLogs'
    | 'attendance'
    | 'module';
};

/*
 * This function is used to define the AppMenuNode type.
*/
export type AppMenuNode = {
  label: string;
  children: Array<AppMenuLeaf | AppMenuNode>;
};

/*
 * This function is used to define the AppMenuSection type.
*/
export type AppMenuSection = {
  id: string;
  label: string;
  children: Array<AppMenuLeaf | AppMenuNode>;
};

/*
 * This function is used to define the leaf function.
*/
const leaf = (
  section: string,
  label: string,
  page: AppMenuLeaf['page'] = 'module',
  slugOverride?: string
): AppMenuLeaf => {
  const slug =
    slugOverride ??
    label
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  return {
    label,
    path: `/${section}/${slug}`,
    page,
  };
};

/*
 * This function is used to define the nestLeaf function.
*/
const nestLeaf = (
  section: string,
  group: string,
  label: string,
  page: AppMenuLeaf['page'] = 'module',
  slugOverride?: string
): AppMenuLeaf => {
  const groupSlug = group
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug =
    slugOverride ??
    label
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  return {
    label,
    path: `/${section}/${groupSlug}/${slug}`,
    page,
  };
};

/*
 * This function is used to define the pathLeaf function.
*/
const pathLeaf = (
  path: string,
  label: string,
  page: AppMenuLeaf['page'] = 'module'
): AppMenuLeaf => ({
  label,
  path,
  page,
});

/*
 * This function is used to define the pathMatchesLeaf function.
*/
const pathMatchesLeaf = (pathname: string, leafPath: string) => {
  const basePath = leafPath.split('?')[0];
  return pathname === basePath || pathname.startsWith(`${basePath}/`);
};

/*
 * This function is used to define the transactionMemberLeaves function.
*/
const transactionMemberLeaves = (): AppMenuLeaf[] => [
  pathLeaf(
    '/transactions/members/member-receipt-entry',
    'Member Receipt Entry',
    'memberReceipt'
  ),
  pathLeaf(
    '/transactions/members/member-receipt-entry-list',
    'Member Receipt Entry List',
    'memberReceiptList'
  ),
  pathLeaf('/transactions/members/daily-receipt-entry', 'Daily Receipt Entry', 'dailyReceipt'),
  pathLeaf(
    '/transactions/members/daily-receipt-entry-list',
    'Daily Receipt Entry List',
    'dailyReceiptList'
  ),
  pathLeaf(
    '/transactions/members/daily-adj-receipt-entry',
    'Daily Adj Receipt Entry',
    'dailyAdjReceipt'
  ),
  pathLeaf(
    '/transactions/members/daily-adj-receipt-entry-list',
    'Daily Adj Receipt Entry List',
    'dailyAdjReceiptList'
  ),
  pathLeaf(
    '/transactions/members/self-chit-receipt-entry',
    'Self Chit Receipt Entry',
    'selfChitReceipt'
  ),
  pathLeaf(
    '/transactions/members/self-chit-receipt-entry-list',
    'Self Chit Receipt Entry List',
    'selfChitReceiptList'
  ),
  pathLeaf(
    '/transactions/members/weekly-receipt-entry',
    'Weekly Receipt Entry',
    'weeklyReceipt'
  ),
  pathLeaf(
    '/transactions/members/weekly-receipt-entry-list',
    'Weekly Receipt Entry List',
    'weeklyReceiptList'
  ),
  pathLeaf(
    '/transactions/members/advance-receipt-entry',
    'Advance Receipt Entry',
    'advanceReceipt'
  ),
  pathLeaf(
    '/transactions/members/advance-receipt-entry-list',
    'Advance Receipt List',
    'advanceReceiptList'
  ),
  pathLeaf(
    '/transactions/members/member-receipt-entry?mode=Adv.%20Rct.%20Adj',
    'Advance Receipt Adjustment In Receipt Entry',
    'memberReceipt'
  ),
  pathLeaf(
    '/transactions/members/subscription-refund-entry',
    'Subscription Refund Entry',
    'subscriptionRefund'
  ),
  pathLeaf(
    '/transactions/members/subscription-refund-entry-list',
    'Subscription Refund Entry List',
    'subscriptionRefundList'
  ),
  pathLeaf(
    '/transactions/members/payments-to-sub-ref-entry',
    'Payments To Sub Ref Entry',
    'subRefPayment'
  ),
  pathLeaf(
    '/transactions/members/payments-to-sub-ref-entry-list',
    'Payments To Sub Ref Entry List',
    'subRefPaymentList'
  ),
  pathLeaf(
    '/transactions/members/received-cheques',
    'Received Cheques',
    'receivedCheque'
  ),
  pathLeaf(
    '/transactions/members/received-cheques-list',
    'Received Cheques List',
    'receivedChequeList'
  ),
  pathLeaf(
    '/transactions/members/issued-cheques',
    'Issued Cheques',
    'issuedCheque'
  ),
  pathLeaf(
    '/transactions/members/issued-cheques-list',
    'Issued Cheques List',
    'issuedChequeList'
  ),
  pathLeaf(
    '/transactions/members/bid-offer-letter-entry',
    'Bid Offer Letter Entry',
    'bidOfferLetter'
  ),
  pathLeaf(
    '/transactions/members/bid-offer-letter-entry-list',
    'Bid Offer Letter Entry List',
    'bidOfferLetterList'
  ),
  pathLeaf('/transactions/members/auction-entry', 'Auction Entry', 'auctionEntry'),
  pathLeaf(
    '/transactions/members/auction-entry-list',
    'Auction Entry List',
    'auctionEntryList'
  ),
  pathLeaf('/transactions/members/bid-payment-entry', 'Bid Payment Entry', 'bidPayment'),
  pathLeaf(
    '/transactions/members/bid-payment-entry-list',
    'Bid Payment Entry List',
    'bidPaymentList'
  ),
  pathLeaf('/transactions/members/member-removal-entry', 'Member Removal Entry', 'memberRemoval'),
  pathLeaf(
    '/transactions/members/member-removal-entry-list',
    'Member Removal Entry List',
    'memberRemovalList'
  ),
  pathLeaf(
    '/transactions/members/member-transfer-entry',
    'Member Transfer Entry',
    'memberTransfer'
  ),
  pathLeaf(
    '/transactions/members/member-transfer-entry-list',
    'Member Transfer Entry List',
    'memberTransferList'
  ),
  pathLeaf(
    '/transactions/members/payments-to-member-removal-entry',
    'Payments To Member Removal Entry',
    'removalPayment'
  ),
  pathLeaf(
    '/transactions/members/payments-to-member-removal-entry-list',
    'Payments To Member Removal Entry List',
    'removalPaymentList'
  ),
  pathLeaf(
    '/transactions/members/bad-debit-declaration-entry',
    'Bad Debit Declaration Entry',
    'badDebitDeclaration'
  ),
  pathLeaf(
    '/transactions/members/bad-debit-declaration-entry-list',
    'Bad Debits Declaration Entry List',
    'badDebitDeclarationList'
  ),
  pathLeaf('/transactions/members/bid-advance-entry', 'Bid Advance Entry', 'bidAdvance'),
  pathLeaf(
    '/transactions/members/bid-advance-entry-list',
    'Bid Advance Entry List',
    'bidAdvanceList'
  ),
  pathLeaf(
    '/transactions/members/credit-balance-return-entry',
    'Credit Balance Return Entry',
    'creditBalanceReturn'
  ),
  pathLeaf(
    '/transactions/members/credit-balance-return-entry-list',
    'Credit Balance Return Entry List',
    'creditBalanceReturnList'
  ),
  pathLeaf('/transactions/members/re-allotment-entry', 'Re allotment Entry', 'reallotment'),
  pathLeaf(
    '/transactions/members/re-allotment-entry-list',
    'Re allotment Entry List',
    'reallotmentList'
  ),
  pathLeaf('/transactions/members/penalties-entry', 'Penalties Entry', 'penalty'),
  pathLeaf('/transactions/members/penalties-entry-list', 'Penalties Entry List', 'penaltyList'),
];

/*
 * This function is used to define the transactionGuarantorLeaves function.
*/
const transactionGuarantorLeaves = (): AppMenuLeaf[] => [
  pathLeaf(
    '/transactions/guarantors/surety-forms-issue-entry',
    'Surety Forms Issue Entry',
    'suretyFormIssue'
  ),
  pathLeaf(
    '/transactions/guarantors/surety-forms-issue-entry-list',
    'Surety Forms Issue Entry List',
    'suretyFormIssueList'
  ),
  pathLeaf(
    '/transactions/guarantors/surety-forms-submission-entry',
    'Surety Form Submission Entry',
    'suretyFormSubmission'
  ),
  pathLeaf(
    '/transactions/guarantors/surety-forms-submission-entry-list',
    'Surety Form Submission Entry List',
    'suretyFormSubmissionList'
  ),
  pathLeaf(
    '/transactions/guarantors/surety-forms-approval-entry',
    'Surety Form Approval Entry',
    'suretyFormApproval'
  ),
  pathLeaf(
    '/transactions/guarantors/surety-forms-approval-entry-list',
    'Surety Form Approval Entry List',
    'suretyFormApprovalList'
  ),
  pathLeaf(
    '/transactions/guarantors/chit-pledge-information-entry',
    'Chit Pledge Information Entry',
    'chitPledge'
  ),
  pathLeaf(
    '/transactions/guarantors/chit-pledge-information-entry-list',
    'Chit Pledge Information Entry List',
    'chitPledgeList'
  ),
];

/*
 * This function is used to define the transactionAgentLeaves type.
*/
const transactionAgentLeaves = (): AppMenuLeaf[] => [
  pathLeaf(
    '/transactions/agents/agent-commission-bill-entry',
    'Agent Commission Bill Entry',
    'agentCommissionBill'
  ),
  pathLeaf(
    '/transactions/agents/agent-commission-bill-entry-list',
    'Agent Commission Bill Entry List',
    'agentCommissionBillList'
  ),
  pathLeaf(
    '/transactions/agents/agent-commission-payment-entry',
    'Agent Commission Payment Entry',
    'agentCommissionPayment'
  ),
  pathLeaf(
    '/transactions/agents/agent-commission-payment-entry-list',
    'Agent Commission Payment Entry List',
    'agentCommissionPaymentList'
  ),
  pathLeaf(
    '/transactions/agents/agent-advance-payment-entry',
    'Agent Advance Payment Entry',
    'agentAdvancePayment'
  ),
  pathLeaf(
    '/transactions/agents/agent-advance-payment-entry-list',
    'Agent Advance Payment Entry List',
    'agentAdvancePaymentList'
  ),
];

/*
 * This function is used to define the transactionAccountLeaves type.
*/
const transactionAccountLeaves = (): AppMenuLeaf[] => [
  pathLeaf('/transactions/accounts/cash-receipts', 'Cash Receipts', 'cashReceipt'),
  pathLeaf('/transactions/accounts/cash-receipts-list', 'Cash Receipts List', 'cashReceiptList'),
  pathLeaf('/transactions/accounts/cash-payments', 'Cash Payments', 'cashPayment'),
  pathLeaf('/transactions/accounts/cash-payments-list', 'Cash Payments List', 'cashPaymentList'),
  pathLeaf(
    '/transactions/accounts/petty-cash-receipts',
    'Petty Cash Receipts',
    'pettyCashReceipt'
  ),
  pathLeaf(
    '/transactions/accounts/petty-cash-receipts-list',
    'Petty Cash Receipts List',
    'pettyCashReceiptList'
  ),
  pathLeaf(
    '/transactions/accounts/petty-cash-payments',
    'Petty Cash Payments',
    'pettyCashPayment'
  ),
  pathLeaf(
    '/transactions/accounts/petty-cash-payments-list',
    'Petty Cash Payments List',
    'pettyCashPaymentList'
  ),
  pathLeaf('/transactions/accounts/bank-deposit-entry', 'Bank Deposit Entry', 'bankDeposit'),
  pathLeaf(
    '/transactions/accounts/bank-deposit-entry-list',
    'Bank Deposit Entry List',
    'bankDepositList'
  ),
  pathLeaf('/transactions/accounts/bank-payments', 'Bank Payments', 'bankPayment'),
  pathLeaf('/transactions/accounts/bank-payments-list', 'Bank Payments List', 'bankPaymentList'),
  pathLeaf('/transactions/accounts/journal-voucher', 'Journal Voucher', 'journalVoucher'),
  pathLeaf(
    '/transactions/accounts/journal-voucher-list',
    'Journal Voucher List',
    'journalVoucherList'
  ),
];

/*
 * This function is used to define the transactionSuiteFileLeaves type.
*/
const transactionSuiteFileLeaves = (): AppMenuLeaf[] => [
  pathLeaf(
    '/transactions/suite-file/suite-file-expenses-entry',
    'Suite File Expenses Entry',
    'suitFileExpense'
  ),
  pathLeaf(
    '/transactions/suite-file/suite-file-expenses-entry-list',
    'Suite File Expenses Entry List',
    'suitFileExpenseList'
  ),
  pathLeaf(
    '/transactions/suite-file/court-dairy-entry',
    'Court Dairy Particulars Entry',
    'courtDairy'
  ),
  pathLeaf(
    '/transactions/suite-file/court-dairy-entry-list',
    'Court Dairy Particulars Entry List',
    'courtDairyList'
  ),
  pathLeaf(
    '/transactions/suite-file/decree-details-entry',
    'Decree Details Entry',
    'suitFileDecree'
  ),
  pathLeaf(
    '/transactions/suite-file/decree-details-entry-list',
    'Decree Details Entry List',
    'suitFileDecreeList'
  ),
  pathLeaf(
    '/transactions/suite-file/ep-declaration-entry',
    'E.P Declaration Entry',
    'suitFileEpDeclaration'
  ),
  pathLeaf(
    '/transactions/suite-file/ep-declaration-entry-list',
    'E.P Declaration Entry List',
    'suitFileEpDeclarationList'
  ),
  pathLeaf(
    '/transactions/suite-file/ep-attachments-entry',
    'E.P Attachments Entry',
    'suitFileEpAttachment'
  ),
  pathLeaf(
    '/transactions/suite-file/ep-attachments-entry-list',
    'E.P Attachments Entry List',
    'suitFileEpAttachmentList'
  ),
  pathLeaf(
    '/transactions/suite-file/suite-file-settlement-entry',
    'Suite File Settlement Entry',
    'suitFileSettlement'
  ),
  pathLeaf(
    '/transactions/suite-file/suite-file-settlement-entry-list',
    'Suite File Settlement Entry List',
    'suitFileSettlementList'
  ),
  pathLeaf(
    '/transactions/suite-file/ep-closing-entry',
    'E.P Closing Entry',
    'suitFileEpClosing'
  ),
  pathLeaf(
    '/transactions/suite-file/ep-closing-entry-list',
    'E.P Closing Entry List',
    'suitFileEpClosingList'
  ),
  pathLeaf(
    '/transactions/suite-file/suite-filed-receipt-entry',
    'Suite Filed Receipt Entry',
    'suitFileReceipt'
  ),
  pathLeaf(
    '/transactions/suite-file/suite-filed-receipt-entry-list',
    'Suite Filed Receipt Entry List',
    'suitFileReceiptList'
  ),
];

/*
 * This function is used to define the transactionPosLeaves type.
*/
const transactionPosLeaves = (): AppMenuLeaf[] => [
  pathLeaf('/transactions/pos/download-file', 'Download File (POS)', 'posDownload'),
  pathLeaf('/transactions/pos/upload-file', 'Upload File (POS)', 'posUpload'),
];

/*
 * This function is used to define the reportCategoryNodes type.
*/
const reportCategoryNodes = (): AppMenuNode[] => [
  {
    label: 'Enrolments',
    children: [
      pathLeaf(
        '/reports/enrolments/daily-enroll-report-register',
        'Daily Enroll Report Register',
        'dailyEnrollRegister'
      ),
      pathLeaf(
        '/reports/enrolments/group-wise-member-register',
        'Group Wise Member Register',
        'groupWiseMemberRegister'
      ),
      pathLeaf(
        '/reports/enrolments/member-account-copy',
        'Member Account Copy',
        'memberAccountCopy'
      ),
      pathLeaf(
        '/reports/enrolments/daily-member-account-copy',
        'Daily Member Account Copy',
        'dailyMemberAccountCopy'
      ),
      pathLeaf(
        '/reports/enrolments/weekly-member-account-copy',
        'Weekly Member Account Copy',
        'weeklyMemberAccountCopy'
      ),
      pathLeaf(
        '/reports/enrolments/collection-agent-member-list',
        'Collection Agent Member List',
        'collectionAgentMemberList'
      ),
      pathLeaf(
        '/reports/enrolments/transfer-agent-member-list',
        'Transfer Agent Member List',
        'transferAgentMemberList'
      ),
      pathLeaf(
        '/reports/enrolments/area-wise-member-list',
        'Area Wise Member List',
        'areaWiseMemberList'
      ),
      pathLeaf(
        '/reports/enrolments/company-investment-on-vacant-chits',
        'Company Investment on Vacant Chits',
        'companyInvestmentVacantChits'
      ),
      pathLeaf(
        '/reports/enrolments/member-account-copy-inst-no-wise',
        'Member Account Copy (Inst No Wise)',
        'memberAccountCopyInstWise'
      ),
    ],
  },
  {
    label: 'Collections',
    children: [
      pathLeaf(
        '/reports/collections/daily-collection-register',
        'Daily Collection Register',
        'dailyCollectionRegister'
      ),
      pathLeaf(
        '/reports/collections/day-to-day-register',
        'Day To Day Register',
        'dayToDayCollectionRegister'
      ),
      pathLeaf(
        '/reports/collections/monthly-collection-analysis',
        'Monthly Collection Analysis',
        'monthlyCollectionAnalysis'
      ),
      pathLeaf(
        '/reports/collections/collection-agent-wise',
        'Collection Agent Wise',
        'collectionAgentWise'
      ),
      pathLeaf(
        '/reports/collections/group-wise-collection-statement',
        'Group Wise Collection Statement',
        'groupWiseCollectionStatement'
      ),
      pathLeaf(
        '/reports/collections/obc-at-other-branch',
        'O.B.C at Other Branch',
        'obcAtOtherBranch'
      ),
      pathLeaf(
        '/reports/collections/obc-at-our-branch',
        'O.B.C at Our Branch',
        'obcAtOurBranch'
      ),
      pathLeaf('/reports/collections/dcr-summary', 'D.C.R Summary', 'dcrSummary'),
      pathLeaf('/reports/collections/dcr-new', 'D.C.R (New)', 'dcrNew'),
      pathLeaf(
        '/reports/collections/collection-month-wise',
        'Collection Month Wise',
        'collectionMonthWise'
      ),
    ],
  },
  {
    label: 'Auctions',
    children: [
      pathLeaf('/reports/auctions/dividend-list', 'Dividend List', 'dividendList'),
      pathLeaf('/reports/auctions/bid-register-2', 'Bid Register 2', 'bidRegister2'),
      pathLeaf('/reports/auctions/sb-list', 'S.B List', 'sbList'),
      pathLeaf('/reports/auctions/guarantors-list', 'Guarantors List', 'guarantorsList'),
      pathLeaf(
        '/reports/auctions/group-wise-dividend-list-2',
        'Group Wise Dividend List 2',
        'groupWiseDividendList2'
      ),
      pathLeaf('/reports/auctions/auction-chart', 'Auction Chart', 'auctionChart'),
      pathLeaf(
        '/reports/auctions/fdr-release-statement',
        'F.D.R Release Statement',
        'fdrReleaseStatement'
      ),
      pathLeaf(
        '/reports/auctions/minutes-filling-register',
        'Minutes Filling Register',
        'minutesFillingRegister'
      ),
    ],
  },
  {
    label: 'Outstandings',
    children: [
      pathLeaf(
        '/reports/outstandings/group-wise-outstanding',
        'Group Wise Outstanding',
        'groupWiseOutstanding'
      ),
      pathLeaf(
        '/reports/outstandings/collection-agent-wise-outstanding',
        'Collection Agent Wise Outstanding',
        'collectionAgentWiseOutstanding'
      ),
      pathLeaf(
        '/reports/outstandings/self-chit-wise-outstanding',
        'Self Chit Wise Outstanding',
        'selfChitWiseOutstanding'
      ),
      pathLeaf(
        '/reports/outstandings/group-wise-outstanding-month-wise',
        'Group Wise Outstanding (Month Wise)',
        'groupWiseOutstandingMonthWise'
      ),
      pathLeaf(
        '/reports/outstandings/agent-wise-outstanding',
        'Agent Wise Outstanding',
        'agentWiseOutstanding'
      ),
      pathLeaf(
        '/reports/outstandings/area-wise-outstanding',
        'Area Wise Outstanding',
        'areaWiseOutstanding'
      ),
      pathLeaf(
        '/reports/outstandings/collection-agent-wise-default-statement',
        'Collection Agent Wise Default Statement',
        'collectionAgentWiseDefaultStatement'
      ),
    ],
  },
  {
    label: 'Cheques',
    children: [
      pathLeaf(
        '/reports/cheques/honored-cheque-register',
        'Honored Cheque Register',
        'honoredChequeRegister'
      ),
      pathLeaf(
        '/reports/cheques/cheque-return-statement',
        'Cheque Return Statement',
        'chequeReturnStatement'
      ),
      pathLeaf(
        '/reports/cheques/bank-wise-dcr-register',
        'Bank Wise DCR Register',
        'bankWiseDcrRegister'
      ),
    ],
  },
  {
    label: 'Adjustments',
    children: [
      pathLeaf(
        '/reports/adjustments/bp-adjustment-register',
        'B.P Adjustment Register',
        'bpAdjustmentRegister'
      ),
      pathLeaf(
        '/reports/adjustments/agent-commission-adjustment-register',
        'Agent Commission Adjustment Register',
        'agentCommissionAdjustmentRegister'
      ),
      pathLeaf(
        '/reports/adjustments/transfer-adjustments',
        'Transfer Adjustments',
        'transferAdjustments'
      ),
      pathLeaf(
        '/reports/adjustments/removal-adjustments-register',
        'Removal Adjustments Register',
        'removalAdjustmentsRegister'
      ),
    ],
  },
  {
    label: 'Removal Members',
    children: [
      pathLeaf(
        '/reports/removal-members/removal-member-list',
        'Removal Member List',
        'removalMemberList'
      ),
      pathLeaf(
        '/reports/removal-members/removal-member-account-copy',
        'Removal Member Account Copy',
        'removalMemberAccountCopy'
      ),
      pathLeaf(
        '/reports/removal-members/reallotment-register',
        'Re allotment Register',
        'reallotmentRegister'
      ),
    ],
  },
  {
    label: 'Notices',
    children: [
      pathLeaf(
        '/reports/notices/first-auction-letter',
        'First Auction Letter',
        'firstAuctionLetter'
      ),
      pathLeaf('/reports/notices/no-auction-letter', 'No Auction Letter', 'noAuctionLetter'),
      pathLeaf(
        '/reports/notices/open-auction-letter',
        'Open Auction Letter',
        'openAuctionLetter'
      ),
      pathLeaf(
        '/reports/notices/year-ending-notice',
        'Year Ending Notice',
        'yearEndingNotice'
      ),
      pathLeaf(
        '/reports/notices/cheque-return-letter',
        'Cheque Return Letter',
        'chequeReturnLetter'
      ),
      pathLeaf('/reports/notices/ucpl', 'U.C.P.L', 'ucplLetter'),
      pathLeaf('/reports/notices/prl', 'P.R.L', 'prlLetter'),
      pathLeaf('/reports/notices/prlg', 'P.R.L.G', 'prlgLetter'),
      pathLeaf('/reports/notices/mrcl', 'M.R.C.L', 'mrclLetter'),
      pathLeaf(
        '/reports/notices/final-reminder-notice',
        'Final Reminder Notice',
        'finalReminderNotice'
      ),
      pathLeaf('/reports/notices/legal-notice', 'Legal Notice', 'legalNotice'),
      pathLeaf('/reports/notices/specimen-b', 'Specimen – B', 'specimenB'),
      pathLeaf('/reports/notices/specimen-a', 'Specimen – A', 'specimenA'),
      pathLeaf(
        '/reports/notices/notices-issued-summary',
        'Notices Issued Summary',
        'noticesIssuedSummary'
      ),
      pathLeaf(
        '/reports/notices/notices-issued-register',
        'Notices Issued Register',
        'noticesIssuedRegister'
      ),
    ],
  },
  {
    label: 'Payments',
    children: [
      pathLeaf('/reports/payments/bid-payment', 'Bid Payment', 'bidPaymentReport'),
      pathLeaf(
        '/reports/payments/bid-payment-register-ii',
        'Bid Payment Register II',
        'bidPaymentRegisterII'
      ),
      pathLeaf(
        '/reports/payments/bid-payable-outstanding',
        'Bid Payable Outstanding',
        'bidPayableOutstanding'
      ),
      pathLeaf(
        '/reports/payments/removal-members-payable-register',
        'Removal Members Payable Register',
        'removalMembersPayableRegister'
      ),
    ],
  },
  {
    label: 'Agents',
    children: [
      pathLeaf(
        '/reports/agents/agent-commission-payable-register',
        'Agent Commission Payable Register',
        'agentCommissionPayableRegister'
      ),
      pathLeaf(
        '/reports/agents/agent-wise-enroll-register',
        'Agent Wise Enroll Register',
        'agentWiseEnrollRegister'
      ),
      pathLeaf(
        '/reports/agents/agent-ledger-summary',
        'Agent Ledger Summary',
        'agentLedgerSummary'
      ),
      pathLeaf(
        '/reports/agents/business-agent-report',
        'Business Agent Report',
        'businessAgentReport'
      ),
    ],
  },
  {
    label: 'Accounts',
    children: [
      pathLeaf('/reports/accounts/balance-sheet', 'Balance Sheet', 'balanceSheet'),
      pathLeaf(
        '/reports/accounts/vertical-balance-sheet',
        'Vertical Balance Sheet',
        'verticalBalanceSheet'
      ),
      pathLeaf(
        '/reports/accounts/profit-and-loss',
        'Profit and Loss Account',
        'profitAndLoss'
      ),
      pathLeaf('/reports/accounts/trial-balance', 'Trial Balance', 'trialBalance'),
      pathLeaf(
        '/reports/accounts/petty-cash-ledger',
        'Petty Cash Ledger',
        'pettyCashLedger'
      ),
      pathLeaf('/reports/accounts/cash-book', 'Cash Book', 'cashBook'),
      pathLeaf('/reports/accounts/day-book', 'Day Book', 'dayBook'),
      pathLeaf('/reports/accounts/petty-cash-book', 'Petty Cash Book', 'pettyCashBook'),
      pathLeaf('/reports/accounts/bank-book', 'Bank Book', 'bankBook'),
      pathLeaf('/reports/accounts/jv-register', 'JV Register', 'jvRegister'),
      pathLeaf('/reports/accounts/brs', 'B.R.S', 'brsReport'),
    ],
  },
  {
    label: 'New Reports',
    children: [
      pathLeaf(
        '/reports/new-reports/member-wise-outstanding',
        'Member Wise Outstanding',
        'memberWiseOutstanding'
      ),
      pathLeaf(
        '/reports/new-reports/collection-agent-summary',
        'Collection Agent Summary',
        'collectionAgentSummary'
      ),
      pathLeaf('/reports/new-reports/persons-report', 'Persons Report', 'personsReport'),
      pathLeaf(
        '/reports/new-reports/subscriber-wise-daily-account-copy',
        'Subscribers Wise Daily Member Account Copy',
        'subscriberWiseDailyAccountCopy'
      ),
      pathLeaf(
        '/reports/new-reports/advance-receipt-collection-register',
        'Advance Receipt Collection Register',
        'advanceReceiptCollectionRegister'
      ),
      pathLeaf(
        '/reports/new-reports/advance-receipt-collection-adjustments',
        'Advance Receipt Collection and Adjustment',
        'advanceReceiptCollectionAdjustments'
      ),
    ],
  },
];

/*
 * This function is used to define the consolidationLeaves type.
*/
const consolidationLeaves = (): AppMenuLeaf[] =>
  [
    'Group Wise Consolidation Report',
    'Group Wise Consolidation For SB',
    'Group Wise Consolidation For SF',
    'Group Wise Consolidation for NPS',
    'Group Wise Consolidation For PS',
    'GroupWise TrailBalance',
    'Collection Report',
    'Day To Day Collection',
    'Group Wise Recovery Analysis',
    'Newly Commenced Auction Turnover',
  ].map((label) => leaf('consolidation', label, 'consolidationReport'));

/*
 * This function is used to define the hrAttendanceLeaves type.
*/
const hrAttendanceLeaves = (): AppMenuLeaf[] =>
  [
    'Attendance Entry',
    'Attendance List',
    'Attendance Summary',
  ].map((label) => nestLeaf('hr', 'Attendance', label, 'attendance'));

/*
 * This function is used to define the hrLeaveLeaves type.
*/
const hrLeaveLeaves = (): AppMenuLeaf[] =>
  [
    'Leave Type Entry',
    'Leave Type List',
    'Leave Application',
    'Leave Application List',
    'Leave Approval',
    'Leave Register',
  ].map((label) => nestLeaf('hr', 'Leave Management', label));

/*
 * This function is used to define the hrPayrollLeaves type.
*/
const hrPayrollLeaves = (): AppMenuLeaf[] =>
  [
    'Salary Structure',
    'Salary Structure List',
    'Salary Processing',
    'Salary Processing List',
    'Salary Payment',
    'Salary Payment List',
    'Payslip',
  ].map((label) => nestLeaf('hr', 'Payroll', label));

/*
 * This function is used to define the hrReportLeaves type.
*/
const hrReportLeaves = (): AppMenuLeaf[] =>
  [
    'Employee Report',
    'Attendance Report',
    'Leave Report',
    'Salary Report',
  ].map((label) => nestLeaf('hr', 'HR Reports', label));

export const appMenu: AppMenuSection[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    children: [pathLeaf('/dashboard/overview', 'Overview', 'dashboard')],
  },
  {
    id: 'masters',
    label: 'Masters',
    children: [
      {
        label: 'Members',
        children: [
          pathLeaf('/masters/chit-group-management/add', 'Chit Group Entry', 'chitGroupCreate'),
          pathLeaf('/masters/chit-group-management', 'Chit Group Entry List', 'chitGroup'),
          pathLeaf('/masters/member-management/add', 'Member Registration', 'customer'),
          pathLeaf('/masters/member-management', 'Member Registration List', 'customer'),
          pathLeaf('/masters/members/enrolment-entry', 'Enrolment Entry', 'enrollment'),
          pathLeaf(
            '/masters/members/enrolment-entry-list',
            'Enrolment Entry List',
            'enrollmentList'
          ),
          pathLeaf('/masters/members/self-chit-entry', 'Self Chit Entry', 'selfChit'),
          pathLeaf('/masters/members/self-chit-entry-list', 'Self Chit Entry List', 'selfChitList'),
          pathLeaf('/chit-group/pso-information', 'PSO Information', 'pso'),
          pathLeaf('/chit-group/fdr-information', 'FDR Information', 'fdr'),
          pathLeaf('/chit-group/group-commencement', 'Group Commencement', 'groupCommencement'),
          pathLeaf('/chit-group/group-subscribers', 'Group Subscribers', 'groupSubscribers'),
          pathLeaf('/chit-group/group-account-statement', 'Group Account Statement', 'module'),
        ],
      },
      {
        label: 'Guarantors',
        children: [
          pathLeaf('/masters/guarantor-management', 'Guarantors Registration', 'guarantorList'),
        ],
      },
      {
        label: 'Agent',
        children: [
          pathLeaf('/masters/agent-management', 'Agents Registration', 'agentList'),
          pathLeaf(
            '/masters/agent-management/opening-balance',
            'Agent Opening Balance Entry',
            'agentOpeningBalance'
          ),
        ],
      },
      {
        label: 'Accounts',
        children: [
          pathLeaf('/masters/account-groups', 'Account Group', 'accountGroupList'),
          pathLeaf('/masters/accounts', 'Account', 'accountList'),
          pathLeaf('/masters/cost-categories', 'Cost Category', 'costCategoryList'),
          pathLeaf('/masters/cost-centers', 'Cost Center', 'costCenterList'),
          pathLeaf('/masters/standard-narrations', 'Standard Narration', 'standardNarrationList'),
          pathLeaf('/masters/transaction-types', 'Transaction Type', 'transactionTypeList'),
          pathLeaf('/masters/account-budgets', 'Account Budget', 'accountBudget'),
          pathLeaf('/masters/accounts/account-tree', 'Account Tree', 'accountTree'),
        ],
      },
      {
        label: 'Staff',
        children: [
          pathLeaf('/masters/staffpage', 'Staff Management', 'staffList'),
          pathLeaf('/masters/tr-book-entries', 'TR Book Register', 'trBookEntryList'),
          pathLeaf('/masters/tr-book-issues', 'TR Book Allotment', 'trBookIssueList'),
        ],
      },
      {
        label: 'Suite File',
        children: [
          pathLeaf('/suite-file-masters/courts', 'Courts', 'court'),
          pathLeaf('/suite-file-masters/advocates', 'Advocates', 'advocate'),
          pathLeaf('/suite-file-masters/suit-causes', 'Suit Causes', 'suitCause'),
          pathLeaf(
            '/suite-file-masters/legal-handovers',
            'Hand Over To Legal Department',
            'legalHandover'
          ),
          pathLeaf('/suite-file-masters/suit-files', 'Suit File Info', 'suitFile'),
        ],
      },
      {
        label: 'Places',
        children: [
          pathLeaf('/places/countries', 'Countries', 'placeCountry'),
          pathLeaf('/places/states', 'States', 'placeState'),
          pathLeaf('/places/districts', 'Districts', 'placeDistrict'),
          pathLeaf('/places/cities', 'Cities', 'placeCity'),
          pathLeaf('/places/routes', 'Routes', 'placeRoute'),
          pathLeaf('/places/areas', 'Areas', 'placeArea'),
          pathLeaf('/places/banks', 'Banks', 'placeBank'),
        ],
      },
      {
        label: 'Banks',
        children: [
          pathLeaf('/masters/banks', 'Bank Accounts', 'bank'),
        ],
      },
    ],
  },
  {
    id: 'transactions',
    label: 'Transactions',
    children: [
      { label: 'Members', children: transactionMemberLeaves() },
      { label: 'Guarantors', children: transactionGuarantorLeaves() },
      { label: 'Agent', children: transactionAgentLeaves() },
      { label: 'Accounts', children: transactionAccountLeaves() },
      { label: 'Suite File', children: transactionSuiteFileLeaves() },
      { label: 'POS', children: transactionPosLeaves() },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    children: [
      {
        label: 'Roles',
        children: [
          pathLeaf('/user-access/role-management/add', 'Roles Entry', 'role'),
          pathLeaf('/user-access/role-management', 'Roles Entry List', 'role'),
          pathLeaf('/user-access/user-access-control', 'Role Permission Entry', 'userAccessControl'),
        ],
      },
      {
        label: 'Users',
        children: [
          pathLeaf('/user-access/login-history', 'Login History', 'loginHistory'),
          pathLeaf('/user-access/audit-logs', 'Audit Logs', 'auditLogs'),
        ],
      },
    ],
  },
  {
    id: 'utilities',
    label: 'Utilities',
    children: [
      pathLeaf('/organization/branch-management/add', 'Branch Entry', 'branch'),
      pathLeaf('/organization/branch-management', 'Branch Entry List', 'branch'),
      pathLeaf(
        '/settings/receipt-cancellation/add',
        'Cancel Member Receipts Entry',
        'receiptCancellation'
      ),
      pathLeaf(
        '/settings/receipt-cancellation',
        'Cancel Member Receipts Entry List',
        'receiptCancellation'
      ),
      pathLeaf('/settings/general-settings', 'General Settings', 'generalSettings'),
      pathLeaf('/organization/branch-wise-settings', 'Branch-wise Settings', 'branchSettings'),
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    children: reportCategoryNodes(),
  },
  {
    id: 'consolidation',
    label: 'Consolidation',
    children: consolidationLeaves(),
  },
  {
    id: 'hr',
    label: 'HR Management',
    children: [
      {
        label: 'Employee Management',
        children: [pathLeaf('/hr/employee-information', 'Employee Management', 'staff')],
      },
      {
        label: 'Department',
        children: [pathLeaf('/organization/department-management', 'Department', 'department')],
      },
      { label: 'Attendance', children: hrAttendanceLeaves() },
      { label: 'Leave Management', children: hrLeaveLeaves() },
      { label: 'Payroll', children: hrPayrollLeaves() },
      { label: 'HR Reports', children: hrReportLeaves() },
    ],
  },
];

/*
 * This function is used to define the isLeaf type.
*/
const isLeaf = (node: AppMenuLeaf | AppMenuNode): node is AppMenuLeaf => 'path' in node;

/*
 * This function is used to define the flattenMenuLeaves type.
*/
export const flattenMenuLeaves = (sections: AppMenuSection[] = appMenu): AppMenuLeaf[] => {
  const leaves: AppMenuLeaf[] = [];
  const seen = new Set<string>();

  const walk = (nodes: Array<AppMenuLeaf | AppMenuNode>) => {
    for (const node of nodes) {
      if (isLeaf(node)) {
        if (seen.has(node.path)) continue;
        seen.add(node.path);
        leaves.push(node);
      } else {
        walk(node.children);
      }
    }
  };

  for (const section of sections) {
    walk(section.children);
  }

  return leaves;
};

export const menuLeaves = flattenMenuLeaves();

export { pathMatchesLeaf };

/*
 * This function is used to define the findMenuLeaf type.
*/
export const findMenuLeaf = (pathname: string): AppMenuLeaf | undefined => {
  const exact = menuLeaves.find((item) => item.path === pathname);
  if (exact) return exact;
  return menuLeaves
    .filter((item) => pathMatchesLeaf(pathname, item.path))
    .sort((a, b) => b.path.length - a.path.length)[0];
};

/*
 * This function is used to define the findMenuSection type.
*/
export const findMenuSection = (pathname: string): AppMenuSection | undefined =>
  appMenu.find((section) =>
    flattenMenuLeaves([section]).some((item) => pathMatchesLeaf(pathname, item.path))
  );

/*
 * This function is used to define the findMenuParentLabel type.
*/
export const findMenuParentLabel = (pathname: string): string | undefined => {
  for (const section of appMenu) {
    for (const child of section.children) {
      if (isLeaf(child)) {
        if (pathMatchesLeaf(pathname, child.path)) return section.label;
      } else {
        for (const nested of child.children) {
          if (isLeaf(nested) && pathMatchesLeaf(pathname, nested.path)) {
            return `${section.label} > ${child.label}`;
          }
        }
      }
    }
  }
  return undefined;
};

/*
 * This function is used to define the slugify type.
*/
export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const isMenuLeaf = isLeaf;

/*
 * This function is used to define the getSectionById type.
*/
export const getSectionById = (sectionId: string): AppMenuSection | undefined =>
  appMenu.find((section) => section.id === sectionId);

/*
 * This function is used to define the findGroupInSection type.
*/
export const findGroupInSection = (
  section: AppMenuSection,
  groupSlug: string
): AppMenuNode | undefined => {
  for (const child of section.children) {
    if (!isLeaf(child) && slugify(child.label) === groupSlug) {
      return child;
    }
  }
  return undefined;
};
