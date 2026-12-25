/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep declaration list page for the suit file ep declarations.
 */
import { Ban, FileSignature } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  suitFileEpDeclarationApi,
  type SuitFileEpDeclarationRecord,
} from '../../services/suitFileEpDeclarationService';

const ENTRY_PATH = '/transactions/suite-file/ep-declaration-entry';

/*
 * This function is used to define the SuitFileEpDeclarationListPage type.
*/
export default function SuitFileEpDeclarationListPage() {
  return (
    <TxnListPage<SuitFileEpDeclarationRecord>
      classic
      icon={<FileSignature size={18} />}
      title="E.P Declarations"
      entityLabel="EP declaration"
      entryPath={ENTRY_PATH}
      addLabel="New EP Declaration"
      showGroupFilter
      defaultDateRange="all"
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        suitFileEpDeclarationApi.list({
          page,
          pageSize,
          branchId,
          chitGroupId: groupId,
          dateFrom,
          dateTo,
        })
      }
      rowKey={(row) => row.epId}
      columns={[
        { header: 'EP No', className: 'fw-semibold', render: (row) => row.epNo || '—' },
        { header: 'EP Date', render: (row) => txnDate(row.epDate) },
        { header: 'SF No', render: (row) => row.suitFileNo || '—' },
        { header: 'Chit Ref', render: (row) => row.chitReference || '—' },
        { header: 'Name', render: (row) => row.subscriberName || '—' },
        { header: 'EP Amount', className: 'is-num', render: (row) => txnMoney(row.totalAmt) },
        { header: 'EP Cost', className: 'is-num', render: (row) => txnMoney(row.epCost) },
        { header: 'Claim Amount', className: 'is-num', render: (row) => txnMoney(row.totalEpClaim) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.epId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel EP Declaration',
            message: (row) =>
              `Cancel EP ${row.epNo || '—'} for suit file ${row.suitFileNo || '—'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileEpDeclarationApi.remove(row.epId),
            success: (row) => `EP ${row.epNo || '—'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page claim amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.totalEpClaim || 0), 0))}</strong>
        </>
      )}
    />
  );
}
