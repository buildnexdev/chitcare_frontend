import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/cash-payments';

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