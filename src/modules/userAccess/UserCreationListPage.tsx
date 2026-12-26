/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description User creation list from tblUser.
 */
import { UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import MasterCrudList from '../../components/masters/MasterCrudList';
import { accessUserApi, type AccessUserRecord } from '../../services/accessUserService';

const LIST_PATH = '/user-access/user-creation';

export default function UserCreationListPage() {
  const [roles, setRoles] = useState<Array<{ roleId: number; roleName: string }>>([]);

  useEffect(() => {
    let cancelled = false;
    void accessUserApi
      .lookups()
      .then((lookups) => {
        if (!cancelled) setRoles(lookups.roles ?? []);
      })
      .catch(() => {
        if (!cancelled) setRoles([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MasterCrudList<AccessUserRecord>
      classic
      icon={<UserRound size={18} />}
      title="User Creation"
      entityLabel="user"
      basePath={LIST_PATH}
      addPath={`${LIST_PATH}/add`}
      addLabel="Add User"
      filters={[
        {
          key: 'roleId',
          label: 'Role',
          type: 'select',
          allLabel: 'All Roles',
          options: roles.map((role) => ({ value: String(role.roleId), label: role.roleName })),
        },
        {
          key: 'status',
          label: 'Active',
          type: 'select',
          allLabel: 'All Active',
          options: [
            { value: 'Active', label: 'Active' },
            { value: 'Inactive', label: 'Inactive' },
          ],
        },
        {
          key: 'search',
          label: 'Search',
          type: 'text',
          placeholder: 'Phone, username or mail ID',
        },
      ]}
      load={async ({ page, pageSize, filters }) => {
        const result = await accessUserApi.list({
          page,
          pageSize,
          search: filters.search || undefined,
          roleId: filters.roleId || undefined,
          status: filters.status || undefined,
        });
        return { data: result.data ?? [], total: result.total ?? 0 };
      }}
      columns={[
        { header: 'Phone Number', render: (row) => row.mobileNumber || '—' },
        { header: 'Username', render: (row) => row.username },
        { header: 'Mail ID', render: (row) => row.email || '—' },
        { header: 'Branch', render: (row) => row.defaultBranchName || '—' },
        { header: 'Role', render: (row) => row.roleName || row.role || '—' },
        {
          header: 'Fingerprint',
          render: (row) => (row.fingerprintAuth ? 'Required' : 'Not required'),
        },
      ]}
      idOf={(row) => row.userId}
      nameOf={(row) => row.username}
      statusOf={(row) => row.status}
      activate={(id) => accessUserApi.activate(id)}
      deactivate={(id) => accessUserApi.deactivate(id)}
      remove={(id) => accessUserApi.remove(id)}
    />
  );
}
