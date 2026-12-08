import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/petty-cash-receipts-list';
const ENTRY_PATH = '/transactions/accounts/petty-cash-receipts';

export default function PettyCashReceiptFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="PettyCashReceipt"
      transactionLabel="PettyCash Receipt"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
