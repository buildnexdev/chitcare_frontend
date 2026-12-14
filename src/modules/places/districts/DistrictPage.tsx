/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the district page for the places districts.
 */
import { Building } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeDistrictApi, type PlaceDistrictRecord } from '../../../services/placeService';
import { idFilter, placeStatusActions, STATUS_FILTER, useCountryFilter } from '../placeListOptions';

/*
 * This function is used to define the DistrictPage type.
*/
export default function DistrictPage() {
  const countryFilter = useCountryFilter();
  return (
    <MasterCrudList<PlaceDistrictRecord>
      icon={<Building size={18} />}
      title="Districts"
      entityLabel="district"
      basePath="/places/districts"
      addLabel="Add District"
      hasView
      filters={[
        countryFilter,
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'District, state or code' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeDistrictApi.list({
          page,
          pageSize,
          countryId: idFilter(filters.countryId),
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'District',
          render: (row) => <MasterStack title={row.districtName} sub={row.districtCode} />,
        },
        { header: 'State', render: (row) => row.stateName || '—' },
        { header: 'Country', render: (row) => row.countryName || '—' },
        { header: 'Cities', className: 'is-num', render: (row) => row.cityCount },
      ]}
      idOf={(row) => row.districtId}
      nameOf={(row) => row.districtName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeDistrictApi)}
    />
  );
}
