/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cash payment form page for the cash payments.
 */
import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/cash-payments';

/*
 * This function is used to define the CashPaymentFormPage type.
*/
export default function CashPaymentFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="CashPayment"
      transactionLabel="Cash Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}