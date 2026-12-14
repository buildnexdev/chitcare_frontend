/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost center list page for the cost centers.
 */
import { Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../components/masters/MasterCrudList';
import { costCategoryApi, type CostCategoryRecord } from '../../services/costCategoryService';
import { costCenterApi, type CostCenterRecord } from '../../services/costCenterService';

/*
 * This function is used to define the CostCenterListPage type.
*/
export default function CostCenterListPage() {
  const [categories, setCategories] = useState<CostCategoryRecord[]>([]);

  useEffect(() => {
    void costCategoryApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setCategories(result.data ?? []))
      .catch(() => setCategories([]));
  }, []);

  const filters = useMemo<MasterFilter[]>(
    () => [
      {
        key: 'account',
        label: 'Account',
        type: 'text',
        placeholder: 'Account name or code',
      },
      {
        key: 'costCategoryId',
        label: 'Cost Category',
        type: 'select',
        allLabel: 'All Categories',
        options: categories.map((item) => ({
          value: String(item.categoryId),
          label: item.categoryName,
        })),
      },
    ],
    [categories]
  );

  return (
    <MasterCrudList<CostCenterRecord>
      icon={<Target size={18} />}
      title="Cost Centers"
      entityLabel="cost center"
      basePath="/masters/cost-centers"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) =>
        costCenterApi.list({
          page,
          pageSize,
          accountSearch: applied.account || undefined,
          costCategoryId: applied.costCategoryId ? Number(applied.costCategoryId) : undefined,
        })
      }
      columns={[
        {
          header: 'Cost Center',
          render: (row) => <MasterStack title={row.costCenterName} sub={row.costCenterCode} />,
        },
        {
          header: 'Default Account',
          render: (row) =>
            row.defaultAccountName ? (
              <MasterStack title={row.defaultAccountName} sub={row.defaultAccountCode} />
            ) : (
              '—'
            ),
        },
        {
          header: 'Category / Parent',
          render: (row) => row.costCategoryName ?? row.parentCostCenterName ?? '—',
        },
      ]}
      idOf={(row) => row.costCenterId}
      nameOf={(row) => row.costCenterName}
      statusOf={(row) => row.status ?? ''}
      activate={costCenterApi.activate}
      deactivate={costCenterApi.deactivate}
      remove={costCenterApi.remove}
      canDelete={(row) => !row.isSystemCostCenter}
    />
  );
}
