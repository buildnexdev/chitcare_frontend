/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bad debit declaration list page for the bad debit declarations.
 */
import { ShieldAlert, Ban } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  badDebitDeclarationApi,
  type BadDebitDeclarationRecord,
} from '../../services/badDebitDeclarationService';

const ENTRY_PATH = '/transactions/members/bad-debit-declaration-entry';

/*
 * This function is used to define the chitRef type.
*/
const chitRef = (row: BadDebitDeclarationRecord) =>
  [row.groupCode || row.groupName, row.ticketNumber].filter(Boolean).join(' / ') || '—';

/*
 * This function is used to define the BadDebitDeclarationListPage type.
*/
export default function BadDebitDeclarationListPage() {
  return (
    <TxnListPage<BadDebitDeclarationRecord>
      classic
      icon={<ShieldAlert size={18} />}
      title="Bad Debtor Declarations"
      entityLabel="bad debtor declaration"
      entryPath={ENTRY_PATH}
      addLabel="Declare Bad Debtor"
      showGroupFilter
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo }) =>
        badDebitDeclarationApi.list({ page, pageSize, branchId, groupId, dateFrom, dateTo })
      }
      rowKey={(row) => row.declarationId}
      columns={[
        { header: 'Chit Ref', className: 'fw-semibold', render: chitRef },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Declared On', render: (row) => txnDate(row.declareDate) },
        { header: 'Paid Up To', render: (row) => row.paidUpTo || '—' },
        { header: 'Authorized By', render: (row) => row.authorizedBy || '—' },
        { header: 'Payment', render: (row) => (row.makePayment ? 'Yes' : 'No') },
        { header: 'Net Payable', className: 'is-num', render: (row) => txnMoney(row.netPayable) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.declarationId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel Bad Debtor Declaration',
            message: (row) =>
              `Cancel the bad debtor declaration for ${row.subscriberName || 'this subscriber'} (${chitRef(row)})? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => badDebitDeclarationApi.remove(row.declarationId),
            success: (row) => `Declaration for ${row.subscriberName || chitRef(row)} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page net payable{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.netPayable || 0), 0))}</strong>
        </>
      )}
    />
  );
}
