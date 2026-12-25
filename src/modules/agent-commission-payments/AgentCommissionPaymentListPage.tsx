/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission payment list page for the agent commission payments.
 */
import { Ban, Printer, Wallet } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  agentCommissionPaymentApi,
  type AgentCommissionPaymentRecord,
} from '../../services/agentCommissionPaymentService';

const ENTRY_PATH = '/transactions/agents/agent-commission-payment-entry';

/*
 * This function is used to define the voucherNo type.
*/
const voucherNo = (row: AgentCommissionPaymentRecord) =>
  [row.paymentSeries, row.paymentNo].filter(Boolean).join(' ') || '—';

/*
 * This function is used to define the billRef type.
*/
const billRef = (row: AgentCommissionPaymentRecord) =>
  row.billNo ? [row.billSeries, row.billNo].filter(Boolean).join(' ') : '—';

/*
 * This function is used to define the AgentCommissionPaymentListPage type.
*/
export default function AgentCommissionPaymentListPage() {
  return (
    <TxnListPage<AgentCommissionPaymentRecord>
      classic
      icon={<Wallet size={18} />}
      title="Agent Commission Payments"
      entityLabel="commission payment"
      entryPath={ENTRY_PATH}
      addLabel="New Commission Payment"
      load={({ page, pageSize, branchId, dateFrom, dateTo }) =>
        agentCommissionPaymentApi.list({ page, pageSize, branchId, dateFrom, dateTo })
      }
      rowKey={(row) => row.paymentId}
      columns={[
        { header: 'Series & No', className: 'fw-semibold', render: voucherNo },
        { header: 'Date', render: (row) => txnDate(row.paymentDate) },
        { header: 'Agent', render: (row) => row.agentName || '—' },
        { header: 'Bill Ref', render: billRef },
        { header: 'A/c Name', render: (row) => row.accountName || '—' },
        { header: 'Chq. No', render: (row) => row.chequeNumber || '—' },
        { header: 'Chq. Date', render: (row) => txnDate(row.chequeDate) },
        { header: 'TDS', className: 'is-num', render: (row) => txnMoney(row.tdsDeduction) },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.amount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.paymentId}/edit`
      }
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
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Commission Payment',
            message: (row) =>
              `Cancel commission payment ${voucherNo(row)} to ${row.agentName || 'this agent'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => agentCommissionPaymentApi.remove(row.paymentId),
            success: (row) => `Commission payment ${voucherNo(row)} cancelled.`,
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
