/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Department list in the classic master list layout.
 */
import { Network } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { departmentApi, type DepartmentRecord } from '../../../services/departmentService';

const LIST_PATH = '/organization/department-management';

const activateDepartment = async (departmentId: number) => {
  const record = await departmentApi.get(departmentId);
  return departmentApi.update(departmentId, {
    departmentCode: record.departmentCode,
    departmentName: record.departmentName,
    shortName: record.shortName,
    branchId: record.branchId,
    departmentHeadId: record.departmentHeadId,
    description: record.description,
    status: 'Active',
  });
};

export default function DepartmentListPage() {
  return (
    <MasterCrudList<DepartmentRecord>
      classic
      icon={<Network size={18} />}
      title="Department List"
      entityLabel="department"
      basePath={LIST_PATH}
      addPath={`${LIST_PATH}/add`}
      addLabel="Add Department"
      filters={[
        {
          key: 'status',
          label: 'Status',
          type: 'select',
          allLabel: 'All Status',
          options: [
            { value: 'Active', label: 'Active' },
            { value: 'Inactive', label: 'Inactive' },
          ],
        },
        {
          key: 'search',
          label: 'Search',
          type: 'text',
          placeholder: 'Code, name, branch or head',
        },
      ]}
      load={async ({ page, pageSize, filters }) => {
        const result = await departmentApi.list({
          page,
          pageSize,
          search: filters.search || undefined,
          status: filters.status || undefined,
        });
        return { data: result.data ?? [], total: result.total ?? 0 };
      }}
      columns={[
        {
          header: 'Department',
          render: (row) => <MasterStack title={row.departmentName} sub={row.departmentCode} />,
        },
        { header: 'Short Name', render: (row) => row.shortName || '—' },
        {
          header: 'Branch',
          render: (row) => <MasterStack title={row.branchName || '—'} sub={row.branchCode || undefined} />,
        },
        { header: 'Head', render: (row) => row.departmentHeadName || '—' },
        { header: 'Employees', render: (row) => row.employeeCount ?? 0 },
      ]}
      idOf={(row) => row.departmentId}
      nameOf={(row) => row.departmentName}
      statusOf={(row) => row.status}
      activate={activateDepartment}
      deactivate={(id) => departmentApi.deactivate(id)}
      remove={(id) => departmentApi.remove(id)}
      canDelete={(row) => row.employeeCount === 0}
    />
  );
}
