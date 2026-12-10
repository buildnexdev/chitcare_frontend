/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 10/12/2026
 * @description This file contains the page for the suit cause management.
 */
import { ClipboardList } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { suitCauseApi, type SuitCauseRecord } from '../../../services/suitCauseService';

/*
 * This function is used to define the SuitCausePage component.
*/
export default function SuitCausePage() {
  return (
    <MasterCrudList<SuitCauseRecord>
      icon={<ClipboardList size={18} />}
      title="Suit Causes"
      entityLabel="suit cause"
      basePath="/suite-file-masters/suit-causes"
      addLabel="Add Suit Cause"
      hasView
      filters={[
        { key: 'search', label: 'Search', type: 'text', placeholder: 'Suit cause or description' },
      ]}
      load={({ page, pageSize, filters: applied }) =>
        suitCauseApi.list({ page, pageSize, search: applied.search || undefined })
      }
      columns={[
        {
          header: 'Suit Cause',
          render: (row) => <MasterStack title={row.suitCauseName} sub={row.suitCauseCode} />,
        },
        {
          header: 'Description',
          className: 'mc-col-wrap',
          render: (row) => row.description || '—',
        },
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
