/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cash payment list page for the cash payments.
 */
import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/cash-payments';

/*
 * This function is used to define the CashPaymentListPage type.
*/
export default function CashPaymentListPage() {
  return (
    <AccountVoucherListPage
      voucherType="CashPayment"
      transactionLabel="Cash Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}