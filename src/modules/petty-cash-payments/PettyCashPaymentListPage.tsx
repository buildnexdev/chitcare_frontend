/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the petty cash payment list page for the petty cash payments.
 */
import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/petty-cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/petty-cash-payments';

/*
 * This function is used to define the PettyCashPaymentListPage type.
*/
export default function PettyCashPaymentListPage() {
  return (
    <AccountVoucherListPage
      voucherType="PettyCashPayment"
      transactionLabel="PettyCash Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
