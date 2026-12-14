/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account group list page for the account groups.
 */
import { Layers3 } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../components/masters/MasterCrudList';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';

/*
 * This function is used to define the AccountGroupListPage type.
*/
export default function AccountGroupListPage() {
  return (
    <MasterCrudList<AccountGroupRecord>
      icon={<Layers3 size={18} />}
      title="Account Groups"
      entityLabel="account group"
      basePath="/masters/account-groups"
      hasView
      filters={[
        {
          key: 'higher',
          label: 'Group Under / Higher',
          type: 'text',
          placeholder: 'Search group or parent',
        },
      ]}
      load={({ page, pageSize, filters }) =>
        accountGroupApi.list({ page, pageSize, higher: filters.higher || undefined })
      }
      columns={[
        {
          header: 'Group Name',
          render: (row) => <MasterStack title={row.groupName} sub={row.groupCode} />,
        },
        {
          header: 'Group Under',
          render: (row) =>
            row.parentGroupName ? (
              row.parentGroupName
            ) : (
              <span className="mc-badge">Primary</span>
            ),
        },
        {
          header: 'Order',
          className: 'is-center',
          render: (row) => row.displayOrder ?? '—',
        },
        {
          header: 'Type',
          render: (row) =>
            row.isSystemGroup ? (
              <span className="mc-badge is-muted">System</span>
            ) : (
              <span className="mc-badge is-success">Custom</span>
            ),
        },
      ]}
      idOf={(row) => row.groupId}
      nameOf={(row) => row.groupName}
      statusOf={(row) => row.status ?? ''}
      activate={accountGroupApi.activate}
      deactivate={accountGroupApi.deactivate}
      remove={accountGroupApi.remove}
      canDelete={(row) => !row.isSystemGroup}
    />
  );
}
