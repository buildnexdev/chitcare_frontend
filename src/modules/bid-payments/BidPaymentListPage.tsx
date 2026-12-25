/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payment list page for the bid payments.
 */
import { HandCoins, Trash2 } from 'lucide-react';
import TxnListPage, { txnDate, txnMoney } from '../../components/transactions/TxnListPage';
import { bidPaymentApi, type BidPaymentRecord } from '../../services/bidPaymentService';

const ENTRY_PATH = '/transactions/members/bid-payment-entry';

/*
 * This function is used to define the BidPaymentListPage type.
*/
export default function BidPaymentListPage() {
  return (
    <TxnListPage<BidPaymentRecord>
      classic
      icon={<HandCoins size={18} />}
      title="Bid Payments"
      entityLabel="bid payment"
      entryPath={ENTRY_PATH}
      addLabel="New Bid Payment"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        bidPaymentApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.paymentId}
      columns={[
        {
          header: 'Series & No',
          className: 'fw-semibold',
          render: (row) => `${row.paymentSeries} ${row.paymentNo}`,
        },
        { header: 'Date', render: (row) => txnDate(row.paymentDate) },
        {
          header: 'Chit Ref.',
          render: (row) =>
            [row.groupCode || row.groupName, row.ticketNumber].filter(Boolean).join(' / ') || '—',
        },
        { header: 'Paid To', render: (row) => row.paidTo || '—' },
        { header: 'A/c Name', render: (row) => row.accountName || '—' },
        { header: 'Chq. No', render: (row) => row.chequeNumber || '—' },
        { header: 'Adj To', render: (row) => row.adjTo || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.amount) },
      ]}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.paymentId}/edit`
      }
      actions={[
        {
          key: 'delete',
          header: 'Delete',
          title: 'Delete',
          icon: <Trash2 size={14} />,
          tone: 'close',
          confirm: {
            title: 'Delete Bid Payment',
            message: (row) =>
              `Delete bid payment ${row.paymentSeries} ${row.paymentNo} to ${row.paidTo || 'this subscriber'}? It will no longer be shown.`,
            confirmLabel: 'Delete',
            run: (row) => bidPaymentApi.remove(row.paymentId),
            success: (row) => `Bid payment ${row.paymentSeries} ${row.paymentNo} deleted.`,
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
