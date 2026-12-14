/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place area page for the places areas.
 */
import { MapPinned } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeAreaApi, type PlaceAreaRecord } from '../../../services/placeService';
import { idFilter, placeStatusActions, STATUS_FILTER, useBranchFilter } from '../placeListOptions';

/*
 * This function is used to define the PlaceAreaPage type.
*/
export default function PlaceAreaPage() {
  const branchFilter = useBranchFilter();
  return (
    <MasterCrudList<PlaceAreaRecord>
      icon={<MapPinned size={18} />}
      title="Areas"
      entityLabel="area"
      basePath="/places/areas"
      addLabel="Add Area"
      hasView
      filters={[
        branchFilter,
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'Area, route or pincode' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeAreaApi.list({
          page,
          pageSize,
          branchId: idFilter(filters.branchId),
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'Area',
          render: (row) => <MasterStack title={row.areaName} sub={row.areaCode} />,
        },
        { header: 'Route', render: (row) => row.routeName || '—' },
        { header: 'Branch', render: (row) => row.branchName || '—' },
        { header: 'City', render: (row) => row.cityName || '—' },
        { header: 'Pincode', render: (row) => row.pincode || '—' },
      ]}
      idOf={(row) => row.areaId}
      nameOf={(row) => row.areaName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeAreaApi)}
    />
  );
}
