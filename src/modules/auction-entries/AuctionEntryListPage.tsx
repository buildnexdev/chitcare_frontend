/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auction entry list page for the auction entries.
 */
import { Ban, Gavel } from 'lucide-react';
import TxnListPage, { txnDate, txnMoney } from '../../components/transactions/TxnListPage';
import { auctionEntryApi, type AuctionEntryRecord } from '../../services/auctionEntryService';

const ENTRY_PATH = '/transactions/members/auction-entry';

/*
 * This function is used to define the AuctionEntryListPage type.
*/
export default function AuctionEntryListPage() {
  return (
    <TxnListPage<AuctionEntryRecord>
      classic
      icon={<Gavel size={18} />}
      title="Auction Entries"
      entityLabel="auction"
      entryPath={ENTRY_PATH}
      addLabel="New Auction Entry"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        auctionEntryApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.auctionEntryId}
      columns={[
        {
          header: 'Inst No',
          className: 'is-center fw-semibold',
          render: (row) => row.installmentNo ?? row.auctionNo,
        },
        { header: 'Auction Date', render: (row) => txnDate(row.auctionDate) },
        { header: 'Due Date', render: (row) => txnDate(row.dueDate) },
        { header: 'Next Auction', render: (row) => txnDate(row.nextAuctionDate) },
        { header: 'Group', render: (row) => row.groupCode || row.groupName || '—' },
        { header: 'Tkt', render: (row) => row.ticketNumber || '—' },
        { header: 'Bidder', render: (row) => row.bidderName || row.prizedSubscriberName || '—' },
        { header: 'Bid Amount', className: 'is-num', render: (row) => txnMoney(row.bidAmount) },
        { header: 'Dividend', className: 'is-num', render: (row) => txnMoney(row.dividend) },
        { header: 'Net Inst.', className: 'is-num', render: (row) => txnMoney(row.netPayable) },
      ]}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.auctionEntryId}/edit`
      }
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel auction entry',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Auction Entry',
            message: (row) =>
              `Cancel auction ${row.auctionNo} of ${row.groupCode || 'this group'} (ticket ${row.ticketNumber || '—'})? It will no longer be listed.`,
            confirmLabel: 'Cancel Auction',
            run: (row) => auctionEntryApi.cancel(row.auctionEntryId),
            success: (row) => `Auction ${row.auctionNo} of ${row.groupCode || 'group'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page bid amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.bidAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
