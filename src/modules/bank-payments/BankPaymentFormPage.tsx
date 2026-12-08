import AccountVoucherFormPage from '../account-vouchers/AccountVoucherFormPage';

const LIST_PATH = '/transactions/accounts/bank-payments-list';
const ENTRY_PATH = '/transactions/accounts/bank-payments';

export default function BankPaymentFormPage() {
  return (
    <AccountVoucherFormPage
      voucherType="BankPayment"
      transactionLabel="Bank Payments"
      listPath={LIST_PATH}
      entryPath={ENTRY_PATH}
    />
  );
}
