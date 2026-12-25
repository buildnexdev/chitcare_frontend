/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account voucher list page for the account vouchers.
 */
import { Ban, BookOpen, Landmark, Printer, Wallet } from 'lucide-react';
import { useChitReceiptModal } from '../../components/receipts/ChitReceiptModal';
import { loadReceiptCompany, slipFromVoucher } from '../../components/receipts/chitReceiptModel';
import TxnListPage, { txnDate, txnMoney } from '../../components/transactions/TxnListPage';
import {
  accountVoucherApi,
  type AccountVoucherRecord,
  type AccountVoucherType,
} from '../../services/accountVoucherService';

/*
 * This function is used to define the AccountVoucherListPageProps type.
*/
export type AccountVoucherListPageProps = {
  voucherType: AccountVoucherType;
  transactionLabel: string;
  listPath: string;
  entryPath: string;
};

/*
 * This function is used to define the formatDateTime type.
*/
const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '—';
  const text = String(value).replace('T', ' ').slice(0, 16);
  const [date, time] = text.split(' ');
  if (!date) return '—';
  const displayDate = date.split('-').reverse().join('/');
  return time ? `${displayDate} ${time}` : displayDate;
};

/*
 * This function is used to define the voucherIcon type.
*/
export const voucherIcon = (voucherType: AccountVoucherType, size = 18) => {
  if (voucherType === 'Journal') return <BookOpen size={size} />;
  if (voucherType === 'BankDeposit' || voucherType === 'BankPayment') return <Landmark size={size} />;
  return <Wallet size={size} />;
};

/*
 * This function is used to define the docNo type.
*/
const docNo = (row: AccountVoucherRecord) => `${row.voucherSeries} ${row.voucherNo}`.trim();

/*
 * This function is used to define the AccountVoucherListPage type.
*/
export default function AccountVoucherListPage({
  voucherType,
  transactionLabel,
  entryPath,
}: AccountVoucherListPageProps) {
  const isJournal = voucherType === 'Journal';
  const isReceiptVoucher = voucherType === 'CashReceipt' || voucherType === 'PettyCashReceipt';
  const receiptModal = useChitReceiptModal();
  const printReceipt = (row: AccountVoucherRecord) => {
    void receiptModal.showAsync(async () => {
      const record = row.lines?.length ? row : await accountVoucherApi.get(row.voucherId);
      return slipFromVoucher(record, await loadReceiptCompany());
    });
  };

  return (
    <>
    <TxnListPage<AccountVoucherRecord>
      classic
      icon={voucherIcon(voucherType)}
      title={transactionLabel}
      entityLabel="voucher"
      entryPath={entryPath}
      addLabel={`New ${transactionLabel.replace(/s$/, '')}`}
      defaultDateRange="this-month"
      load={({ page, pageSize, branchId, dateFrom, dateTo }) =>
        accountVoucherApi.list({ page, pageSize, branchId, voucherType, dateFrom, dateTo })
      }
      rowKey={(row) => row.voucherId}
      columns={[
        {
          header: 'Doc No',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">{docNo(row)}</span>
              {row.transactionCode ? <span className="enr-stack-sub">{row.transactionCode}</span> : null}
            </div>
          ),
        },
        { header: 'Date', render: (row) => txnDate(row.voucherDate) },
        {
          header: isJournal ? 'Narration' : 'Account',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">
                {isJournal ? row.headerNarration || '—' : row.headerAccountName || '—'}
              </span>
              {!isJournal && row.headerNarration ? (
                <span className="enr-stack-sub">{row.headerNarration}</span>
              ) : null}
            </div>
          ),
        },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.grandTotal) },
        {
          header: 'Created',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">{row.createdByName || row.createdBy || '—'}</span>
              <span className="enr-stack-sub">{formatDateTime(row.createdAt)}</span>
            </div>
          ),
        },
        {
          header: 'Modified',
          render: (row) =>
            row.modifiedByName || row.modifiedBy ? (
              <div className="enr-stack">
                <span className="enr-stack-title">{row.modifiedByName || row.modifiedBy}</span>
                <span className="enr-stack-sub">{formatDateTime(row.updatedAt)}</span>
              </div>
            ) : (
              '—'
            ),
        },
      ]}
      editPath={(row) => `${entryPath}/${row.voucherId}/edit`}
      actions={[
        {
          key: 'print',
          header: 'Print',
          title: 'Print',
          icon: <Printer size={14} />,
          tone: 'view',
          onClick: isReceiptVoucher ? printReceipt : () => window.print(),
        },
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: `Cancel ${transactionLabel.replace(/s$/, '')}`,
            message: (row) =>
              `Cancel voucher ${docNo(row)} of ₹${txnMoney(row.grandTotal)}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => accountVoucherApi.remove(row.voucherId),
            success: (row) => `Voucher ${docNo(row)} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.grandTotal || 0), 0))}</strong>
        </>
      )}
    />
    {receiptModal.modal}
    </>
  );
}
