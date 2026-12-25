/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sub ref payment list page for the sub ref payments.
 */
import { HandCoins, Trash2 } from 'lucide-react';
import TxnListPage, { txnDate, txnMoney } from '../../components/transactions/TxnListPage';
import { subRefPaymentApi, type SubRefPaymentRecord } from '../../services/subRefPaymentService';

const ENTRY_PATH = '/transactions/members/payments-to-sub-ref-entry';

/*
 * This function is used to define the SubRefPaymentListPage type.
*/
export default function SubRefPaymentListPage() {
  return (
    <TxnListPage<SubRefPaymentRecord>
      classic
      icon={<HandCoins size={18} />}
      title="Payments to Sub.Ref. (Not Comm. Groups)"
      entityLabel="payment"
      entryPath={ENTRY_PATH}
      addLabel="New Payment"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        subRefPaymentApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.paymentId}
      columns={[
        {
          header: 'Group',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">{row.groupCode || '—'}</span>
              {row.groupName ? <span className="enr-stack-sub">{row.groupName}</span> : null}
            </div>
          ),
        },
        { header: 'Ticket', className: 'fw-semibold', render: (row) => row.ticketNumber || '—' },
        { header: 'Paid To', render: (row) => row.subscriberName || '—' },
        {
          header: 'Series & No',
          render: (row) => [row.paymentSeries, row.paymentNo].filter(Boolean).join(' ') || '—',
        },
        { header: 'Date', render: (row) => txnDate(row.paymentDate) },
        { header: 'A/c Name', render: (row) => row.accountName || '—' },
        {
          header: 'Cheque',
          render: (row) =>
            row.chequeNumber ? (
              <div className="enr-stack">
                <span className="enr-stack-title">{row.chequeNumber}</span>
                <span className="enr-stack-sub">{txnDate(row.chequeDate)}</span>
              </div>
            ) : (
              '—'
            ),
        },
        { header: 'Amount', className: 'is-num fw-semibold', render: (row) => txnMoney(row.amount) },
      ]}
      editPath={(row) => `${ENTRY_PATH}/${row.paymentId}/edit`}
      actions={[
        {
          key: 'delete',
          header: 'Delete',
          title: 'Delete',
          icon: <Trash2 size={14} />,
          tone: 'close',
          confirm: {
            title: 'Delete Payment',
            message: (row) =>
              `Delete the payment of ₹${txnMoney(row.amount)} to ${row.subscriberName || 'this member'}? It will no longer be shown.`,
            confirmLabel: 'Delete',
            run: (row) => subRefPaymentApi.remove(row.paymentId),
            success: (row) => `Payment to ${row.subscriberName || 'member'} deleted.`,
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
