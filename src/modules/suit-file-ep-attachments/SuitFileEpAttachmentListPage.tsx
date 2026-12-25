/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep attachment list page for the suit file ep attachments.
 */
import { Ban, Paperclip } from 'lucide-react';
import TxnListPage, {
  txnDate,
  txnMoney,
  txnStatus,
} from '../../components/transactions/TxnListPage';
import {
  ATTACH_TYPE_OPTIONS,
  suitFileEpAttachmentApi,
  type SuitFileEpAttachmentRecord,
} from '../../services/suitFileEpAttachmentService';

const ENTRY_PATH = '/transactions/suite-file/ep-attachments-entry';

/*
 * This function is used to define the jdrSummary type.
*/
const jdrSummary = (row: SuitFileEpAttachmentRecord) => {
  const jdrs = row.jdrs ?? [];
  if (!jdrs.length) return '—';
  return `${jdrs.filter((jdr) => jdr.selected).length} / ${jdrs.length}`;
};

/*
 * This function is used to define the SuitFileEpAttachmentListPage type.
*/
export default function SuitFileEpAttachmentListPage() {
  return (
    <TxnListPage<SuitFileEpAttachmentRecord>
      classic
      icon={<Paperclip size={18} />}
      title="E.P Attachments"
      entityLabel="EP attachment"
      entryPath={ENTRY_PATH}
      addLabel="New EP Attachment"
      defaultDateRange="all"
      filters={[
        {
          key: 'attachType',
          label: 'Attach Type',
          type: 'select',
          options: ATTACH_TYPE_OPTIONS.map((option) => ({ value: option, label: option })),
        },
        { key: 'epNoFrom', label: 'EP No From', type: 'text', numeric: true, placeholder: 'From' },
        { key: 'epNoTo', label: 'EP No To', type: 'text', numeric: true, placeholder: 'To' },
      ]}
      load={({ page, pageSize, branchId, dateFrom, dateTo, filters }) =>
        suitFileEpAttachmentApi.list({
          page,
          pageSize,
          branchId,
          attachType: filters.attachType || undefined,
          dateFrom,
          dateTo,
          epNoFrom: filters.epNoFrom || undefined,
          epNoTo: filters.epNoTo || undefined,
        })
      }
      rowKey={(row) => row.attachmentId}
      columns={[
        { header: 'EP No', className: 'fw-semibold', render: (row) => row.epNo || '—' },
        { header: 'Attach Date', render: (row) => txnDate(row.epAttachDate) },
        { header: 'Type', render: (row) => row.attachType || '—' },
        { header: 'SF No', render: (row) => row.suitFileNo || '—' },
        { header: 'Name', render: (row) => row.subscriberName || '—' },
        { header: 'EP Date', render: (row) => txnDate(row.epDate) },
        { header: 'JDRs', className: 'is-center', render: jdrSummary },
        { header: 'EP Claim', className: 'is-num', render: (row) => txnMoney(row.epClaimAmount) },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) => `${ENTRY_PATH}/${row.attachmentId}/edit`}
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          confirm: {
            title: 'Cancel EP Attachment',
            message: (row) =>
              `Cancel the ${row.attachType ? `${row.attachType} ` : ''}attachment for EP ${row.epNo || '—'}${
                row.subscriberName ? ` (${row.subscriberName})` : ''
              }? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => suitFileEpAttachmentApi.remove(row.attachmentId),
            success: (row) => `Attachment for EP ${row.epNo || '—'} cancelled.`,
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
