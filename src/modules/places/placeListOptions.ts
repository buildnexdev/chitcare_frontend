/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place list options for the places.
 */
import { useEffect, useState } from 'react';
import type { MasterFilter } from '../../components/masters/MasterCrudList';
import { branchApi } from '../../services/branchService';
import { placeCountryApi, type PlaceStatus } from '../../services/placeService';

/*
 * This function is used to define the Option type.
*/
type Option = { value: string; label: string };

/*
 * This function is used to define the useCountryFilter type.
*/
export function useCountryFilter(): MasterFilter {
  const [options, setOptions] = useState<Option[]>([]);
  useEffect(() => {
    void placeCountryApi
      .list({ page: 1, pageSize: 100 })
      .then((result) =>
        setOptions(
          (result.data ?? []).map((c) => ({ value: String(c.countryId), label: c.countryName }))
        )
      )
      .catch(() => setOptions([]));
  }, []);
  return { key: 'countryId', label: 'Country', type: 'select', allLabel: 'All Countries', options };
}

/*
 * This function is used to define the useBranchFilter type.
*/
export function useBranchFilter(): MasterFilter {
  const [options, setOptions] = useState<Option[]>([]);
  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) =>
        setOptions(
          (result.data ?? []).map((b) => ({ value: String(b.branchID), label: b.branchName }))
        )
      )
      .catch(() => setOptions([]));
  }, []);
  return { key: 'branchId', label: 'Branch', type: 'select', allLabel: 'All Branches', options };
}

export const STATUS_FILTER: MasterFilter = {
  key: 'status',
  label: 'Status',
  type: 'select',
  allLabel: 'All Status',
  options: [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
  ],
};

/*
 * This function is used to define the placeStatusActions type.
*/
export const placeStatusActions = (api: {
  patchStatus: (id: number, status?: PlaceStatus) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
}) => ({
  activate: (id: number) => api.patchStatus(id, 'Active'),
  deactivate: (id: number) => api.patchStatus(id, 'Inactive'),
  remove: (id: number) => api.remove(id),
});

/*
 * This function is used to define the idFilter type.
*/
export const idFilter = (value: string | undefined) => (value ? Number(value) : undefined);
