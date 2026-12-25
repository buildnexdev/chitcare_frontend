/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Suit Causes list matched to the Chit Group Entry List.
 */
import { ClipboardList } from 'lucide-react';
import { useCallback, useState } from 'react';
import { suitCauseApi, type SuitCauseRecord } from '../../../services/suitCauseService';
import SuiteFileList, { StackCell } from '../SuiteFileList';

export default function SuitCausePage() {
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ status: '' });

  const load = useCallback(
    ({ page, pageSize, search }: { page: number; pageSize: number; search: string }) =>
      suitCauseApi.list({
        page,
        pageSize,
        status: applied.status || undefined,
        search: search || undefined,
      }),
    [applied]
  );

  return (
    <SuiteFileList<SuitCauseRecord>
      icon={<ClipboardList size={18} />}
      title="Suit Causes"
      entityLabel="suit cause"
      basePath="/suite-file-masters/suit-causes"
      addLabel="Add Suit Cause"
      searchPlaceholder="Suit cause or description"
      emptyText="No suit causes found for the selected filters."
      reloadKey={applied.status}
      onApplyFilters={() => setApplied({ status })}
      filters={
        <label className="cg-filter-field">
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </label>
      }
      load={load}
      columns={[
        {
          header: 'Suit Cause',
          render: (row) => <StackCell title={row.suitCauseName} sub={row.suitCauseCode} />,
        },
        { header: 'Description', render: (row) => row.description || '—' },
      ]}
      idOf={(row) => row.suitCauseId}
      nameOf={(row) => row.suitCauseName}
      statusOf={(row) => row.status ?? ''}
      activate={suitCauseApi.activate}
      deactivate={suitCauseApi.deactivate}
      remove={suitCauseApi.remove}
    />
  );
}
