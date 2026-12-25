import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'modules');

const pages = {
  'utilities/footers/FooterEntryFormPage.tsx': ['footer', 'footerId'],
  'surety-form-submissions/SuretyFormSubmissionFormPage.tsx': ['suretySubmission', 'submissionId'],
  'surety-form-issues/SuretyFormIssueFormPage.tsx': ['suretyIssue', 'issueId'],
  'surety-form-approvals/SuretyFormApprovalFormPage.tsx': ['suretyApproval', 'approvalId'],
  'suit-file-settlements/SuitFileSettlementFormPage.tsx': ['suitSettlement', 'settlementId'],
  'suit-file-receipts/SuitFileReceiptFormPage.tsx': ['suitReceipt', 'receiptId'],
  'suit-file-expenses/SuitFileExpenseFormPage.tsx': ['suitExpense', 'expenseId'],
  'suit-file-ep-declarations/SuitFileEpDeclarationFormPage.tsx': ['suitEpDeclaration', 'epId'],
  'suit-file-ep-closings/SuitFileEpClosingFormPage.tsx': ['suitEpClosing', 'closingId'],
  'suit-file-ep-attachments/SuitFileEpAttachmentFormPage.tsx': ['suitEpAttachment', 'attachmentId'],
  'suit-file-decrees/SuitFileDecreeFormPage.tsx': ['suitDecree', 'decreeId'],
  'subscription-refunds/SubscriptionRefundFormPage.tsx': ['subscriptionRefund', 'refundId'],
  'sub-ref-payments/SubRefPaymentFormPage.tsx': ['subRefPayment', 'paymentId'],
  'staff-tr-books/TRBookIssueFormPage.tsx': ['staffTrIssue', 'issueId'],
  'settings/receiptCancellation/CancelMemberReceiptFormPage.tsx': ['receiptCancellation', null],
  'removal-payments/RemovalPaymentFormPage.tsx': ['removalPayment', 'paymentId'],
  'reallotments/ReallotmentFormPage.tsx': ['reallotment', 'reallotmentId'],
  'penalties/PenaltyFormPage.tsx': ['penalty', 'penaltyId'],
  'member-transfers/MemberTransferFormPage.tsx': ['memberTransfer', 'transferId'],
  'member-removals/MemberRemovalFormPage.tsx': ['memberRemoval', 'removalId'],
  'member-receipts/SelfChitReceiptFormPage.tsx': ['memberReceipt', 'receiptId'],
  'member-receipts/MemberReceiptFormPage.tsx': ['memberReceipt', 'receiptId'],
  'member-receipts/AdvanceReceiptFormPage.tsx': ['memberReceipt', 'receiptId'],
  'issued-cheques/IssuedChequeFormPage.tsx': ['issuedCheque', 'chequeId'],
  'credit-balance-returns/CreditBalanceReturnFormPage.tsx': ['creditBalanceReturn', 'returnId'],
  'court-dairy/CourtDairyFormPage.tsx': ['courtDiary', 'dairyId'],
  'chit-pledges/ChitPledgeFormPage.tsx': ['chitPledge', 'pledgeId'],
  'bid-payments/BidPaymentFormPage.tsx': ['bidPayment', 'paymentId'],
  'bid-offer-letters/BidOfferLetterFormPage.tsx': ['bidOffer', 'bidOfferId'],
  'bid-advances/BidAdvanceFormPage.tsx': ['bidAdvance', 'advanceId'],
  'bad-debit-declarations/BadDebitDeclarationFormPage.tsx': ['badDebit', 'declarationId'],
  'auction-entries/AuctionEntryFormPage.tsx': ['auctionEntry', 'auctionEntryId'],
  'agent-commission-payments/AgentCommissionPaymentFormPage.tsx': ['commissionPayment', 'paymentId'],
  'agent-commission-bills/AgentCommissionBillFormPage.tsx': ['commissionBill', 'billId'],
  'agent-advance-payments/AgentAdvancePaymentFormPage.tsx': ['agentAdvance', 'paymentId'],
  'account-vouchers/AccountVoucherFormPage.tsx': ['accountVoucher', 'voucherId'],
};

for (const [relative, [entity, idExpr]] of Object.entries(pages)) {
  const file = path.join(root, relative);
  let text = fs.readFileSync(file, 'utf8');
  if (!text.includes('codeEntity=')) {
    text = text.replace(
      '<MasterFormShell\n',
      `<MasterFormShell\n      codeEntity="${entity}"\n${idExpr ? `      codeRecordId={${idExpr}}\n` : ''}`
    );
    text = text.replace(
      '<MasterFormShell\r\n',
      `<MasterFormShell\r\n      codeEntity="${entity}"\r\n${idExpr ? `      codeRecordId={${idExpr}}\r\n` : ''}`
    );
  }
  text = text.replace(/\s*uniqueCode=\{undefined\}/, '');
  fs.writeFileSync(file, text);
  console.log(relative, text.includes(`codeEntity="${entity}"`) ? 'ok' : 'MISSING');
}
