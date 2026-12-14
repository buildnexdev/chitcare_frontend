/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the standard narration list page for the standard narrations.
 */
import { MessageSquareText } from 'lucide-react';
import MasterCrudList from '../../components/masters/MasterCrudList';
import {
  standardNarrationApi,
  type StandardNarrationRecord,
} from '../../services/standardNarrationService';

/*
 * This function is used to define the StandardNarrationListPage type.
*/
export default function StandardNarrationListPage() {
  return (
    <MasterCrudList<StandardNarrationRecord>
      icon={<MessageSquareText size={18} />}
      title="Standard Narrations"
      entityLabel="standard narration"
      basePath="/masters/standard-narrations"
      load={({ page, pageSize }) => standardNarrationApi.list({ page, pageSize })}
      columns={[
        {
          header: 'Narration',
          render: (row) => (
            <span className="mc-text-clip" title={row.narrationTemplate}>
              {row.narrationTemplate}
            </span>
          ),
        },
        { header: 'Account Name', render: (row) => row.accountName ?? '—' },
      ]}
      idOf={(row) => row.narrationId}
      nameOf={(row) =>
        row.narrationTemplate.length > 60
          ? `${row.narrationTemplate.slice(0, 60)}…`
          : row.narrationTemplate
      }
      statusOf={(row) => row.status ?? ''}
      activate={standardNarrationApi.activate}
      deactivate={standardNarrationApi.deactivate}
      remove={standardNarrationApi.remove}
    />
  );
}
