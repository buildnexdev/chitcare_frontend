import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/journal-voucher-list';
const ENTRY_PATH = '/transactions/accounts/journal-voucher';

export default function JournalVoucherListPage() {
  return (
    <AccountVoucherListPage
      voucherType="Journal"
      transactionLabel="Journal Voucher"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}