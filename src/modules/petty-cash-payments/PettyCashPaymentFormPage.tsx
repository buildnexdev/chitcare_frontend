import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/petty-cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/petty-cash-payments';

export default function PettyCashPaymentFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="PettyCashPayment"
      transactionLabel="PettyCash Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
