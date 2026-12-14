/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the advocate page for the suite file masters advocates.
 */
import { Scale } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../../components/masters/MasterCrudList';
import { advocateApi, type AdvocateRecord } from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the AdvocatePage type.
*/
export default function AdvocatePage() {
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
      { key: 'search', label: 'Search', type: 'text', placeholder: 'Name, mobile or city' },
    ],
    [branches]
  );

  return (
    <MasterCrudList<AdvocateRecord>
      icon={<Scale size={18} />}
      title="Advocates"
      entityLabel="advocate"
      basePath="/suite-file-masters/advocates"
      addLabel="Add Advocate"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) =>
        advocateApi.list({
          page,
          pageSize,
          branchId: applied.branchId ? Number(applied.branchId) : undefined,
          search: applied.search || undefined,
        })
      }
      columns={[
        {
          header: 'Advocate',
          render: (row) => <MasterStack title={row.advocateName} sub={row.advocateShort} />,
        },
        { header: 'Appointed On', render: (row) => formatDate(row.appointmentDate) },
        {
          header: 'Contact',
          render: (row) => (
            <MasterStack
              title={row.mobile || row.phoneOff1 || row.phoneRes1 || '—'}
              sub={row.email ?? undefined}
            />
          ),
        },
        { header: 'City', render: (row) => row.cityName || '—' },
        { header: 'Branch', render: (row) => row.branchName || '—' },
      ]}
      idOf={(row) => row.advocateId}
      nameOf={(row) => row.advocateName}
      statusOf={(row) => row.status ?? ''}
      activate={advocateApi.activate}
      deactivate={advocateApi.deactivate}
      remove={advocateApi.remove}
    />
  );
}
