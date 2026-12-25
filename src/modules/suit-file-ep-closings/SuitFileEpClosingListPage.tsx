/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep closing list page for the suit file ep closings.
 */
import { Ban, FolderCheck } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  suitFileEpClosingApi,
  type SuitFileEpClosingRecord,
} from '../../services/suitFileEpClosingService';

const ENTRY_PATH = '/transactions/suite-file/ep-closing-entry';

/*
 * This function is used to define the SuitFileEpClosingListPage type.
*/
export default function SuitFileEpClosingListPage() {
  return (
    <TxnListPage<SuitFileEpClosingRecord>
      classic
      defaultDateRange="all"
      icon={<FolderCheck size={18} />}
      title="E.P Closings"
      entityLabel="EP closing"
      entryPath={ENTRY_PATH}
      addLabel="New EP Closing"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        suitFileEpClosingApi.list({
          page,
          pageSize,
          branchId,
          chitGroupId: groupId,
          dateFrom,
          dateTo,
        })
      }
      rowKey={(row) => row.closingId}
      columns={[
        { header: 'Closing Date', render: (row) => txnDate(row.closingDate) },
        { header: 'EP No', className: 'fw-semibold', render: (row) => row.epNo || '—' },
        { header: 'SF No', render: (row) => row.suitFileNo || '—' },
        { header: 'Chit Ref', render: (row) => row.chitReference || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Sub. Seq. Filing', render: (row) => txnDate(row.subSeqFilingDate) },
        { header: 'EP Claim', className: 'is-num', render: (row) => txnMoney(row.epClaimAmount) },
        { header: 'Balance', className: 'is-num', render: (row) => txnMoney(row.balance) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.closingId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel EP Closing',
            message: (row) =>
              `Cancel the closing of EP ${row.epNo || '—'} (suit file ${row.suitFileNo || '—'})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileEpClosingApi.remove(row.closingId),
            success: (row) => `EP closing for EP ${row.epNo || '—'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page EP claim{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.epClaimAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
