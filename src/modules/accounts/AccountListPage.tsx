/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account list page for the accounts.
 */
import { BookOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../components/masters/MasterCrudList';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';

/*
 * This function is used to define the AccountListPage type.
*/
export default function AccountListPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<AccountGroupRecord[]>([]);

  useEffect(() => {
    void Promise.all([
      branchApi.list({ page: 1, pageSize: 200 }),
      accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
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
        key: 'groupId',
        label: 'Account Group',
        type: 'select',
        allLabel: 'All Groups',
        options: groups.map((group) => ({ value: String(group.groupId), label: group.groupName })),
      },
      { key: 'search', label: 'Account Name', type: 'text', placeholder: 'Search account' },
    ],
    [branches, groups]
  );

  return (
    <MasterCrudList<AccountListRecord>
      icon={<BookOpen size={18} />}
      title="Accounts"
      entityLabel="account"
      basePath="/masters/accounts"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) =>
        accountApi.list({
          page,
          pageSize,
          search: applied.search || undefined,
          branchId: applied.branchId ? Number(applied.branchId) : undefined,
          accountGroupId: applied.groupId ? Number(applied.groupId) : undefined,
        })
      }
      columns={[
        {
          header: 'Account Name',
          render: (row) => <MasterStack title={row.accountName} sub={row.accountCode} />,
        },
        { header: 'Group', render: (row) => row.accountGroupName ?? '—' },
        {
          header: 'Access',
          render: (row) => (
            <span className={`mc-badge${row.accessMode === 'Limited' ? ' is-warning' : ''}`}>
              {row.accessLabel ??
                (row.accessMode === 'Limited' ? 'Limited Access' : 'All Branches')}
            </span>
          ),
        },
        { header: 'Bill To Bill', render: (row) => row.billToBillLabel ?? 'Not Applicable' },
        { header: 'Cost Centre', render: (row) => row.costCenterLabel ?? 'Not Applicable' },
        { header: 'Phone', className: 'is-nowrap', render: (row) => row.phone ?? '—' },
      ]}
      idOf={(row) => row.accountId}
      nameOf={(row) => row.accountName}
      statusOf={(row) => row.status ?? ''}
      activate={accountApi.activate}
      deactivate={accountApi.deactivate}
      remove={accountApi.remove}
      canDelete={(row) => !row.isSystemAccount}
    />
  );
}
