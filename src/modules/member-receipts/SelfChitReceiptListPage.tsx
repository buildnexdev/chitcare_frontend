/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit receipt list page for the member receipts.
 */
import MemberReceiptListPage from './MemberReceiptListPage';

/*
 * This function is used to define the SelfChitReceiptListPage type.
*/
export default function SelfChitReceiptListPage() {
  return <MemberReceiptListPage receiptType="SelfChit" />;
}
