/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the state page for the places states.
 */
import { Map } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeStateApi, type PlaceStateRecord } from '../../../services/placeService';
import { idFilter, placeStatusActions, STATUS_FILTER, useCountryFilter } from '../placeListOptions';

/*
 * This function is used to define the StatePage type.
*/
export default function StatePage() {
  const countryFilter = useCountryFilter();
  return (
    <MasterCrudList<PlaceStateRecord>
      icon={<Map size={18} />}
      title="States"
      entityLabel="state"
      basePath="/places/states"
      addLabel="Add State"
      hasView
      filters={[
        countryFilter,
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'State name or code' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeStateApi.list({
          page,
          pageSize,
          countryId: idFilter(filters.countryId),
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'State',
          render: (row) => <MasterStack title={row.stateName} sub={row.stateCode} />,
        },
        { header: 'Country', render: (row) => row.countryName || '—' },
        { header: 'Districts', className: 'is-num', render: (row) => row.districtCount },
        { header: 'Cities', className: 'is-num', render: (row) => row.cityCount },
      ]}
      idOf={(row) => row.stateId}
      nameOf={(row) => row.stateName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeStateApi)}
    />
  );
}
