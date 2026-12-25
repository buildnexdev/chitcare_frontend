/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Banks list matched to the Chit Group Entry List.
 */
import { Landmark } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BANK_TYPES, bankApi, type BankRecord } from '../../services/bankService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import SuiteFileList, { StackCell } from '../suiteFileMasters/SuiteFileList';

export default function BankPage() {
  /* Use params */
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [bankType, setBankType] = useState('');
  const [branchId, setBranchId] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ bankType: '', branchId: '', status: '' });

  /* Load branches */
  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  /* Load banks */
  const load = useCallback(
    ({ page, pageSize, search }: { page: number; pageSize: number; search: string }) =>
      bankApi.list({
        page,
        pageSize,
        search: search || undefined,
        bankType: applied.bankType || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        status: applied.status || undefined,
      }),
    [applied]
  );

  return (
    <SuiteFileList<BankRecord>
      icon={<Landmark size={18} />}
      title="Banks"
      entityLabel="bank"
      basePath="/masters/banks"
      addLabel="Add Bank"
      searchPlaceholder="Code, name or IFSC"
      emptyText="No banks found for the selected filters."
      reloadKey={`${applied.bankType}|${applied.branchId}|${applied.status}`}
      onApplyFilters={() => setApplied({ bankType, branchId, status })}
      filters={
        <>
          <label className="cg-filter-field">
            <span>Bank Type</span>
            <select value={bankType} onChange={(event) => setBankType(event.target.value)}>
              <option value="">All Bank Types</option>
              {BANK_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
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
            <span>Status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>
        </>
      }
      load={load}
      columns={[
        {
          header: 'Bank',
          render: (row) => <StackCell title={row.bankName} sub={row.bankCode} />,
        },
        {
          header: 'IFSC',
          render: (row) => row.ifscCode,
        },
        {
          header: 'Branch',
          render: (row) => row.bankBranchName,
        },
        {
          header: 'Address',
          render: (row) => row.branchAddress || '—',
        },
        {
          header: 'MICR',
          render: (row) => row.micrCode || '—',
        },
      ]}
      idOf={(row) => row.bankId}
      nameOf={(row) => row.bankName}
      statusOf={(row) => row.status}
      activate={bankApi.toggleStatus}
      deactivate={bankApi.toggleStatus}
      remove={bankApi.remove}
    />
  );
}
