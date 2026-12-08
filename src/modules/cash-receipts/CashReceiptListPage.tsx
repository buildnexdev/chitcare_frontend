import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/cash-receipts-list';
const ENTRY_PATH = '/transactions/accounts/cash-receipts';

export default function CashReceiptListPage() {
  return (
    <AccountVoucherListPage
      voucherType="CashReceipt"
      transactionLabel="Cash Receipts"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}