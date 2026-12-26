/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the role page for the roles.
 */
import { Download, FileDown, KeyRound, Shield } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MasterCrudList from '../../components/masters/MasterCrudList';
import { notifyError, notifySuccess, notifyWarning } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { roleApi, type RoleRecord } from '../../services/roleService';
import { useListPermissions } from '../../permissions/useListPermissions';
import {
  exportReportExcel,
  exportReportPdf,
  type ReportExportInput,
} from '../reports/enrollments/reportExport';

const LIST_PATH = '/user-access/role-management';
const PERMISSION_PATH = '/user-access/user-access-control';
const EXPORT_PAGE_SIZE = 100;

/*
 * This function is used to define the loadAllRoles type.
*/
const loadAllRoles = async (search: string) => {
  const first = await roleApi.list({ page: 1, pageSize: EXPORT_PAGE_SIZE, search: search || undefined });
  const rows = [...(first.data ?? [])];
  const pages = Math.max(1, Math.ceil((first.total ?? rows.length) / EXPORT_PAGE_SIZE));
  for (let current = 2; current <= pages; current += 1) {
    const next = await roleApi.list({
      page: current,
      pageSize: EXPORT_PAGE_SIZE,
      search: search || undefined,
    });
    rows.push(...(next.data ?? []));
  }
  return rows;
};

/*
 * This function is used to define the rolesExport type.
*/
const rolesExport = (rows: RoleRecord[], search: string): ReportExportInput => ({
  title: 'Role',
  fileName: 'roles-list',
  meta: [
    ['Total roles', String(rows.length)],
    ...(search ? ([['Search', search]] as [string, string][]) : []),
  ],
  columns: [
    { header: 'S.No', align: 'center' },
    { header: 'Role Code' },
    { header: 'Role' },
    { header: 'Description' },
    { header: 'Status', align: 'center' },
  ],
  rows: rows.map((row, index) => [
    index + 1,
    row.roleCode,
    row.roleName,
    row.description || '—',
    row.isActive ? 'Active' : 'Inactive',
  ]),
});

/*
 * This function is used to define the RolePage type.
*/
export default function RolePage() {
  const navigate = useNavigate();
  const { canExport } = useListPermissions(LIST_PATH);
  const filtersRef = useRef<Record<string, string>>({});
  const [total, setTotal] = useState(0);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  const runExport = async (kind: 'pdf' | 'excel') => {
    setExporting(kind);
    try {
      const search = filtersRef.current.search || '';
      const rows = await loadAllRoles(search);
      if (!rows.length) {
        notifyWarning('Export', 'No roles available to export.');
        return;
      }
      const input = rolesExport(rows, search);
      if (kind === 'pdf') exportReportPdf(input);
      else exportReportExcel(input);
      notifySuccess('Export', `Roles exported to ${kind === 'pdf' ? 'PDF' : 'Excel'}.`);
    } catch (err: unknown) {
      notifyError('Export failed', getApiMessage(err, 'Unable to export roles.'));
    } finally {
      setExporting(null);
    }
  };

  return (
    <MasterCrudList<RoleRecord>
      classic
      icon={<Shield size={18} />}
      title="Role"
      entityLabel="role"
      basePath={LIST_PATH}
      addLabel="Add Role"
      filters={[
        {
          key: 'search',
          label: 'Search',
          type: 'text',
          placeholder: 'Role code, name or description',
        },
      ]}
      load={async ({ page, pageSize, filters }) => {
        filtersRef.current = filters;
        const result = await roleApi.list({
          page,
          pageSize,
          search: filters.search || undefined,
        });
        setTotal(result.total ?? 0);
        return result;
      }}
      summary={
        canExport ? (
        <>
          <button
            type="button"
            className="cg-list-add-btn"
            onClick={() => void runExport('excel')}
            disabled={exporting !== null || total === 0}
            title="Download the filtered roles as Excel"
          >
            {exporting === 'excel' ? (
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            ) : (
              <Download size={14} />
            )}
            Excel
          </button>
          <button
            type="button"
            className="cg-list-add-btn"
            onClick={() => void runExport('pdf')}
            disabled={exporting !== null || total === 0}
            title="Download the filtered roles as PDF"
          >
            {exporting === 'pdf' ? (
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            ) : (
              <FileDown size={14} />
            )}
            PDF
          </button>
        </>
        ) : null
      }
      columns={[
        { header: 'Role Code', render: (row) => row.roleCode },
        { header: 'Role', render: (row) => row.roleName },
        {
          header: 'Description',
          className: 'mc-col-wrap',
          render: (row) => row.description || '—',
        },
        {
          header: 'Permissions',
          className: 'is-center',
          render: (row) => (
            <button
              type="button"
              className="cg-action-btn is-view"
              title={`Permissions for ${row.roleName}`}
              aria-label={`Permissions for ${row.roleName}`}
              onClick={() => navigate(`${PERMISSION_PATH}?roleId=${row.roleID}`)}
            >
              <KeyRound size={14} />
            </button>
          ),
        },
      ]}
      idOf={(row) => row.roleID}
      nameOf={(row) => row.roleName}
      statusOf={(row) => (row.isActive ? 'Active' : 'Inactive')}
      activate={(id) => roleApi.activate(id)}
      deactivate={(id) => roleApi.deactivate(id)}
      remove={(id) => roleApi.remove(id)}
    />
  );
}
