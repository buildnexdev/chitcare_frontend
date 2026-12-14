/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank deposit list page for the bank deposits.
 */
import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/bank-deposit-entry-list';
const ENTRY_PATH = '/transactions/accounts/bank-deposit-entry';

/*
 * This function is used to define the BankDepositListPage type.
*/
export default function BankDepositListPage() {
  return (
    <AccountVoucherListPage
      voucherType="BankDeposit"
      transactionLabel="Bank Deposits"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
