import { HandCoins, Printer, Ban } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import { bidAdvanceApi, type BidAdvanceRecord } from '../../services/bidAdvanceService';

const ENTRY_PATH = '/transactions/members/bid-advance-entry';

const chitRef = (row: BidAdvanceRecord) =>
  [row.groupCode || row.groupName, row.ticketNumber].filter(Boolean).join(' / ') || '—';

const voucherNo = (row: BidAdvanceRecord) =>
  [row.paymentSeries, row.paymentNo].filter(Boolean).join(' ') || '—';

export default function BidAdvanceListPage() {
  return (
    <TxnListPage<BidAdvanceRecord>
      icon={<HandCoins size={18} />}
      title="Bid Advances"
      entityLabel="bid advance"
      entryPath={ENTRY_PATH}
      addLabel="New Bid Advance"
      load={({ page, pageSize, branchId, dateFrom, dateTo }) =>
        bidAdvanceApi.list({ page, pageSize, branchId, dateFrom, dateTo })
      }
      rowKey={(row) => row.advanceId}
      columns={[
        { header: 'Series & No', className: 'fw-semibold', render: voucherNo },
        { header: 'Date', render: (row) => txnDate(row.paymentDate) },
        { header: 'Chit Ref', render: chitRef },
        { header: 'Paid To', render: (row) => row.paidTo || '—' },
        { header: 'Type', render: (row) => (row.advanceType === 'Loan' ? 'Loan' : 'Bid Advance') },
        { header: 'A/c Name', render: (row) => row.accountName || '—' },
        { header: 'Chq. No', render: (row) => row.chequeNumber || '—' },
        { header: 'Adj To', render: (row) => row.adjTo || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.amount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.advanceId}/edit`}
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
            title: 'Cancel Bid Advance',
            message: (row) =>
              `Cancel bid advance ${voucherNo(row)} for ${row.paidTo || chitRef(row)}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => bidAdvanceApi.remove(row.advanceId),
            success: (row) => `Bid advance ${voucherNo(row)} cancelled.`,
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
