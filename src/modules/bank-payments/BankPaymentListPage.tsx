import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/bank-payments-list';
const ENTRY_PATH = '/transactions/accounts/bank-payments';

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
