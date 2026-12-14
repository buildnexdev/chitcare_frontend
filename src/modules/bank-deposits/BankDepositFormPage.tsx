/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank deposit form page for the bank deposits.
 */
import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/bank-deposit-entry-list';
const ENTRY_PATH = '/transactions/accounts/bank-deposit-entry';

/*
 * This function is used to define the BankDepositFormPage type.
*/
export default function BankDepositFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="BankDeposit"
      transactionLabel="Bank Deposits"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
