/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the city page for the places cities.
 */
import { Building2 } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeCityApi, type PlaceCityRecord } from '../../../services/placeService';
import { idFilter, placeStatusActions, STATUS_FILTER, useCountryFilter } from '../placeListOptions';

/*
 * This function is used to define the CityPage type.
*/
export default function CityPage() {
  const countryFilter = useCountryFilter();
  return (
    <MasterCrudList<PlaceCityRecord>
      icon={<Building2 size={18} />}
      title="Cities"
      entityLabel="city"
      basePath="/places/cities"
      addLabel="Add City"
      hasView
      filters={[
        countryFilter,
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'City, pincode or district' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeCityApi.list({
          page,
          pageSize,
          countryId: idFilter(filters.countryId),
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'City',
          render: (row) => (
            <MasterStack
              title={row.cityName}
              sub={[row.cityCode, row.cityShortCode].filter(Boolean).join(' · ')}
            />
          ),
        },
        { header: 'Pincode', render: (row) => row.pincode || '—' },
        {
          header: 'District / State',
          render: (row) => (
            <MasterStack title={row.districtName || '—'} sub={row.stateName ?? undefined} />
          ),
        },
        { header: 'Routes', className: 'is-num', render: (row) => row.routeCount },
        { header: 'Areas', className: 'is-num', render: (row) => row.areaCount },
      ]}
      idOf={(row) => row.cityId}
      nameOf={(row) => row.cityName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeCityApi)}
    />
  );
}
