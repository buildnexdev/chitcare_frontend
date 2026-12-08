import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/bank-deposit-entry-list';
const ENTRY_PATH = '/transactions/accounts/bank-deposit-entry';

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
