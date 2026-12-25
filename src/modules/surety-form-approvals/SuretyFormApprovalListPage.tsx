/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form approval list page for the surety form approvals.
 */
import { Ban, ShieldCheck } from 'lucide-react';
import TxnListPage, { txnDate, txnStatus } from '../../components/transactions/TxnListPage';
import {
  suretyFormApprovalApi,
  type SuretyFormApprovalRecord,
} from '../../services/suretyFormApprovalService';

const ENTRY_PATH = '/transactions/guarantors/surety-forms-approval-entry';

/*
 * This function is used to define the SuretyFormApprovalListPage type.
*/
export default function SuretyFormApprovalListPage() {
  return (
    <TxnListPage<SuretyFormApprovalRecord>
      classic
      icon={<ShieldCheck size={18} />}
      title="Surety Form Approvals"
      entityLabel="surety form approval"
      entryPath={ENTRY_PATH}
      addLabel="New Approval"
      showGroupFilter
      showDateRange={false}
      load={({ page, pageSize, branchId, groupId }) =>
        suretyFormApprovalApi.list({ page, pageSize, branchId, groupId })
      }
      rowKey={(row) => row.approvalId}
      columns={[
        { header: 'Approval Date', render: (row) => txnDate(row.approvalDate) },
        { header: 'Submission Date', render: (row) => txnDate(row.submissionDate) },
        {
          header: 'Group',
          className: 'fw-semibold',
          render: (row) => row.groupCode || row.groupName || '—',
        },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Prized Subscriber', render: (row) => row.prizedSubscriber || '—' },
        { header: 'Guarantors', className: 'is-center', render: (row) => row.guarantorCount },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.approvalId}/edit`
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
            title: 'Cancel Surety Form Approval',
            message: (row) =>
              `Cancel the surety form approval for ${row.prizedSubscriber || 'this subscriber'} (ticket ${row.ticketNumber || '—'})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suretyFormApprovalApi.remove(row.approvalId),
            success: (row) =>
              `Surety form approval for ${row.prizedSubscriber || 'subscriber'} cancelled.`,
          },
        },
      ]}
    />
  );
}
