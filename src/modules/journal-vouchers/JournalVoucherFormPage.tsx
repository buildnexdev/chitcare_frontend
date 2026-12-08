import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/journal-voucher-list';
const ENTRY_PATH = '/transactions/accounts/journal-voucher';

export default function JournalVoucherFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="Journal"
      transactionLabel="Journal Vouchers"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}