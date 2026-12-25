/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission bill list page for the agent commission bills.
 */
import { Ban, Printer, ReceiptText } from 'lucide-react';
import { useEffect, useState } from 'react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  agentCommissionBillApi,
  type AgentCommissionAgentLookup,
  type AgentCommissionBillRecord,
} from '../../services/agentCommissionBillService';
import { branchApi } from '../../services/branchService';

const ENTRY_PATH = '/transactions/agents/agent-commission-bill-entry';

/*
 * This function is used to define the voucherLabel type.
*/
const voucherLabel = (row: AgentCommissionBillRecord) =>
  [row.voucherSeries, row.voucherNo].filter(Boolean).join(' ') || '—';

/*
 * This function is used to define the AgentCommissionBillListPage type.
*/
export default function AgentCommissionBillListPage() {
  const [agents, setAgents] = useState<AgentCommissionAgentLookup[]>([]);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) =>
        Promise.allSettled(
          result.data.map((branch) => agentCommissionBillApi.agentsLookup(branch.branchID, true))
        )
      )
      .then((results) => {
        const unique = new Map<number, AgentCommissionAgentLookup>();
        for (const result of results) {
          if (result.status !== 'fulfilled') continue;
          for (const agent of result.value) unique.set(agent.agentId, agent);
        }
        setAgents([...unique.values()].sort((a, b) => a.agentName.localeCompare(b.agentName)));
      })
      .catch(() => setAgents([]));
  }, []);

  return (
    <TxnListPage<AgentCommissionBillRecord>
      classic
      icon={<ReceiptText size={18} />}
      title="Agent Commission Bills"
      entityLabel="commission bill"
      entryPath={ENTRY_PATH}
      addLabel="New Commission Bill"
      defaultDateRange="all"
      filters={[
        {
          key: 'agentId',
          label: 'Agent',
          type: 'select',
          allLabel: 'All Agents',
          options: agents.map((agent) => ({
            value: String(agent.agentId),
            label: agent.agentCode ? `${agent.agentName} (${agent.agentCode})` : agent.agentName,
          })),
        },
        {
          key: 'status',
          label: 'Status',
          type: 'select',
          allLabel: 'Pending',
          options: [{ value: 'all', label: 'All' }],
        },
      ]}
      load={({ page, pageSize, branchId, dateFrom, dateTo, filters }) =>
        agentCommissionBillApi.list({
          page,
          pageSize,
          branchId,
          status: filters.status === 'all' ? undefined : 'Pending',
          dateFrom,
          dateTo,
          agentId: filters.agentId ? Number(filters.agentId) : undefined,
        })
      }
      rowKey={(row) => row.billId}
      columns={[
        { header: 'Voucher No', className: 'fw-semibold', render: voucherLabel },
        { header: 'Billing Date', render: (row) => txnDate(row.billingDate) },
        { header: 'Agent', render: (row) => row.agentName || '—' },
        {
          header: 'Business Period',
          render: (row) => `${txnDate(row.businessFrom)} – ${txnDate(row.businessTo)}`,
        },
        {
          header: 'Lines',
          className: 'is-center',
          render: (row) => (row.lines ?? []).filter((line) => line.selected).length,
        },
        { header: 'Bill Amount', className: 'is-num', render: (row) => txnMoney(row.totalBillAmount) },
        { header: 'TDS', className: 'is-num', render: (row) => txnMoney(row.tdsAmount) },
        { header: 'Net Amount', className: 'is-num', render: (row) => txnMoney(row.finalBillAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.billId}/edit`}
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
            title: 'Cancel Commission Bill',
            message: (row) =>
              `Cancel commission bill ${voucherLabel(row)} for ${row.agentName || 'this agent'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => agentCommissionBillApi.remove(row.billId),
            success: (row) => `Commission bill ${voucherLabel(row)} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page net amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.finalBillAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
