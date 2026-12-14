/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file receipt list page for the suit file receipts.
 */
import { Ban, Printer, ReceiptText } from 'lucide-react';
import TxnListPage, { txnDate, txnMoney, txnStatus } from '../../components/transactions/TxnListPage';
import {
  SUIT_FILE_RECEIPT_MODES,
  suitFileReceiptApi,
  type SuitFileReceiptRecord,
} from '../../services/suitFileReceiptService';

const ENTRY_PATH = '/transactions/suite-file/suite-filed-receipt-entry';

/*
 * This function is used to define the docNo type.
*/
const docNo = (row: SuitFileReceiptRecord) =>
  [row.receiptSeries, row.receiptNo].filter(Boolean).join(' / ') || `#${row.receiptId}`;

/*
 * This function is used to define the escapeHtml type.
*/
const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/*
 * This function is used to define the printReceipt type.
*/
const printReceipt = (row: SuitFileReceiptRecord) => {
  const cells: Array<[string, string]> = [
    ['Receipt No', docNo(row)],
    ['Date', txnDate(row.receiptDate)],
    ['Branch', row.branchName || '—'],
    ['Subscriber', row.subscriberName || '—'],
    ['Group / Ticket', `${row.groupCode || '—'} / ${row.ticketNumber || '—'}`],
    ['Mode', row.mode || '—'],
    ...(row.chequeNumber
      ? ([['Instrument', `${row.chequeNumber} · ${txnDate(row.chequeDate)} · ${row.chequeBank || ''}`]] as Array<[string, string]>)
      : []),
    ['Amount', `₹${txnMoney(row.receiptAmount)}`],
    ['On Account', `₹${txnMoney(row.onAccount)}`],
    ['Total Charges', `₹${txnMoney(row.totalCharges)}`],
  ];
  const html = `<!doctype html><html><head><title>Suit Filed Receipt</title>
    <style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-bottom:1px solid #ddd}</style>
    </head><body><h1>Suit Filed Receipt</h1><table>
    ${cells.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}
    </table><script>window.onload=()=>window.print()</script></body></html>`;
  const win = window.open('', '_blank', 'width=720,height=640');
  if (!win) return;
  win.document.write(html);
  win.document.close();
};

/*
 * This function is used to define the SuitFileReceiptListPage type.
*/
export default function SuitFileReceiptListPage() {
  return (
    <TxnListPage<SuitFileReceiptRecord>
      icon={<ReceiptText size={18} />}
      title="Suit Filed Receipts"
      entityLabel="suit filed receipt"
      entryPath={ENTRY_PATH}
      addLabel="New SF Receipt"
      showGroupFilter
      defaultDateRange="all"
      filters={[
        {
          key: 'mode',
          label: 'Mode',
          type: 'select',
          options: SUIT_FILE_RECEIPT_MODES.map((mode) => ({ value: mode, label: mode })),
        },
        { key: 'receiptSeries', label: 'Rect. Series', type: 'text', placeholder: 'e.g. SFR' },
        { key: 'receiptNoFrom', label: 'Rect. No From', type: 'text', placeholder: 'From', numeric: true },
        { key: 'receiptNoTo', label: 'Rect. No To', type: 'text', placeholder: 'To', numeric: true },
      ]}
      load={({ page, pageSize, branchId, groupId, dateFrom, dateTo, filters }) =>
        suitFileReceiptApi.list({
          page,
          pageSize,
          branchId,
          chitGroupId: groupId,
          mode: filters.mode || undefined,
          dateFrom,
          dateTo,
          receiptSeries: filters.receiptSeries || undefined,
          receiptNoFrom: filters.receiptNoFrom || undefined,
          receiptNoTo: filters.receiptNoTo || undefined,
        })
      }
      rowKey={(row) => row.receiptId}
      columns={[
        {
          header: 'Receipt No',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">{docNo(row)}</span>
              {row.trNo ? <span className="enr-stack-sub">TR {row.trNo}</span> : null}
            </div>
          ),
        },
        { header: 'Date', render: (row) => txnDate(row.receiptDate) },
        {
          header: 'Subscriber',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">{row.subscriberName || '—'}</span>
              <span className="enr-stack-sub">
                {row.groupCode || '—'} · Ticket {row.ticketNumber || '—'}
              </span>
            </div>
          ),
        },
        {
          header: 'Mode',
          render: (row) => (
            <div className="enr-stack">
              <span className="enr-stack-title">{row.mode || '—'}</span>
              {row.chequeNumber ? (
                <span className="enr-stack-sub">
                  {row.chequeNumber}
                  {row.chequeBank ? ` · ${row.chequeBank}` : ''}
                </span>
              ) : null}
            </div>
          ),
        },
        { header: 'Charges', className: 'is-num', render: (row) => txnMoney(row.totalCharges) },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.receiptAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => (row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.receiptId}/edit`)}
      actions={[
        {
          key: 'print',
          header: 'Print',
          title: 'Print receipt',
          icon: <Printer size={14} />,
          tone: 'view',
          onClick: printReceipt,
        },
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Suit Filed Receipt',
            message: (row) =>
              `Cancel receipt ${docNo(row)} of ₹${txnMoney(row.receiptAmount)}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileReceiptApi.remove(row.receiptId),
            success: (row) => `Receipt ${docNo(row)} cancelled.`,
          },
        },
      ]}
      footerSummary={(rows) => (
        <>
          Page amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.receiptAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
