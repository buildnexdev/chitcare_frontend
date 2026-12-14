/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the daily receipt form page for the member receipts.
 */
import MemberReceiptFormPage from './MemberReceiptFormPage';

/*
 * This function is used to define the DailyReceiptFormPage type.
*/
export default function DailyReceiptFormPage() {
  return <MemberReceiptFormPage receiptType="Daily" />;
}
