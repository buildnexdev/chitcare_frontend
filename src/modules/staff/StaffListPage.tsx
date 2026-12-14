/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the staff list page.
 */
import { UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MasterCrudList, {
  MasterStack,
  type MasterFilter,
} from '../../components/masters/MasterCrudList';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { employeeApi, type EmployeeListItem } from '../../services/employeeService';

/*
 * This function is used to define the yearRange type.
*/
const yearRange = (offset: number) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

/*
 * This function is used to define the joiningRange type.
*/
const joiningRange = (range: string) => {
  if (range === 'current-year') return yearRange(0);
  if (range === 'last-year') return yearRange(-1);
  return { from: undefined, to: undefined };
};

/*
 * This function is used to define the StaffListPage type.
*/
export default function StaffListPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);

  useEffect(() => {
    branchApi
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
      {
        key: 'joined',
        label: 'Joined',
        type: 'select',
        allLabel: 'Joined: All Years',
        options: [
          { value: 'current-year', label: 'Joined: Current Year' },
          { value: 'last-year', label: 'Joined: Last Year' },
        ],
      },
      {
        key: 'search',
        label: 'Name / Code / Phone',
        type: 'text',
        placeholder: 'Search name, code or phone',
      },
    ],
    [branches]
  );

  return (
    <MasterCrudList<EmployeeListItem>
      icon={<UserRound size={18} />}
      title="Staff Management"
      entityLabel="staff member"
      basePath="/masters/staffpage"
      addPath="/masters/staffpage/new"
      addLabel="Add Staff"
      hasView
      filters={filters}
      load={({ page, pageSize, filters: applied }) => {
        const range = joiningRange(applied.joined);
        return employeeApi.list({
          page,
          pageSize,
          search: applied.search || undefined,
          branchId: applied.branchId ? Number(applied.branchId) : undefined,
          joiningDateFrom: range.from,
          joiningDateTo: range.to,
        });
      }}
      columns={[
        {
          header: 'Staff Name',
          render: (row) => (
            <MasterStack title={row.fullName || '—'} sub={row.employeeCode ?? undefined} />
          ),
        },
        { header: 'S/O / D/O', render: (row) => row.fatherName || '—' },
        { header: 'Role', render: (row) => row.roleName || row.designation || '—' },
        { header: 'Branch', render: (row) => row.branchName || row.place || '—' },
        { header: 'Phone', render: (row) => row.phoneNumber || '—' },
      ]}
      idOf={(row) => row.userID}
      nameOf={(row) => row.fullName || row.employeeCode || `Staff #${row.userID}`}
      statusOf={(row) => row.employeeStatus ?? 'Active'}
      activate={employeeApi.activate}
      deactivate={employeeApi.deactivate}
      remove={employeeApi.remove}
    />
  );
}
