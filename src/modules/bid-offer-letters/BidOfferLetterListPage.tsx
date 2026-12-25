/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid offer letter list page for the bid offer letters.
 */
import { Ban, Mail } from 'lucide-react';
import TxnListPage, { txnDate, txnMoney } from '../../components/transactions/TxnListPage';
import {
  bidOfferLetterApi,
  type BidOfferLetterRecord,
} from '../../services/bidOfferLetterService';

const ENTRY_PATH = '/transactions/members/bid-offer-letter-entry';

/*
 * This function is used to define the BidOfferLetterListPage type.
*/
export default function BidOfferLetterListPage() {
  return (
    <TxnListPage<BidOfferLetterRecord>
      classic
      icon={<Mail size={18} />}
      title="Bid Offer Letters"
      entityLabel="bid offer letter"
      entryPath={ENTRY_PATH}
      addLabel="New Bid Offer Letter"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        bidOfferLetterApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.bidOfferId}
      columns={[
        { header: 'Received On', render: (row) => txnDate(row.receivedDate) },
        {
          header: 'Group',
          className: 'fw-semibold',
          render: (row) => row.groupCode || row.groupName || '—',
        },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        {
          header: 'Auctions',
          className: 'is-center',
          render: (row) =>
            row.auctionsFrom === row.auctionsTo
              ? row.auctionsFrom
              : `${row.auctionsFrom} – ${row.auctionsTo}`,
        },
        { header: 'Presence', render: (row) => row.participantPresence || '—' },
        {
          header: 'Proxy Name',
          render: (row) =>
            row.participantPresence === 'Proxy' ? row.participantName || '—' : '—',
        },
        { header: 'Offer Amount', className: 'is-num', render: (row) => txnMoney(row.bidOfferAmount) },
      ]}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.bidOfferId}/edit`
      }
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel bid offer letter',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Bid Offer Letter',
            message: (row) =>
              `Cancel the bid offer letter of ${row.subscriberName || 'this subscriber'} (ticket ${row.ticketNumber || '—'})? It will no longer be listed.`,
            confirmLabel: 'Cancel Letter',
            run: (row) => bidOfferLetterApi.cancel(row.bidOfferId),
            success: (row) => `Bid offer letter of ${row.subscriberName || 'subscriber'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page offer amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.bidOfferAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
