/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the penalty list page for the penalties.
 */
import { Bell, Gavel, Ban } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import { penaltyApi, type PenaltyRecord } from '../../services/penaltyService';

const ENTRY_PATH = '/transactions/members/penalties-entry';

/*
 * This function is used to define the showNotice type.
*/
const showNotice = (row: PenaltyRecord) => {
  const lines = [
    `Penalty Notice`,
    `Date: ${txnDate(row.transactionDate)}`,
    `Series/No: ${row.paymentSeries} ${row.paymentNo}`,
    `Subscriber: ${row.memberName}`,
    `Group/Ticket: ${[row.groupCode || row.groupName, row.ticketNumber].filter(Boolean).join(' ')}`,
    `Type: ${row.transactionType}`,
    `Amount: ${txnMoney(row.totalAmount)}`,
  ];
  window.alert(lines.join('\n'));
};

/*
 * This function is used to define the PenaltyListPage type.
*/
export default function PenaltyListPage() {
  return (
    <TxnListPage<PenaltyRecord>
      classic
      icon={<Gavel size={18} />}
      title="Penalties Entries"
      entityLabel="penalty"
      entryPath={ENTRY_PATH}
      addLabel="New Penalty"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        penaltyApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.penaltyId}
      columns={[
        { header: 'Date', render: (row) => txnDate(row.transactionDate) },
        {
          header: 'Tr. No',
          className: 'fw-semibold',
          render: (row) => `${row.paymentSeries} ${row.paymentNo}`,
        },
        { header: 'Tr. Type', render: (row) => row.transactionType || '—' },
        { header: 'Group', render: (row) => row.groupCode || row.groupName || '—' },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Subscriber', render: (row) => row.memberName || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.totalAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => (row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.penaltyId}/edit`)}
      actions={[
        {
          key: 'notice',
          header: 'Notice',
          title: 'Show penalty notice',
          icon: <Bell size={14} />,
          onClick: showNotice,
        },
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Penalty',
            message: (row) =>
              `Cancel penalty ${row.paymentSeries} ${row.paymentNo} for ${row.memberName}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => penaltyApi.remove(row.penaltyId),
            success: (row) => `Penalty ${row.paymentSeries} ${row.paymentNo} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.totalAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
