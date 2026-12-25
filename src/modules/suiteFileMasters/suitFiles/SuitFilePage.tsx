/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Suit Files list matched to the Chit Group Entry List.
 */
import { FolderOpen } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { CASE_STATUSES, suitFileApi, type SuitFileRecord } from '../../../services/suitFileService';
import SuiteFileList, { StackCell } from '../SuiteFileList';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const money = (value: number | null | undefined) =>
  `₹ ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const chitRef = (row: SuitFileRecord) => {
  if (row.chitReference) return row.chitReference;
  const group = row.chitGroupCode || row.chitGroupName || '';
  const chit = row.chitNumber || '';
  if (group && chit) return `${group} - ${chit}`;
  return group || chit || '—';
};

export default function SuitFilePage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [chitGroupId, setChitGroupId] = useState('');
  const [caseStatus, setCaseStatus] = useState('');
  const [applied, setApplied] = useState({ branchId: '', chitGroupId: '', caseStatus: '' });

  useEffect(() => {
    void Promise.all([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
    ])
      .then(([branchResult, groupResult]) => {
        setBranches(branchResult.data ?? []);
        setGroups(groupResult.data ?? []);
      })
      .catch(() => {
        setBranches([]);
        setGroups([]);
      });
  }, []);

  const load = useCallback(
    ({ page, pageSize, search }: { page: number; pageSize: number; search: string }) =>
      suitFileApi.list({
        page,
        pageSize,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        caseStatus: applied.caseStatus || undefined,
        search: search || undefined,
      }),
    [applied]
  );

  return (
    <SuiteFileList<SuitFileRecord>
      icon={<FolderOpen size={18} />}
      title="Suit Files"
      entityLabel="suit file"
      basePath="/suite-file-masters/suit-files"
      addLabel="Add Suit File"
      searchPlaceholder="Code, name or suit no"
      emptyText="No suit files found for the selected filters."
      reloadKey={`${applied.branchId}|${applied.chitGroupId}|${applied.caseStatus}`}
      onApplyFilters={() => setApplied({ branchId, chitGroupId, caseStatus })}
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
            <span>Chit Group</span>
            <select value={chitGroupId} onChange={(event) => setChitGroupId(event.target.value)}>
              <option value="">All Groups</option>
              {groups.map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupCode}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Case Status</span>
            <select value={caseStatus} onChange={(event) => setCaseStatus(event.target.value)}>
              <option value="">All Status</option>
              {CASE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </>
      }
      load={load}
      columns={[
        {
          header: 'Suit File',
          render: (row) => <StackCell title={row.suitFileCode} sub={formatDate(row.suitFileDate)} />,
        },
        {
          header: 'Subscriber',
          render: (row) => <StackCell title={row.subscriberName} sub={chitRef(row)} />,
        },
        {
          header: 'Suit No / Court',
          render: (row) => <StackCell title={row.suitNumber || '—'} sub={row.courtName ?? undefined} />,
        },
        { header: 'Advocate', render: (row) => row.advocateName || '—' },
        { header: 'Claim Amount', className: 'is-num', render: (row) => money(row.claimAmount) },
      ]}
      idOf={(row) => row.suitFileId}
      nameOf={(row) => row.suitFileCode || row.subscriberName}
      statusOf={(row) => row.caseStatus ?? ''}
      remove={suitFileApi.remove}
    />
  );
}
