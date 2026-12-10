import { Landmark } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeBankApi, type PlaceBankRecord } from '../../../services/placeService';
import { placeStatusActions, STATUS_FILTER } from '../placeListOptions';

export default function PlaceBankPage() {
  return (
    <MasterCrudList<PlaceBankRecord>
      icon={<Landmark size={18} />}
      title="Banks"
      entityLabel="bank"
      basePath="/places/banks"
      addLabel="Add Bank"
      hasView
      filters={[
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'Bank, code, account or place' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeBankApi.list({
          page,
          pageSize,
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'Bank',
          render: (row) => <MasterStack title={row.bankName} sub={row.bankCode} />,
        },
        { header: 'Account Number', render: (row) => row.accountNumber || '—' },
        { header: 'Place', render: (row) => row.placeName || '—' },
      ]}
      idOf={(row) => row.bankId}
      nameOf={(row) => row.bankName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeBankApi)}
    />
  );
}
