/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court page for the suite file masters courts.
 */
import { Gavel } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../../components/masters/MasterCrudList';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { courtApi, type CourtRecord } from '../../../services/courtService';

/*
 * This function is used to define the CourtPage type.
*/
export default function CourtPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  const filters = useMemo<MasterFilter[]>(
    () => [
      {
        key: 'branchId',
        label: 'Branch',
        type: 'select',
        allLabel: 'All Branches',
        options: branches.map((branch) => ({
          value: String(branch.branchID),
          label: branch.branchName,
        })),
      },
      { key: 'search', label: 'Search', type: 'text', placeholder: 'Court, short name or city' },
    ],
    [branches]
  );

  return (
    <MasterCrudList<CourtRecord>
      icon={<Gavel size={18} />}
      title="Courts"
      entityLabel="court"
      basePath="/suite-file-masters/courts"
      addLabel="Add Court"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) =>
        courtApi.list({
          page,
          pageSize,
          branchId: applied.branchId ? Number(applied.branchId) : undefined,
          search: applied.search || undefined,
        })
      }
      columns={[
        {
          header: 'Court',
          render: (row) => <MasterStack title={row.courtName} sub={row.courtCode} />,
        },
        { header: 'Short Name', render: (row) => row.courtShort || '—' },
        { header: 'City', render: (row) => row.cityName || '—' },
        { header: 'Branch', render: (row) => row.branchName || '—' },
      ]}
      idOf={(row) => row.courtId}
      nameOf={(row) => row.courtName}
      statusOf={(row) => row.status ?? ''}
      activate={courtApi.activate}
      deactivate={courtApi.deactivate}
      remove={courtApi.remove}
    />
  );
}
