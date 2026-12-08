import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/petty-cash-receipts-list';
const ENTRY_PATH = '/transactions/accounts/petty-cash-receipts';

export default function PettyCashReceiptListPage() {
  return (
    <AccountVoucherListPage
      voucherType="PettyCashReceipt"
      transactionLabel="PettyCash Receipt"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
