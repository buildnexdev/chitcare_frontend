/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member removal list page for the member removals.
 */
import { Ban, UserMinus } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  memberRemovalApi,
  type MemberRemovalRecord,
} from '../../services/memberRemovalService';

const ENTRY_PATH = '/transactions/members/member-removal-entry';

/*
 * This function is used to define the MemberRemovalListPage type.
*/
export default function MemberRemovalListPage() {
  return (
    <TxnListPage<MemberRemovalRecord>
      classic
      icon={<UserMinus size={18} />}
      title="Member Removals"
      entityLabel="member removal"
      entryPath={ENTRY_PATH}
      addLabel="New Removal"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        memberRemovalApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.removalId}
      columns={[
        { header: 'Removal Date', render: (row) => txnDate(row.removalDate) },
        {
          header: 'Group',
          className: 'fw-semibold',
          render: (row) => row.groupCode || row.groupName || '—',
        },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Authorized By', render: (row) => row.authorizedBy || '—' },
        { header: 'Payment', render: (row) => (row.makePayment ? 'Yes' : 'No') },
        { header: 'Net Payable', className: 'is-num', render: (row) => txnMoney(row.netPayable) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.removalId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel Member Removal',
            message: (row) =>
              `Cancel the removal of ${row.subscriberName || 'this subscriber'} (ticket ${row.ticketNumber || '—'})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => memberRemovalApi.remove(row.removalId),
            success: (row) => `Removal of ${row.subscriberName || 'subscriber'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page net payable{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.netPayable || 0), 0))}</strong>
        </>
      )}
    />
  );
}
