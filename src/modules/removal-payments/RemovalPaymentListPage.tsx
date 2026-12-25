/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal payment list page for the removal payments.
 */
import { HandCoins, Printer, Ban } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  removalPaymentApi,
  type RemovalPaymentRecord,
} from '../../services/removalPaymentService';

const ENTRY_PATH = '/transactions/members/payments-to-member-removal-entry';

/*
 * This function is used to define the RemovalPaymentListPage type.
*/
export default function RemovalPaymentListPage() {
  return (
    <TxnListPage<RemovalPaymentRecord>
      classic
      icon={<HandCoins size={18} />}
      title="Payments to Member Removal"
      entityLabel="removal payment"
      entryPath={ENTRY_PATH}
      addLabel="New Payment"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        removalPaymentApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.paymentId}
      columns={[
        {
          header: 'Voucher',
          className: 'fw-semibold',
          render: (row) => [row.paymentSeries, row.paymentNo].filter(Boolean).join(' ') || '—',
        },
        { header: 'Date', render: (row) => txnDate(row.paymentDate) },
        {
          header: 'Chit Ref',
          render: (row) =>
            [row.groupCode || row.groupName, row.ticketNumber].filter(Boolean).join(' / ') || '—',
        },
        { header: 'Removed Member', render: (row) => row.cancelMember || '—' },
        { header: 'A/c Name', render: (row) => row.accountName || '—' },
        {
          header: 'Cheque',
          render: (row) =>
            row.chequeNumber
              ? `${row.chequeNumber}${row.chequeDate ? ` · ${txnDate(row.chequeDate)}` : ''}`
              : '—',
        },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.amount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.paymentId}/edit`}
      actions={[
        {
          key: 'print',
          header: 'Print',
          title: 'Print',
          icon: <Printer size={14} />,
          onClick: () => window.print(),
        },
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel Removal Payment',
            message: (row) =>
              `Cancel payment ${row.paymentSeries} ${row.paymentNo} of ₹${txnMoney(row.amount)} to ${row.cancelMember || 'this member'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => removalPaymentApi.remove(row.paymentId),
            success: (row) => `Payment ${row.paymentSeries} ${row.paymentNo} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page amount <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.amount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
