/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the credit balance return list page for the credit balance returns.
 */
import { Printer, Ban, Undo2 } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  creditBalanceReturnApi,
  type CreditBalanceReturnRecord,
} from '../../services/creditBalanceReturnService';

const ENTRY_PATH = '/transactions/members/credit-balance-return-entry';

/*
 * This function is used to define the chitRef type.
*/
const chitRef = (row: CreditBalanceReturnRecord) =>
  [row.groupCode || row.groupName, row.ticketNumber].filter(Boolean).join(' / ') || '—';

/*
 * This function is used to define the voucherNo type.
*/
const voucherNo = (row: CreditBalanceReturnRecord) =>
  [row.paymentSeries, row.paymentNo].filter(Boolean).join(' ') || '—';

/*
 * This function is used to define the CreditBalanceReturnListPage type.
*/
export default function CreditBalanceReturnListPage() {
  return (
    <TxnListPage<CreditBalanceReturnRecord>
      classic
      icon={<Undo2 size={18} />}
      title="Credit Balance Returns"
      entityLabel="credit balance return"
      entryPath={ENTRY_PATH}
      addLabel="New Credit Balance Return"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        creditBalanceReturnApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.returnId}
      columns={[
        { header: 'Series & No', className: 'fw-semibold', render: voucherNo },
        { header: 'Date', render: (row) => txnDate(row.paymentDate) },
        { header: 'Chit Ref', render: chitRef },
        { header: 'Paid To', render: (row) => row.paidTo || '—' },
        { header: 'A/c Name', render: (row) => row.accountName || '—' },
        { header: 'Chq. No', render: (row) => row.chequeNumber || '—' },
        { header: 'Adj To', render: (row) => row.adjTo || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.amount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.returnId}/edit`}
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
            title: 'Cancel Credit Balance Return',
            message: (row) =>
              `Cancel credit balance return ${voucherNo(row)} for ${row.paidTo || chitRef(row)}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => creditBalanceReturnApi.remove(row.returnId),
            success: (row) => `Credit balance return ${voucherNo(row)} cancelled.`,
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
