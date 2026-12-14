/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank payment list page for the bank payments.
 */
import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/bank-payments-list';
const ENTRY_PATH = '/transactions/accounts/bank-payments';

/*
 * This function is used to define the BankPaymentListPage type.
*/
export default function BankPaymentListPage() {
  return (
    <AccountVoucherListPage
      voucherType="BankPayment"
      transactionLabel="Bank Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
