/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the daily adj receipt list page for the member receipts.
 */
import MemberReceiptListPage from './MemberReceiptListPage';

/*
 * This function is used to define the DailyAdjReceiptListPage type.
*/
export default function DailyAdjReceiptListPage() {
  return <MemberReceiptListPage receiptType="DailyAdj" />;
}
