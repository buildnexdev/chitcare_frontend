/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the reallotment list page for the reallotments.
 */
import { Repeat, Ban } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import { reallotmentApi, type ReallotmentRecord } from '../../services/reallotmentService';

const ENTRY_PATH = '/transactions/members/re-allotment-entry';

/*
 * This function is used to define the ReallotmentListPage type.
*/
export default function ReallotmentListPage() {
  return (
    <TxnListPage<ReallotmentRecord>
      classic
      icon={<Repeat size={18} />}
      title="Re-Allotment Entries"
      entityLabel="re-allotment"
      entryPath={ENTRY_PATH}
      addLabel="New Re-Allotment"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        reallotmentApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.reallotmentId}
      columns={[
        { header: 'Date', render: (row) => txnDate(row.reallotmentDate) },
        { header: 'Group', className: 'fw-semibold', render: (row) => row.groupCode || row.groupName || '—' },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Removed On', render: (row) => txnDate(row.removedDate) },
        { header: 'Authorized By', render: (row) => row.authorizedBy || '—' },
        { header: 'Net Payable', className: 'is-num', render: (row) => txnMoney(row.netPayable) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.reallotmentId}/edit`
      }
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Re-Allotment',
            message: (row) =>
              `Cancel the re-allotment of ticket ${row.ticketNumber ?? ''} (${row.subscriberName})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => reallotmentApi.remove(row.reallotmentId),
            success: (row) => `Re-allotment for ${row.subscriberName} cancelled.`,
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
