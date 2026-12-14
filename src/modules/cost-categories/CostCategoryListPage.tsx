/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost category list page for the cost categories.
 */
import { FolderTree } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../components/masters/MasterCrudList';
import {
  costCategoryApi,
  type CostCategoryRecord,
} from '../../services/costCategoryService';

/*
 * This function is used to define the CostCategoryListPage type.
*/
export default function CostCategoryListPage() {
  return (
    <MasterCrudList<CostCategoryRecord>
      icon={<FolderTree size={18} />}
      title="Cost Categories"
      entityLabel="cost category"
      basePath="/masters/cost-categories"
      hasView
      filters={[
        { key: 'accountName', label: 'Account', type: 'text', placeholder: 'Search account' },
      ]}
      load={({ page, pageSize, filters }) =>
        costCategoryApi.list({ page, pageSize, accountName: filters.accountName || undefined })
      }
      columns={[
        {
          header: 'Cost Category',
          render: (row) => <MasterStack title={row.categoryName} sub={row.categoryCode} />,
        },
        { header: 'Expense Ledger Account', render: (row) => row.expenseLedgerAccountName ?? '—' },
      ]}
      idOf={(row) => row.categoryId}
      nameOf={(row) => row.categoryName}
      statusOf={(row) => row.status ?? ''}
      activate={costCategoryApi.activate}
      deactivate={costCategoryApi.deactivate}
      remove={costCategoryApi.remove}
      canDelete={(row) => !row.isSystemCategory}
    />
  );
}
