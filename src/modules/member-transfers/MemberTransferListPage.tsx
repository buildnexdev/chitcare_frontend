/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member transfer list page for the member transfers.
 */
import { ArrowLeftRight, Ban } from 'lucide-react';
import TxnListPage, { txnDate, txnStatus } from '../../components/transactions/TxnListPage';
import {
  memberTransferApi,
  type MemberTransferRecord,
} from '../../services/memberTransferService';

const ENTRY_PATH = '/transactions/members/member-transfer-entry';

/*
 * This function is used to define the MemberTransferListPage type.
*/
export default function MemberTransferListPage() {
  return (
    <TxnListPage<MemberTransferRecord>
      classic
      icon={<ArrowLeftRight size={18} />}
      title="Member Transfers"
      entityLabel="member transfer"
      entryPath={ENTRY_PATH}
      addLabel="New Transfer"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        memberTransferApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.transferId}
      columns={[
        { header: 'Transfer Date', render: (row) => txnDate(row.transferDate) },
        {
          header: 'Group',
          className: 'fw-semibold',
          render: (row) => row.groupCode || row.groupName || '—',
        },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Transferor', render: (row) => row.transferorName || '—' },
        { header: 'Transferee', render: (row) => row.transfereeName || '—' },
        { header: 'Authorized By', render: (row) => row.authorizedBy || '—' },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.transferId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel Member Transfer',
            message: (row) =>
              `Cancel the transfer of ticket ${row.ticketNumber || '—'} from ${row.transferorName || '—'} to ${row.transfereeName || '—'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => memberTransferApi.remove(row.transferId),
            success: (row) => `Transfer of ticket ${row.ticketNumber || ''} cancelled.`,
          },
        },
      ]}
    />
  );
}
