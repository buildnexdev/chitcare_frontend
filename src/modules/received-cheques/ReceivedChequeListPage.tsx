/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the received cheque list page for the received cheques.
 */
import { FileSearch, Landmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
  type TxnStatus,
} from '../../components/transactions/TxnListPage';
import {
  CHEQUE_STATUSES,
  receivedChequeApi,
  type ReceivedChequeListItem,
} from '../../services/receivedChequeService';

const ENTRY_PATH = '/transactions/members/received-cheques';

/*
 * This function is used to define the receivedChequeStatus type.
*/
const receivedChequeStatus = (status: string | null | undefined): TxnStatus => {
  const label = String(status ?? '').trim() || 'Pending';
  if (label === 'Honored') return { label, tone: 'active' };
  if (label === 'Stopped') return { label, tone: 'inactive' };
  return txnStatus(label);
};

/*
 * This function is used to define the ReceivedChequeListPage type.
*/
export default function ReceivedChequeListPage() {
  const navigate = useNavigate();

  return (
    <TxnListPage<ReceivedChequeListItem>
      classic
      icon={<Landmark size={18} />}
      title="Received Cheques"
      entityLabel="received cheque"
      entryPath={ENTRY_PATH}
      addLabel="Manage Cheque"
      filters={[
        {
          key: 'status',
          label: 'Cheque Status',
          type: 'select',
          allLabel: 'All Statuses',
          options: CHEQUE_STATUSES.map((status) => ({ value: status, label: status })),
        },
      ]}
      load={({ page, pageSize, branchId, dateFrom, dateTo, filters }) =>
        receivedChequeApi.list({
          page,
          pageSize,
          branchId,
          status: filters.status || undefined,
          dateFrom,
          dateTo,
        })
      }
      rowKey={(row) => `${row.branchId}:${row.chequeNumber}`}
      columns={[
        { header: 'Cheque No', className: 'fw-semibold', render: (row) => row.chequeNumber },
        { header: 'Cheque Date', render: (row) => txnDate(row.chequeDate) },
        {
          header: 'Bank / Place',
          render: (row) => [row.chequeBank, row.chequePlace].filter(Boolean).join(', ') || '—',
        },
        { header: 'Deposited', render: (row) => txnDate(row.depositedDate) },
        { header: 'Receipts', className: 'is-center', render: (row) => row.receiptCount },
        { header: 'Bank Charges', className: 'is-num', render: (row) => txnMoney(row.bankCharges) },
        { header: 'Amount', className: 'is-num fw-semibold', render: (row) => txnMoney(row.amount) },
      ]}
      statusOf={(row) => receivedChequeStatus(row.status)}
      isMuted={(row) => ['Cancelled', 'Returned', 'Stopped'].includes(row.status)}
      actions={[
        {
          key: 'manage',
          header: 'Manage',
          title: (row) => `Manage cheque ${row.chequeNumber}`,
          icon: <FileSearch size={14} />,
          tone: 'edit',
          onClick: (row) =>
            navigate(
              `${ENTRY_PATH}?branchId=${row.branchId}&chequeNumber=${encodeURIComponent(row.chequeNumber)}`
            ),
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
