/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cash receipt list page for the cash receipts.
 */
import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/cash-receipts-list';
const ENTRY_PATH = '/transactions/accounts/cash-receipts';

/*
 * This function is used to define the CashReceiptListPage type.
*/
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