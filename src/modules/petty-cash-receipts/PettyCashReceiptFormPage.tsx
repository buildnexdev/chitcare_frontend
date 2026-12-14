/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the petty cash receipt form page for the petty cash receipts.
 */
import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/petty-cash-receipts-list';
const ENTRY_PATH = '/transactions/accounts/petty-cash-receipts';

/*
 * This function is used to define the PettyCashReceiptFormPage type.
*/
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
