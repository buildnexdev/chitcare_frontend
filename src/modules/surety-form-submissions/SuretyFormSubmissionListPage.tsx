/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form submission list page for the surety form submissions.
 */
import { Ban, FileCheck2 } from 'lucide-react';
import TxnListPage, { txnDate, txnStatus } from '../../components/transactions/TxnListPage';
import {
  suretyFormSubmissionApi,
  type SuretyFormSubmissionRecord,
} from '../../services/suretyFormSubmissionService';

const ENTRY_PATH = '/transactions/guarantors/surety-forms-submission-entry';

/*
 * This function is used to define the guarantorNames type.
*/
const guarantorNames = (row: SuretyFormSubmissionRecord) =>
  (row.guarantors ?? []).map((line) => line.guarantorName).filter(Boolean).join(', ');

/*
 * This function is used to define the SuretyFormSubmissionListPage type.
*/
export default function SuretyFormSubmissionListPage() {
  return (
    <TxnListPage<SuretyFormSubmissionRecord>
      classic
      icon={<FileCheck2 size={18} />}
      title="Surety Forms Submission Entry List"
      entityLabel="surety form submission"
      entryPath={ENTRY_PATH}
      addLabel="New Submission"
      showGroupFilter
      showDateRange={false}
      load={({ page, pageSize, branchId, groupId }) =>
        suretyFormSubmissionApi.list({ page, pageSize, branchId, groupId })
      }
      rowKey={(row) => row.submissionId}
      columns={[
        { header: 'Submission Date', render: (row) => txnDate(row.submissionDate) },
        { header: 'Issue Date', render: (row) => txnDate(row.issueDate) },
        {
          header: 'Group',
          className: 'fw-semibold',
          render: (row) => row.groupCode || row.groupName || '—',
        },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Prized Subscriber', render: (row) => row.prizedSubscriber || '—' },
        {
          header: 'Guarantors',
          render: (row) => (
            <span title={guarantorNames(row) || undefined}>
              <strong>{row.guarantorCount}</strong>
            </span>
          ),
        },
        {
          header: 'Approval Date',
          render: (row) =>
            row.approvalDate ? txnDate(row.approvalDate) : <span className="text-muted">Pending</span>,
        },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.submissionId}/edit`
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
            title: 'Cancel Surety Form Submission',
            message: (row) =>
              `Cancel the surety form submission for ${row.prizedSubscriber || 'this subscriber'} (ticket ${row.ticketNumber || '—'})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suretyFormSubmissionApi.remove(row.submissionId),
            success: (row) =>
              `Surety form submission for ${row.prizedSubscriber || `ticket ${row.ticketNumber || '—'}`} cancelled.`,
          },
        },
      ]}
    />
  );
}
