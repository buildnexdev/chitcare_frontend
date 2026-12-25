/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Courts list matched to the Chit Group Entry List.
 */
import { Gavel } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { courtApi, type CourtRecord } from '../../../services/courtService';
import SuiteFileList, { StackCell } from '../SuiteFileList';

export default function CourtPage() {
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
      courtApi.list({
        page,
        pageSize,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        status: applied.status || undefined,
        search: search || undefined,
      }),
    [applied]
  );

  return (
    <SuiteFileList<CourtRecord>
      icon={<Gavel size={18} />}
      title="Courts"
      entityLabel="court"
      basePath="/suite-file-masters/courts"
      addLabel="Add Court"
      searchPlaceholder="Court, short name or city"
      emptyText="No courts found for the selected filters."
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
          header: 'Court',
          render: (row) => <StackCell title={row.courtName} sub={row.courtCode} />,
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
