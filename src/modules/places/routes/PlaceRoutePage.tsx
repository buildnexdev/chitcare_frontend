/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place route page for the places routes.
 */
import { Route } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeRouteApi, type PlaceRouteRecord } from '../../../services/placeService';
import { idFilter, placeStatusActions, STATUS_FILTER, useBranchFilter } from '../placeListOptions';

/*
 * This function is used to define the PlaceRoutePage type.
*/
export default function PlaceRoutePage() {
  const branchFilter = useBranchFilter();
  return (
    <MasterCrudList<PlaceRouteRecord>
      icon={<Route size={18} />}
      title="Routes"
      entityLabel="route"
      basePath="/places/routes"
      addLabel="Add Route"
      hasView
      filters={[
        branchFilter,
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'Route name or code' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeRouteApi.list({
          page,
          pageSize,
          branchId: idFilter(filters.branchId),
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'Route',
          render: (row) => <MasterStack title={row.routeName} sub={row.routeCode} />,
        },
        { header: 'Branch', render: (row) => row.branchName || 'All branches' },
        { header: 'City', render: (row) => row.cityName || '—' },
        { header: 'Areas', className: 'is-num', render: (row) => row.areaCount },
      ]}
      idOf={(row) => row.routeId}
      nameOf={(row) => row.routeName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeRouteApi)}
    />
  );
}
