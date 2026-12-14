/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank payment form page for the bank payments.
 */
import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/bank-payments-list';
const ENTRY_PATH = '/transactions/accounts/bank-payments';

/*
 * This function is used to define the BankPaymentFormPage type.
*/
export default function BankPaymentFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="BankPayment"
      transactionLabel="Bank Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
