import AccountVoucherListPage from '../account-vouchers/AccountVoucherListPage';

const LIST_PATH = '/transactions/accounts/petty-cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/petty-cash-payments';

export default function PettyCashPaymentListPage() {
  return (
    <AccountVoucherListPage
      voucherType="PettyCashPayment"
      transactionLabel="PettyCash Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
