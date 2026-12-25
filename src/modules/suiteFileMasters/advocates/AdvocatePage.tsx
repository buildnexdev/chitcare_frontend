/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Advocates list matched to the Chit Group Entry List.
 */
import { Scale } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { advocateApi, type AdvocateRecord } from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import SuiteFileList, { StackCell } from '../SuiteFileList';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function AdvocatePage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ branchId: '', status: '' });

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  const load = useCallback(
    ({ page, pageSize, search }: { page: number; pageSize: number; search: string }) =>
      advocateApi.list({
        page,
        pageSize,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        status: applied.status || undefined,
        search: search || undefined,
      }),
    [applied]
  );

  return (
    <SuiteFileList<AdvocateRecord>
      icon={<Scale size={18} />}
      title="Advocates"
      entityLabel="advocate"
      basePath="/suite-file-masters/advocates"
      addLabel="Add Advocate"
      searchPlaceholder="Name, mobile or city"
      emptyText="No advocates found for the selected filters."
      reloadKey={`${applied.branchId}|${applied.status}`}
      onApplyFilters={() => setApplied({ branchId, status })}
      filters={
        <>
          <label className="cg-filter-field">
            <span>Branch</span>
            <select value={branchId} onChange={(event) => setBranchId(event.target.value)}>
              <option value="">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={branch.branchID}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>
        </>
      }
      load={load}
      columns={[
        {
          header: 'Advocate',
          render: (row) => <StackCell title={row.advocateName} sub={row.advocateShort} />,
        },
        { header: 'Appointed On', render: (row) => formatDate(row.appointmentDate) },
        {
          header: 'Contact',
          render: (row) => (
            <StackCell title={row.mobile || row.phoneOff1 || row.phoneRes1 || '—'} sub={row.email ?? undefined} />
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
