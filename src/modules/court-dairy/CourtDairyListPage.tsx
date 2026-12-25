/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court dairy list page.
 */
import { Ban, Gavel } from 'lucide-react';
import { StatusValue } from '../../components/ui';
import TxnListPage, { txnDate, txnStatus } from '../../components/transactions/TxnListPage';
import { courtDairyApi, type CourtDairyRecord } from '../../services/courtDairyService';

const ENTRY_PATH = '/transactions/suite-file/court-dairy-entry';

/*
 * This function is used to define the clip type.
*/
const clip = (value: string | null | undefined, length = 60) => {
  const text = String(value ?? '').trim();
  if (!text) return '—';
  return text.length > length ? `${text.slice(0, length)}…` : text;
};

/*
 * This function is used to define the CourtDairyListPage type.
*/
export default function CourtDairyListPage() {
  return (
    <TxnListPage<CourtDairyRecord>
      classic
      defaultDateRange="all"
      icon={<Gavel size={18} />}
      title="Court Dairy Particulars"
      entityLabel="court dairy record"
      entryPath={ENTRY_PATH}
      addLabel="New Court Dairy Entry"
      filters={[{ key: 'suitFileNo', label: 'Suit File No', type: 'text', placeholder: 'Exact suit file no' }]}
      load={({ page, pageSize, branchId, dateFrom, dateTo, filters }) =>
        courtDairyApi.list({
          page,
          pageSize,
          branchId,
          suitFileNo: filters.suitFileNo || undefined,
          dateFrom,
          dateTo,
        })
      }
      rowKey={(row) => row.dairyId}
      columns={[
        {
          header: 'Doc No',
          className: 'fw-semibold',
          render: (row) => `${row.paymentSeries} ${row.paymentNo}`,
        },
        { header: 'Date', render: (row) => txnDate(row.entryDate) },
        { header: 'Suit File No', render: (row) => row.suitFileNo || '—' },
        { header: 'Subscriber', render: (row) => row.subscriberName || '—' },
        { header: 'Chit Ref', render: (row) => row.chitReference || '—' },
        { header: 'Case Status', render: (row) => <StatusValue value={row.caseStatus} /> },
        { header: 'Next Hearing', render: (row) => txnDate(row.nextHearingDate) },
        {
          header: 'Stage / Remarks',
          render: (row) => (
            <span title={[row.caseStage, row.remarks].filter(Boolean).join('\n') || undefined}>
              {clip(row.caseStage || row.remarks)}
            </span>
          ),
        },
      ]}
      statusOf={(row) => txnStatus(row.status)}
      editPath={(row) =>
        row.status === 'Cancelled' ? null : `${ENTRY_PATH}/${row.dairyId}/edit`
      }
      actions={[
        {
          key: 'cancel',
          header: 'Cancel',
          title: 'Cancel',
          icon: <Ban size={14} />,
          tone: 'close',
          disabled: (row) => row.status === 'Cancelled',
          confirm: {
            title: 'Cancel Court Dairy Entry',
            message: (row) =>
              `Cancel court dairy entry ${row.paymentSeries} ${row.paymentNo} for suit file ${row.suitFileNo || '—'}? It will be marked as cancelled.`,
            confirmLabel: 'Mark Cancelled',
            run: (row) => courtDairyApi.remove(row.dairyId),
            success: (row) => `Court dairy entry ${row.paymentSeries} ${row.paymentNo} cancelled.`,
          },
        },
      ]}
    />
  );
}
