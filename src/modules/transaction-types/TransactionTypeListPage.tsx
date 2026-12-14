/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the transaction type list page for the transaction types.
 */
import { ArrowLeftRight } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../components/masters/MasterCrudList';
import {
  transactionTypeApi,
  type TransactionTypeRecord,
} from '../../services/transactionTypeService';

/*
 * This function is used to define the TransactionTypeListPage type.
*/
export default function TransactionTypeListPage() {
  return (
    <MasterCrudList<TransactionTypeRecord>
      icon={<ArrowLeftRight size={18} />}
      title="Transaction Types"
      entityLabel="transaction type"
      basePath="/masters/transaction-types"
      filters={[
        {
          key: 'search',
          label: 'Search',
          type: 'text',
          placeholder: 'Name, short name or code',
        },
      ]}
      load={({ page, pageSize, filters }) =>
        transactionTypeApi.list({ page, pageSize, search: filters.search || undefined })
      }
      columns={[
        {
          header: 'Voucher Type',
          render: (row) => <span className="mc-badge">{row.voucherType}</span>,
        },
        {
          header: 'Transaction Name',
          render: (row) => (
            <MasterStack title={row.transactionTypeName} sub={row.transactionTypeCode} />
          ),
        },
        { header: 'Short Name', render: (row) => row.shortName ?? '—' },
        { header: 'Series', render: (row) => row.seriesType ?? '—' },
      ]}
      idOf={(row) => row.transactionTypeId}
      nameOf={(row) => row.transactionTypeName}
      statusOf={(row) => row.status ?? ''}
      activate={transactionTypeApi.activate}
      deactivate={transactionTypeApi.deactivate}
      remove={transactionTypeApi.remove}
      canToggle={(row) => !(row.isSystemType && row.status === 'Active')}
      canDelete={(row) => !row.isSystemType}
    />
  );
}
