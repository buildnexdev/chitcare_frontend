/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file settlement list page for the suit file settlements.
 */
import { Ban, Handshake } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  SETTLE_TYPE_OPTIONS,
  suitFileSettlementApi,
  type SuitFileSettlementRecord,
} from '../../services/suitFileSettlementService';

const ENTRY_PATH = '/transactions/suite-file/suite-file-settlement-entry';

/*
 * This function is used to define the SuitFileSettlementListPage type.
*/
export default function SuitFileSettlementListPage() {
  return (
    <TxnListPage<SuitFileSettlementRecord>
      classic
      defaultDateRange="all"
      icon={<Handshake size={18} />}
      title="Suit File Settlements"
      entityLabel="suit file settlement"
      entryPath={ENTRY_PATH}
      addLabel="New Settlement"
      showGroupFilter
      filters={[
        {
          key: 'settleType',
          label: 'Settle Type',
          type: 'select',
          options: SETTLE_TYPE_OPTIONS.map((option) => ({ value: option, label: option })),
          allLabel: 'All Types',
        },
      ]}
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo, filters }) =>
        suitFileSettlementApi.list({
          page,
          pageSize,
          branchId,
          groupId,
          dateFrom,
          dateTo,
          settleType: filters.settleType || undefined,
        })
      }
      rowKey={(row) => row.settlementId}
      columns={[
        { header: 'Settle Date', render: (row) => txnDate(row.settleDate) },
        { header: 'Suit File No', className: 'fw-semibold', render: (row) => row.suitFileNo || '—' },
        { header: 'Chit Ref', render: (row) => row.chitReference || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Settle Type', render: (row) => row.settleType || '—' },
        { header: 'Authorized By', render: (row) => row.authorizedBy || '—' },
        { header: 'Remarks', render: (row) => row.remarks || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.settleAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.settlementId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel Suit File Settlement',
            message: (row) =>
              `Cancel the settlement of ₹${txnMoney(row.settleAmount)} for suit file ${row.suitFileNo || '—'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileSettlementApi.remove(row.settlementId),
            success: (row) => `Settlement for suit file ${row.suitFileNo || '—'} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page settled{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.settleAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
