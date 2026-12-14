/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the country page for the places countries.
 */
import { Globe2 } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../../components/masters/MasterCrudList';
import { placeCountryApi, type PlaceCountryRecord } from '../../../services/placeService';
import { placeStatusActions, STATUS_FILTER } from '../placeListOptions';

/*
 * This function is used to define the CountryPage type.
*/
export default function CountryPage() {
  return (
    <MasterCrudList<PlaceCountryRecord>
      icon={<Globe2 size={18} />}
      title="Countries"
      entityLabel="country"
      basePath="/places/countries"
      addLabel="Add Country"
      hasView
      filters={[
        STATUS_FILTER,
        { key: 'search', label: 'Search', type: 'text', placeholder: 'Country name or code' },
      ]}
      load={({ page, pageSize, filters }) =>
        placeCountryApi.list({
          page,
          pageSize,
          status: filters.status || undefined,
          search: filters.search || undefined,
        })
      }
      columns={[
        {
          header: 'Country',
          render: (row) => <MasterStack title={row.countryName} sub={row.countryCode} />,
        },
        { header: 'States', className: 'is-num', render: (row) => row.stateCount },
        { header: 'Districts', className: 'is-num', render: (row) => row.districtCount },
        { header: 'Cities', className: 'is-num', render: (row) => row.cityCount },
      ]}
      idOf={(row) => row.countryId}
      nameOf={(row) => row.countryName}
      statusOf={(row) => row.status}
      {...placeStatusActions(placeCountryApi)}
    />
  );
}
