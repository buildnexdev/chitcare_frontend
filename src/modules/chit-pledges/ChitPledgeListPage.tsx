/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit pledge list page for the chit pledges.
 */
import { Ban, HandCoins } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import { chitPledgeApi, type ChitPledgeRecord } from '../../services/chitPledgeService';

const ENTRY_PATH = '/transactions/guarantors/chit-pledge-information-entry';

/*
 * This function is used to define the pledgeTotal type.
*/
const pledgeTotal = (row: ChitPledgeRecord) =>
  (row.lines ?? []).reduce((sum, line) => sum + Number(line.pledgeValue || 0), 0);

/*
 * This function is used to define the ChitPledgeListPage type.
*/
export default function ChitPledgeListPage() {
  return (
    <TxnListPage<ChitPledgeRecord>
      classic
      icon={<HandCoins size={18} />}
      title="Chit Pledge Information"
      entityLabel="chit pledge"
      entryPath={ENTRY_PATH}
      addLabel="New Pledge"
      showGroupFilter
      showDateRange={false}
      load={({ page, pageSize, branchId, groupId }) =>
        chitPledgeApi.list({ page, pageSize, branchId, groupId })
      }
      rowKey={(row) => row.pledgeId}
      columns={[
        { header: 'Pledge Date', render: (row) => txnDate(row.pledgeDate) },
        {
          header: 'Group',
          className: 'fw-semibold',
          render: (row) => row.groupCode || row.groupName || '—',
        },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Pledge Type', render: (row) => row.pledgeType || 'Chit' },
        { header: 'Pledges', className: 'is-center', render: (row) => row.lineCount },
        { header: 'Pledge Value', className: 'is-num', render: (row) => txnMoney(pledgeTotal(row)) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.pledgeId}/edit`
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
            title: 'Cancel Chit Pledge',
            message: (row) =>
              `Cancel the chit pledge of ${row.subscriberName || 'this subscriber'} (ticket ${row.ticketNumber || '—'})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => chitPledgeApi.remove(row.pledgeId),
            success: (row) => `Chit pledge of ${row.subscriberName || 'subscriber'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page pledge value{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + pledgeTotal(row), 0))}</strong>
        </>
      )}
    />
  );
}
