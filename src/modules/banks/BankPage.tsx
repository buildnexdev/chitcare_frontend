/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank page for the banks.
 */
import { Landmark } from 'lucide-react';
import { useEffect, useState } from 'react';
import MasterCrudList, { MasterStack } from '../../components/masters/MasterCrudList';
import {
  BANK_TYPES,
  bankApi,
  type BankRecord,
} from '../../services/bankService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { bankMoney } from './bankForm';

/*
 * This function is used to define the toOptions type.
*/
const toOptions = (items: readonly string[]) => items.map((item) => ({ value: item, label: item }));

/*
 * This function is used to define the branchLabel type.
*/
const branchLabel = (row: BankRecord) =>
  row.branchScope === 'All Branches'
    ? 'All branches'
    : row.branchNames || row.defaultBranchName || `Selected (${row.branchCount})`;

/*
 * This function is used to define the BankPage type.
*/
export default function BankPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 100 })
      .then((result) => setBranches(result.data))
      .catch(() => setBranches([]));
  }, []);

  return (
    <MasterCrudList<BankRecord>
      icon={<Landmark size={18} />}
      title="Banks"
      entityLabel="bank"
      basePath="/masters/banks"
      addLabel="Add Bank"
      hasView
      filters={[
        {
          key: 'bankType',
          label: 'Bank Type',
          type: 'select',
          allLabel: 'All Bank Types',
          options: toOptions(BANK_TYPES),
        },
        {
          key: 'branchId',
          label: 'Branch',
          type: 'select',
          allLabel: 'All Branches',
          options: branches.map((item) => ({
            value: String(item.branchID),
            label: item.branchName,
          })),
        },
        {
          key: 'status',
          label: 'Status',
          type: 'select',
          allLabel: 'All Status',
          options: toOptions(['Active', 'Inactive']),
        },
        { key: 'search', label: 'Search', type: 'text', placeholder: 'Code, name, holder or IFSC' },
      ]}
      load={async ({ page, pageSize, filters }) => {
        const result = await bankApi.list({
          page,
          pageSize,
          search: filters.search || undefined,
          bankType: filters.bankType || undefined,
          branchId: filters.branchId ? Number(filters.branchId) : undefined,
          status: filters.status || undefined,
        });
        return result;
      }}
      columns={[
        {
          header: 'Bank',
          render: (row) => <MasterStack title={row.bankName} sub={row.bankCode} />,
        },
        {
          header: 'Account',
          render: (row) => (
            <MasterStack
              title={row.accountHolderName}
              sub={`${row.accountNumberMasked ?? '—'} · ${row.accountType}`}
            />
          ),
        },
        {
          header: 'IFSC / Branch',
          render: (row) => <MasterStack title={row.ifscCode} sub={row.bankBranchName} />,
        },
        { header: 'Applies To', className: 'mc-col-wrap', render: branchLabel },
        {
          header: 'Ledger',
          className: 'mc-col-wrap',
          render: (row) =>
            row.linkedLedgerAccountCode
              ? `${row.linkedLedgerAccountCode} — ${row.linkedLedgerAccountName}`
              : (row.linkedLedgerAccountName ?? '—'),
        },
        {
          header: 'Balance',
          className: 'is-num',
          render: (row) => bankMoney(row.currentBalance),
        },
        {
          header: 'Reconciliation',
          render: (row) => (
            <span className={`mc-badge ${row.reconciliationRequired ? 'is-success' : 'is-muted'}`}>
              {row.reconciliationRequired ? 'Enabled' : 'Disabled'}
            </span>
          ),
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
