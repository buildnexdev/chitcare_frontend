/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file expense list page for the suit file expenses.
 */
import { Ban, Receipt } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  suitFileExpenseApi,
  type SuitFileExpenseRecord,
} from '../../services/suitFileExpenseService';

const ENTRY_PATH = '/transactions/suite-file/suite-file-expenses-entry';

/*
 * This function is used to define the SuitFileExpenseListPage type.
*/
export default function SuitFileExpenseListPage() {
  return (
    <TxnListPage<SuitFileExpenseRecord>
      classic
      defaultDateRange="all"
      icon={<Receipt size={18} />}
      title="Suit File Expenses"
      entityLabel="suit file expense"
      entryPath={ENTRY_PATH}
      addLabel="New Expense"
      load={({ page, pageSize, branchId, dateFrom, dateTo }) =>
        suitFileExpenseApi.list({ page, pageSize, branchId, dateFrom, dateTo })
      }
      rowKey={(row) => row.expenseId}
      columns={[
        {
          header: 'Doc No',
          className: 'fw-semibold',
          render: (row) => `${row.paymentSeries} ${row.paymentNo}`,
        },
        { header: 'Date', render: (row) => txnDate(row.expenseDate) },
        { header: 'Suit File No', render: (row) => row.suitFileNo || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Chit Ref', render: (row) => row.chitReference || '—' },
        { header: 'Advocate Fee', className: 'is-num', render: (row) => txnMoney(row.advocateFee) },
        { header: 'Court Fee', className: 'is-num', render: (row) => txnMoney(row.courtFee) },
        { header: 'Total', className: 'is-num', render: (row) => txnMoney(row.totalAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.expenseId}/edit`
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
            title: 'Cancel Suit File Expense',
            message: (row) =>
              `Cancel expense ${row.paymentSeries} ${row.paymentNo} of ₹${txnMoney(row.totalAmount)} for suit file ${row.suitFileNo || '—'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileExpenseApi.remove(row.expenseId),
            success: (row) => `Expense ${row.paymentSeries} ${row.paymentNo} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page total{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.totalAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
