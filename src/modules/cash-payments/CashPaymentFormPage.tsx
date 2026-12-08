import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/cash-payments-list';
const ENTRY_PATH = '/transactions/accounts/cash-payments';

export default function CashPaymentFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="CashPayment"
      transactionLabel="Cash Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}