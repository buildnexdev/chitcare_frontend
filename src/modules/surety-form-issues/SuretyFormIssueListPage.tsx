/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form issue list page for the surety form issues.
 */
import { Ban, FileSignature } from 'lucide-react';
import TxnListPage, { txnDate, txnStatus } from '../../components/transactions/TxnListPage';
import {
  suretyFormIssueApi,
  type SuretyFormIssueRecord,
} from '../../services/suretyFormIssueService';

const ENTRY_PATH = '/transactions/guarantors/surety-forms-issue-entry';

/*
 * This function is used to define the guarantorNames type.
*/
const guarantorNames = (row: SuretyFormIssueRecord) =>
  (row.guarantors ?? []).map((line) => line.guarantorName).filter(Boolean).join(', ');

/*
 * This function is used to define the SuretyFormIssueListPage type.
*/
export default function SuretyFormIssueListPage() {
  return (
    <TxnListPage<SuretyFormIssueRecord>
      classic
      icon={<FileSignature size={18} />}
      title="Surety Forms Issue Entry List"
      entityLabel="surety form issue"
      entryPath={ENTRY_PATH}
      addLabel="New Issue"
      showGroupFilter
      showDateRange={false}
      load={({ page, pageSize, branchId, groupId }) =>
        suretyFormIssueApi.list({ page, pageSize, branchId, groupId })
      }
      rowKey={(row) => row.issueId}
      columns={[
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
              {row.guarantorCount ? (
                <span className="text-muted">
                  {' '}
                  · {(row.guarantors ?? []).filter((line) => line.verifiedDate).length} verified
                </span>
              ) : null}
            </span>
          ),
        },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => (row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.issueId}/edit`)}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Surety Form Issue',
            message: (row) =>
              `Cancel the surety form issue for ${row.prizedSubscriber || 'this subscriber'} (ticket ${row.ticketNumber || '—'})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suretyFormIssueApi.remove(row.issueId),
            success: (row) =>
              `Surety form issue for ${row.prizedSubscriber || `ticket ${row.ticketNumber || '—'}`} cancelled.`,
          },
        },
      ]}
    />
  );
}
