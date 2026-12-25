/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file decree list page for the suit file decrees.
 */
import { Ban, Gavel } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import { suitFileDecreeApi, type SuitFileDecreeRecord } from '../../services/suitFileDecreeService';

const ENTRY_PATH = '/transactions/suite-file/decree-details-entry';

/*
 * This function is used to define the SuitFileDecreeListPage type.
*/
export default function SuitFileDecreeListPage() {
  return (
    <TxnListPage<SuitFileDecreeRecord>
      classic
      icon={<Gavel size={18} />}
      title="Decree Details"
      entityLabel="decree"
      entryPath={ENTRY_PATH}
      addLabel="New Decree"
      showGroupFilter
      defaultDateRange="all"
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        suitFileDecreeApi.list({
          page,
          pageSize,
          branchId,
          chitGroupId: groupId,
          dateFrom,
          dateTo,
        })
      }
      rowKey={(row) => row.decreeId}
      columns={[
        { header: 'Decree Date', render: (row) => txnDate(row.decreeDate) },
        { header: 'SF No', className: 'fw-semibold', render: (row) => row.suitFileNo || '—' },
        { header: 'Chit Ref', render: (row) => row.chitReference || '—' },
        { header: 'Name', render: (row) => row.subscriberName || '—' },
        { header: 'Principal', className: 'is-num', render: (row) => txnMoney(row.principalAmount) },
        { header: 'Decree Amount', className: 'is-num', render: (row) => txnMoney(row.decreeAmount) },
        { header: 'Decree Cost', className: 'is-num', render: (row) => txnMoney(row.decreeCost) },
        { header: 'Claim Amount', className: 'is-num', render: (row) => txnMoney(row.claimAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.decreeId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel Decree',
            message: (row) =>
              `Cancel the decree for suit file ${row.suitFileNo || '—'}${
                row.subscriberName ? ` (${row.subscriberName})` : ''
              }? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileDecreeApi.remove(row.decreeId),
            success: (row) => `Decree for suit file ${row.suitFileNo || '—'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page claim amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.claimAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
