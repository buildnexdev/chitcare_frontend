/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the journal voucher form page for the journal vouchers.
 */
import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/journal-voucher-list';
const ENTRY_PATH = '/transactions/accounts/journal-voucher';

/*
 * This function is used to define the JournalVoucherFormPage type.
*/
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