/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cancel member receipt list page for the settings receipt cancellation.
 */
import { FileX2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../../components/transactions/TxnListPage';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  receiptCancellationApi,
  type ReceiptCancellationRecord,
} from '../../../services/receiptCancellationService';

const ENTRY_PATH = '/settings/receipt-cancellation/add';
const MODES = ['Cash', 'Cheque', 'DD', 'RTGS/NEFT', 'Transfer'];

/*
 * This function is used to define the receiptNoOf type.
*/
const receiptNoOf = (row: ReceiptCancellationRecord) => {
  const series = row.receiptSeries?.trim();
  const number = row.receiptNumber?.trim() ?? '';
  if (series && !number.startsWith(series)) return `${series}/${number}`;
  return number || series || '—';
};

/*
 * This function is used to define the CancelMemberReceiptListPage type.
*/
export default function CancelMemberReceiptListPage() {
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);

  useEffect(() => {
    void chitGroupApi
      .list({ page: 1, pageSize: 500 })
      .then((result) => setGroups(result.data))
      .catch(() => setGroups([]));
  }, []);

  const groupOptions = useMemo(() => {
    const codes = new Map<string, string>();
    groups.forEach((group) => {
      const code = group.groupCode || group.groupName;
      if (code && !codes.has(code)) {
        codes.set(code, group.groupCode || group.groupName);
      }
    });
    return Array.from(codes, ([value, label]) => ({ value, label }));
  }, [groups]);

  return (
    <TxnListPage<ReceiptCancellationRecord>
      classic
      pageClassName="cg-list-page--cancel-receipts"
      icon={<FileX2 size={18} />}
      title="Cancel Member Receipts Entry List"
      entityLabel="cancelled receipt"
      entryPath={ENTRY_PATH}
      addLabel="Cancel Receipt"
      defaultDateRange="current-year"
      filters={[
        {
          key: 'groupCode',
          label: 'Chit Group',
          type: 'select',
          allLabel: 'All Groups',
          options: groupOptions,
        },
        {
          key: 'mode',
          label: 'Mode',
          type: 'select',
          allLabel: 'All Modes',
          options: MODES.map((mode) => ({ value: mode, label: mode })),
        },
        { key: 'receiptSeries', label: 'Rect. Series', type: 'text', placeholder: 'Series' },
        { key: 'receiptNoFrom', label: 'Rect. No From', type: 'text', placeholder: 'From', numeric: true },
        { key: 'receiptNoTo', label: 'Rect. No To', type: 'text', placeholder: 'To', numeric: true },
      ]}
      load={({ page, pageSize, branchId, dateFrom, dateTo, filters }) =>
        receiptCancellationApi.list({
          page,
          pageSize,
          branchId,
          groupCode: filters.groupCode || undefined,
          mode: filters.mode || undefined,
          dateFrom,
          dateTo,
          receiptSeries: filters.receiptSeries || undefined,
          receiptNoFrom: filters.receiptNoFrom || undefined,
          receiptNoTo: filters.receiptNoTo || undefined,
        })
      }
      rowKey={(row) => row.cancellationId}
      columns={[
        { header: 'Rec. No', className: 'fw-semibold', render: receiptNoOf },
        { header: 'Date', render: (row) => txnDate(row.receiptDate || row.cancellationDate) },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Group', render: (row) => row.groupCode || '—' },
        { header: 'Ticket', render: (row) => row.ticketNumber || '—' },
        { header: 'Mode', render: (row) => row.mode || '—' },
        { header: 'Reason', render: (row) => row.cancellationReason || '—' },
        { header: 'Amount', className: 'is-num', render: (row) => txnMoney(row.receiptAmount) },
      ]}
      statusOf={(row) => txnStatus(row.cancellationStatus)}
      isMuted={() => false}
      footerSummary={(rows) => (
        <>
          Page amount{' '}
          <strong>₹{txnMoney(rows.reduce((sum, row) => sum + Number(row.receiptAmount || 0), 0))}</strong>
        </>
      )}
    />
  );
}
