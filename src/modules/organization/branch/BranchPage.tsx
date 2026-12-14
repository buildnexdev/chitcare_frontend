/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the branch page for the organization branch.
 */
import { Building2, Download } from 'lucide-react';
import { useRef, useState } from 'react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { notifyError, notifySuccess, notifyWarning } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import './branch-ui.css';

const LIST_PATH = '/organization/branch-management';
const EXPORT_PAGE_SIZE = 100;

/*
 * This function is used to define the countIds type.
*/
const countIds = (value: string | null | undefined) =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean).length;

/*
 * This function is used to define the escapeCsv type.
*/
const escapeCsv = (value: unknown) => {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

/*
 * This function is used to define the downloadBranchesExcel type.
*/
const downloadBranchesExcel = (rows: BranchRecord[]) => {
  const headers = [
    'Branch Code',
    'Branch Name',
    'Address 1',
    'Address 2',
    'Address 3',
    'City',
    'District',
    'State',
    'Country',
    'Pin Code',
    'Phone Number',
    'Email',
    'Manager',
    'Is Active',
    'Created By',
    'Updated By',
  ];
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      [
        row.branchCode,
        row.branchName,
        row.branchAddressLine1,
        row.branchAddressLine2,
        row.branchAddressLine3,
        row.branchCity,
        row.branchDistrict,
        row.branchState,
        row.branchCountry,
        row.branchPincode,
        row.branchPhoneNumber,
        row.branchMailId,
        row.managerName,
        row.isActive ? 'Active' : 'Inactive',
        row.createdByName,
        row.updatedByName,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `branches-list-${new Date().toISOString().slice(0, 10)}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
};

/*
 * This function is used to define the toUpdatePayload type.
*/
const toUpdatePayload = (row: BranchRecord, isActive: boolean) => ({
  branchCode: row.branchCode,
  branchName: row.branchName,
  branchPhoneNumber: row.branchPhoneNumber,
  branchMailId: row.branchMailId,
  branchAddressLine1: row.branchAddressLine1,
  branchAddressLine2: row.branchAddressLine2,
  branchAddressLine3: row.branchAddressLine3,
  branchPincode: row.branchPincode,
  branchCity: row.branchCity,
  branchState: row.branchState,
  branchCountry: row.branchCountry,
  branchDistrict: row.branchDistrict,
  branchAccount: row.branchAccount,
  bankAccount: row.bankAccount,
  branchManagerID: row.branchManagerID,
  isActive,
  isPublish: row.isPublish,
});

/*
 * This function is used to define the BranchPage type.
*/
export default function BranchPage() {
  const rowsRef = useRef(new Map<number, BranchRecord>());
  const filtersRef = useRef<Record<string, string>>({});
  const [total, setTotal] = useState(0);
  const [exporting, setExporting] = useState(false);

  const setActive = async (id: number, isActive: boolean) => {
    const row = rowsRef.current.get(id) ?? (await branchApi.get(id));
    await branchApi.update(id, toUpdatePayload(row, isActive));
  };

  const exportExcel = async () => {
    setExporting(true);
    try {
      const params = {
        search: filtersRef.current.search || undefined,
        status: filtersRef.current.status || undefined,
      };
      const first = await branchApi.list({ page: 1, pageSize: EXPORT_PAGE_SIZE, ...params });
      const allRows = [...(first.data ?? [])];
      const pages = Math.max(1, Math.ceil((first.total ?? allRows.length) / EXPORT_PAGE_SIZE));
      for (let current = 2; current <= pages; current += 1) {
        const next = await branchApi.list({ page: current, pageSize: EXPORT_PAGE_SIZE, ...params });
        allRows.push(...(next.data ?? []));
      }
      if (!allRows.length) {
        notifyWarning('Excel download', 'No branch records available to download.');
        return;
      }
      downloadBranchesExcel(allRows);
      notifySuccess('Excel download', 'Branches exported successfully.');
    } catch (err: unknown) {
      notifyError('Excel download failed', getApiMessage(err, 'Unable to download Excel file.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <MasterCrudList<BranchRecord>
      icon={<Building2 size={18} />}
      title="Branches List"
      entityLabel="branch"
      basePath={LIST_PATH}
      addLabel="Add Branch"
      hasView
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
          placeholder: 'Code, name, city, phone or email',
        },
      ]}
      load={async ({ page, pageSize, filters }) => {
        filtersRef.current = filters;
        const result = await branchApi.list({
          page,
          pageSize,
          search: filters.search || undefined,
          status: filters.status || undefined,
        });
        rowsRef.current = new Map((result.data ?? []).map((row) => [row.branchID, row]));
        setTotal(result.total ?? 0);
        return result;
      }}
      summary={
        <div className="br-list-toolbar">
          <span>Utilities → Branch Entry List</span>
          <button
            type="button"
            className="btn btn-outline-success btn-sm"
            onClick={() => void exportExcel()}
            disabled={exporting || total === 0}
            title="Download the filtered branches as Excel"
          >
            {exporting ? (
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            ) : (
              <Download size={14} />
            )}
            Excel Download
          </button>
        </div>
      }
      columns={[
        {
          header: 'Branch',
          render: (row) => <MasterStack title={row.branchName} sub={row.branchCode} />,
        },
        {
          header: 'Location',
          className: 'mc-col-wrap',
          render: (row) => (
            <MasterStack
              title={row.branchCity || '—'}
              sub={
                [row.branchDistrict, row.branchState, row.branchPincode]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
            />
          ),
        },
        {
          header: 'Contact',
          render: (row) => (
            <MasterStack
              title={row.branchPhoneNumber || '—'}
              sub={row.branchMailId || undefined}
            />
          ),
        },
        {
          header: 'Manager',
          render: (row) =>
            row.managerName ? (
              <MasterStack title={row.managerName} sub={row.managerCode || undefined} />
            ) : (
              '—'
            ),
        },
        {
          header: 'Accounts',
          render: (row) => {
            const bank = countIds(row.bankAccount);
            const branch = countIds(row.branchAccount);
            return (
              <div className="br-badges">
                <span className={`mc-badge${bank ? '' : ' is-muted'}`}>Bank {bank}</span>
                <span className={`mc-badge${branch ? '' : ' is-muted'}`}>Branch {branch}</span>
              </div>
            );
          },
        },
        {
          header: 'Updated By',
          render: (row) => (
            <MasterStack
              title={row.updatedByName || '—'}
              sub={row.createdByName ? `Created by ${row.createdByName}` : undefined}
            />
          ),
        },
      ]}
      idOf={(row) => row.branchID}
      nameOf={(row) => row.branchName}
      statusOf={(row) => (row.isActive ? 'Active' : 'Inactive')}
      activate={(id) => setActive(id, true)}
      deactivate={(id) => setActive(id, false)}
    />
  );
}
