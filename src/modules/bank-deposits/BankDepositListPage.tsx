import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/bank-deposit-entry-list';
const ENTRY_PATH = '/transactions/accounts/bank-deposit-entry';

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
