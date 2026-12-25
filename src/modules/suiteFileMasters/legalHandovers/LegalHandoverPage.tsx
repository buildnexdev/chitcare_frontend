/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Legal Handovers list matched to the Chit Group Entry List.
 */
import { FileText } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  HANDOVER_STATUSES,
  legalHandoverApi,
  type LegalHandoverRecord,
} from '../../../services/legalHandoverService';
import SuiteFileList, { StackCell } from '../SuiteFileList';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const money = (value: number | null | undefined) =>
  `₹ ${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const chitRef = (row: LegalHandoverRecord) => {
  const group = row.chitGroupCode || row.chitGroupName || '';
  const chit = row.chitNumber || '';
  if (group && chit) return `${group} - ${chit}`;
  return group || chit || '—';
};

export default function LegalHandoverPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [chitGroupId, setChitGroupId] = useState('');
  const [handoverStatus, setHandoverStatus] = useState('');
  const [applied, setApplied] = useState({ branchId: '', chitGroupId: '', handoverStatus: '' });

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

  const load = useCallback(
    ({ page, pageSize, search }: { page: number; pageSize: number; search: string }) =>
      legalHandoverApi.list({
        page,
        pageSize,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        handoverStatus: applied.handoverStatus || undefined,
        search: search || undefined,
      }),
    [applied]
  );

  return (
    <SuiteFileList<LegalHandoverRecord>
      icon={<FileText size={18} />}
      title="Legal Handovers"
      entityLabel="legal handover"
      basePath="/suite-file-masters/legal-handovers"
      addLabel="Hand Over To Legal"
      searchPlaceholder="Reference, name or chit no"
      emptyText="No legal handovers found for the selected filters."
      reloadKey={`${applied.branchId}|${applied.chitGroupId}|${applied.handoverStatus}`}
      onApplyFilters={() => setApplied({ branchId, chitGroupId, handoverStatus })}
      filters={
        <>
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
            <span>Chit Group</span>
            <select value={chitGroupId} onChange={(event) => setChitGroupId(event.target.value)}>
              <option value="">All Groups</option>
              {groups.map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupCode}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Status</span>
            <select value={handoverStatus} onChange={(event) => setHandoverStatus(event.target.value)}>
              <option value="">All Status</option>
              {HANDOVER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </>
      }
      load={load}
      columns={[
        {
          header: 'Reference',
          render: (row) => <StackCell title={row.handoverReference} sub={formatDate(row.handoverDate)} />,
        },
        {
          header: 'Subscriber',
          render: (row) => <StackCell title={row.subscriberName} sub={chitRef(row)} />,
        },
        { header: 'Agmt. Date', render: (row) => formatDate(row.chitAgreementDate) },
        { header: 'Decl. Date', render: (row) => formatDate(row.declarationDate) },
        { header: 'Claim Amount', className: 'is-num', render: (row) => money(row.totalClaimAmount) },
      ]}
      idOf={(row) => row.handoverId}
      nameOf={(row) => row.handoverReference || row.subscriberName}
      statusOf={(row) => row.handoverStatus ?? ''}
      remove={legalHandoverApi.remove}
    />
  );
}
