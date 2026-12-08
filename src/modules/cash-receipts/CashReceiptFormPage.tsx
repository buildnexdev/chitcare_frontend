import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/cash-receipts-list';
const ENTRY_PATH = '/transactions/accounts/cash-receipts';

export default function CashReceiptFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="CashReceipt"
      transactionLabel="Cash Receipts"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}