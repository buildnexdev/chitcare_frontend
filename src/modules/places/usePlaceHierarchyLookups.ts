/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the use place hierarchy lookups for the places.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  placeCityApi,
  placeCountryApi,
  placeDistrictApi,
  placeRouteApi,
  placeStateApi,
  type PlaceCityRecord,
  type PlaceCountryRecord,
  type PlaceDistrictRecord,
  type PlaceRouteRecord,
  type PlaceStateRecord,
} from '../../services/placeService';

/*
 * This function is used to define the HierarchyLevel type.
*/
type HierarchyLevel = 'country' | 'state' | 'district' | 'city' | 'route' | 'area';

/*
 * This function is used to define the usePlaceHierarchyLookups type.
*/
export function usePlaceHierarchyLookups(
  level: HierarchyLevel,
  selected: {
    countryId: string;
    stateId: string;
    districtId: string;
    cityId: string;
  }
) {
  const [countries, setCountries] = useState<PlaceCountryRecord[]>([]);
  const [states, setStates] = useState<PlaceStateRecord[]>([]);
  const [districts, setDistricts] = useState<PlaceDistrictRecord[]>([]);
  const [cities, setCities] = useState<PlaceCityRecord[]>([]);
  const [routes, setRoutes] = useState<PlaceRouteRecord[]>([]);

  const loadCountries = useCallback(async () => {
    try {
      const result = await placeCountryApi.list({ page: 1, pageSize: 200, status: 'Active' });
      setCountries(result.data);
    } catch {
      setCountries([]);
    }
  }, []);

  const loadStates = useCallback(async (countryId?: string) => {
    if (!countryId) {
      setStates([]);
      return;
    }
    try {
      const result = await placeStateApi.list({
        page: 1,
        pageSize: 200,
        status: 'Active',
        countryId: Number(countryId),
      });
      setStates(result.data);
    } catch {
      setStates([]);
    }
  }, []);

  const loadDistricts = useCallback(async (countryId?: string, stateId?: string) => {
    if (!countryId || !stateId) {
      setDistricts([]);
      return;
    }
    try {
      const result = await placeDistrictApi.list({
        page: 1,
        pageSize: 200,
        status: 'Active',
        countryId: Number(countryId),
        stateId: Number(stateId),
      });
      setDistricts(result.data);
    } catch {
      setDistricts([]);
    }
  }, []);

  const loadCities = useCallback(
    async (countryId?: string, stateId?: string, districtId?: string) => {
      if (!countryId || !stateId || !districtId) {
        setCities([]);
        return;
      }
      try {
        const result = await placeCityApi.list({
          page: 1,
          pageSize: 200,
          status: 'Active',
          countryId: Number(countryId),
          stateId: Number(stateId),
          districtId: Number(districtId),
        });
        setCities(result.data);
      } catch {
        setCities([]);
      }
    },
    []
  );

  const loadRoutes = useCallback(async (cityId?: string) => {
    if (!cityId) {
      setRoutes([]);
      return;
    }
    try {
      const result = await placeRouteApi.list({
        page: 1,
        pageSize: 200,
        status: 'Active',
        cityId: Number(cityId),
      });
      setRoutes(result.data);
    } catch {
      setRoutes([]);
    }
  }, []);

  useEffect(() => {
    void loadCountries();
  }, [loadCountries]);

  useEffect(() => {
    if (level === 'country') return;
    void loadStates(selected.countryId);
  }, [level, loadStates, selected.countryId]);

  useEffect(() => {
    if (level === 'country' || level === 'state') return;
    void loadDistricts(selected.countryId, selected.stateId);
  }, [level, loadDistricts, selected.countryId, selected.stateId]);

  useEffect(() => {
    if (level === 'country' || level === 'state' || level === 'district') return;
    void loadCities(selected.countryId, selected.stateId, selected.districtId);
  }, [level, loadCities, selected.countryId, selected.districtId, selected.stateId]);

  useEffect(() => {
    if (level !== 'route' && level !== 'area') return;
    void loadRoutes(selected.cityId);
  }, [level, loadRoutes, selected.cityId]);

  return { countries, states, districts, cities, routes };
}