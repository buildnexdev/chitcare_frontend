/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the legal handover page for the suite file masters legal handovers.
 */
import { FileText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../../components/masters/MasterCrudList';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  HANDOVER_STATUSES,
  legalHandoverApi,
  type LegalHandoverRecord,
} from '../../../services/legalHandoverService';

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
const chitRef = (row: LegalHandoverRecord) => {
  const group = row.chitGroupCode || row.chitGroupName || '';
  const chit = row.chitNumber || '';
  if (group && chit) return `${group} - ${chit}`;
  return group || chit || '—';
};

/*
 * This function is used to define the LegalHandoverPage type.
*/
export default function LegalHandoverPage() {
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
        key: 'handoverStatus',
        label: 'Status',
        type: 'select',
        allLabel: 'All Status',
        options: HANDOVER_STATUSES.map((status) => ({ value: status, label: status })),
      },
      { key: 'search', label: 'Search', type: 'text', placeholder: 'Reference, name or chit no' },
    ],
    [branches, groups]
  );

  return (
    <MasterCrudList<LegalHandoverRecord>
      icon={<FileText size={18} />}
      title="Legal Handovers"
      entityLabel="legal handover"
      basePath="/suite-file-masters/legal-handovers"
      addLabel="Add Handover"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) =>
        legalHandoverApi.list({
          page,
          pageSize,
          branchId: applied.branchId ? Number(applied.branchId) : undefined,
          chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
          handoverStatus: applied.handoverStatus || undefined,
          search: applied.search || undefined,
        })
      }
      columns={[
        {
          header: 'Reference',
          render: (row) => (
            <MasterStack title={row.handoverReference} sub={formatDate(row.handoverDate)} />
          ),
        },
        {
          header: 'Subscriber',
          render: (row) => <MasterStack title={row.subscriberName} sub={chitRef(row)} />,
        },
        { header: 'Agmt. Date', render: (row) => formatDate(row.chitAgreementDate) },
        { header: 'Decl. Date', render: (row) => formatDate(row.declarationDate) },
        {
          header: 'Claim Amount',
          className: 'is-num',
          render: (row) => money(row.totalClaimAmount),
        },
      ]}
      idOf={(row) => row.handoverId}
      nameOf={(row) => row.handoverReference || row.subscriberName}
      statusOf={(row) => row.handoverStatus ?? ''}
      remove={legalHandoverApi.remove}
    />
  );
}
