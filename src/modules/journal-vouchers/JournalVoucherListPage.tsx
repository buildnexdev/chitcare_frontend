/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the journal voucher list page for the journal vouchers.
 */
import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/journal-voucher-list';
const ENTRY_PATH = '/transactions/accounts/journal-voucher';

/*
 * This function is used to define the JournalVoucherListPage type.
*/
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