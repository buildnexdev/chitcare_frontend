/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the issued cheque list page for the issued cheques.
 */
import { Banknote, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  ISSUED_CHEQUE_STATUSES,
  issuedChequeApi,
  type IssuedChequeRecord,
} from '../../services/issuedChequeService';

const ENTRY_PATH = '/transactions/members/issued-cheques';

/*
 * This function is used to define the IssuedChequeListPage type.
*/
export default function IssuedChequeListPage() {
  const [bankAccounts, setBankAccounts] = useState<AccountListRecord[]>([]);

  useEffect(() => {
    void accountApi
      .list({ page: 1, pageSize: 500, status: 'Active' })
      .then((result) =>
        setBankAccounts(
          result.data.filter(
            (account) => account.isBankAccount || /bank/i.test(account.accountName)
          )
        )
      )
      .catch(() => setBankAccounts([]));
  }, []);

  return (
    <TxnListPage<IssuedChequeRecord>
      classic
      icon={<Banknote size={18} />}
      title="Issued Cheques"
      entityLabel="issued cheque"
      entryPath={ENTRY_PATH}
      addLabel="Issue Cheque"
      filters={[
        {
          key: 'bankAccountId',
          label: 'Bank A/C',
          type: 'select',
          allLabel: 'All Accounts',
          options: bankAccounts.map((account) => ({
            value: String(account.accountId),
            label: account.accountName,
          })),
        },
        {
          key: 'bankName',
          label: 'Bank Name',
          type: 'text',
          suggestions: bankAccounts.map((account) => account.accountName),
        },
        { key: 'placeName', label: 'Place', type: 'text' },
        { key: 'subscriber', label: 'Subscriber', type: 'text' },
        {
          key: 'chequeStatus',
          label: 'Cheque Status',
          type: 'select',
          allLabel: 'All Statuses',
          options: ISSUED_CHEQUE_STATUSES.map((status) => ({ value: status, label: status })),
        },
      ]}
      load={({ page, pageSize, branchId, dateFrom, dateTo, filters }) =>
        issuedChequeApi.list({
          page,
          pageSize,
          branchId,
          bankAccountId: filters.bankAccountId ? Number(filters.bankAccountId) : undefined,
          bankName: filters.bankName || undefined,
          placeName: filters.placeName || undefined,
          subscriber: filters.subscriber || undefined,
          chequeStatus: filters.chequeStatus || undefined,
          dateFrom,
          dateTo,
        })
      }
      rowKey={(row) => row.issuedChequeId}
      columns={[
        { header: 'Chq. Number', className: 'fw-semibold', render: (row) => row.chequeNumber },
        { header: 'Dated', render: (row) => txnDate(row.chequeDate) },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Chit No', render: (row) => row.ticketNumber || '—' },
        { header: 'A/c Name', render: (row) => row.bankAccountName || '—' },
        { header: 'Bank / Place', render: (row) => [row.bankName, row.placeName].filter(Boolean).join(', ') || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.amount) },
      ]}
      statusOf={(row) => txnStatus(row.chequeStatus)}
      editPath={(row) => `${ENTRY_PATH}/${row.issuedChequeId}/edit`}
      actions={[
        {
          key: 'delete',
          header: 'Delete',
          title: 'Delete',
          icon: <Trash2 size={14} />,
          tone: 'close',
          confirm: {
            title: 'Delete Issued Cheque',
            message: (row) => `Delete cheque ${row.chequeNumber}? It will no longer be shown.`,
            confirmLabel: 'Delete',
            run: (row) => issuedChequeApi.remove(row.issuedChequeId),
            success: (row) => `Cheque ${row.chequeNumber} deleted.`,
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
