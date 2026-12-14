/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file page for the suite file masters suit files.
 */
import { FolderOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../../components/masters/MasterCrudList';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  CASE_STATUSES,
  suitFileApi,
  type SuitFileRecord,
} from '../../../services/suitFileService';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  `₹ ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/*
 * This function is used to define the chitRef type.
*/
const chitRef = (row: SuitFileRecord) => {
  if (row.chitReference) return row.chitReference;
  const group = row.chitGroupCode || row.chitGroupName || '';
  const chit = row.chitNumber || '';
  if (group && chit) return `${group} - ${chit}`;
  return group || chit || '—';
};

/*
 * This function is used to define the SuitFilePage type.
*/
export default function SuitFilePage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);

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
      {
        key: 'chitGroupId',
        label: 'Chit Group',
        type: 'select',
        allLabel: 'All Groups',
        options: groups.map((group) => ({
          value: String(group.groupId),
          label: group.groupCode,
        })),
      },
      {
        key: 'caseStatus',
        label: 'Case Status',
        type: 'select',
        allLabel: 'All Status',
        options: CASE_STATUSES.map((status) => ({ value: status, label: status })),
      },
      { key: 'search', label: 'Search', type: 'text', placeholder: 'Code, name or suit no' },
    ],
    [branches, groups]
  );

  return (
    <MasterCrudList<SuitFileRecord>
      icon={<FolderOpen size={18} />}
      title="Suit Files"
      entityLabel="suit file"
      basePath="/suite-file-masters/suit-files"
      addLabel="Add Suit File"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) =>
        suitFileApi.list({
          page,
          pageSize,
          branchId: applied.branchId ? Number(applied.branchId) : undefined,
          chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
          caseStatus: applied.caseStatus || undefined,
          search: applied.search || undefined,
        })
      }
      columns={[
        {
          header: 'Suit File',
          render: (row) => (
            <MasterStack title={row.suitFileCode} sub={formatDate(row.suitFileDate)} />
          ),
        },
        {
          header: 'Subscriber',
          render: (row) => <MasterStack title={row.subscriberName} sub={chitRef(row)} />,
        },
        {
          header: 'Suit No / Court',
          render: (row) => (
            <MasterStack title={row.suitNumber || '—'} sub={row.courtName ?? undefined} />
          ),
        },
        { header: 'Advocate', render: (row) => row.advocateName || '—' },
        {
          header: 'Claim Amount',
          className: 'is-num',
          render: (row) => money(row.claimAmount),
        },
      ]}
      idOf={(row) => row.suitFileId}
      nameOf={(row) => row.suitFileCode || row.subscriberName}
      statusOf={(row) => row.caseStatus ?? ''}
      remove={suitFileApi.remove}
    />
  );
}
