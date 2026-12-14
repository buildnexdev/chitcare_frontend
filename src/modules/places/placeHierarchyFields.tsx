/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place hierarchy fields for the places.
 */
import { Field } from 'formik';
import { useState, type ChangeEvent } from 'react';
import { MasterFieldError, ReqLabel } from '../../components/masters/MasterForm';
import { usePlaceHierarchyLookups } from './usePlaceHierarchyLookups';

/*
 * This function is used to define the PlaceHierarchySelection type.
*/
export type PlaceHierarchySelection = {
  countryId: string;
  stateId: string;
  districtId: string;
  cityId: string;
};

/*
 * This function is used to define the Level type.
*/
type Level = 'state' | 'district' | 'city' | 'route' | 'area';

export const PLACE_COL = 'col-12 col-md-6 col-lg-4';

/*
 * This function is used to define the PlaceHierarchyFields type.
*/
export function PlaceHierarchyFields({
  level,
  initial,
  setFieldValue,
  readOnly,
  includeRoute,
}: {
  level: Level;
  initial: PlaceHierarchySelection;
  setFieldValue: (field: string, value: string) => void;
  readOnly: boolean;
  includeRoute?: boolean;
}) {
  const [hierarchy, setHierarchy] = useState(initial);
  const { countries, states, districts, cities, routes } = usePlaceHierarchyLookups(level, hierarchy);

  const onCountry = (e: ChangeEvent<HTMLSelectElement>) => {
    const countryId = e.target.value;
    setHierarchy({ countryId, stateId: '', districtId: '', cityId: '' });
    void setFieldValue('countryId', countryId);
    void setFieldValue('stateId', '');
    void setFieldValue('districtId', '');
    void setFieldValue('cityId', '');
    if (includeRoute) void setFieldValue('routeId', '');
  };

  const onState = (e: ChangeEvent<HTMLSelectElement>) => {
    const stateId = e.target.value;
    setHierarchy({ ...hierarchy, stateId, districtId: '', cityId: '' });
    void setFieldValue('stateId', stateId);
    void setFieldValue('districtId', '');
    void setFieldValue('cityId', '');
    if (includeRoute) void setFieldValue('routeId', '');
  };

  const onDistrict = (e: ChangeEvent<HTMLSelectElement>) => {
    const districtId = e.target.value;
    setHierarchy({ ...hierarchy, districtId, cityId: '' });
    void setFieldValue('districtId', districtId);
    void setFieldValue('cityId', '');
    if (includeRoute) void setFieldValue('routeId', '');
  };

  const onCity = (e: ChangeEvent<HTMLSelectElement>) => {
    const cityId = e.target.value;
    setHierarchy({ ...hierarchy, cityId });
    void setFieldValue('cityId', cityId);
    if (includeRoute) void setFieldValue('routeId', '');
  };

  return (
    <>
      <div className={PLACE_COL}>
        <ReqLabel required htmlFor="countryId">
          Country
        </ReqLabel>
        <Field
          as="select"
          id="countryId"
          name="countryId"
          className="form-select"
          disabled={readOnly}
          onChange={onCountry}
        >
          <option value="">Select country</option>
          {countries.map((c) => (
            <option key={c.countryId} value={String(c.countryId)}>
              {c.countryName}
            </option>
          ))}
        </Field>
        <MasterFieldError name="countryId" />
      </div>
      {level !== 'state' ? (
        <div className={PLACE_COL}>
          <ReqLabel required htmlFor="stateId">
            State
          </ReqLabel>
          <Field
            as="select"
            id="stateId"
            name="stateId"
            className="form-select"
            disabled={readOnly || !hierarchy.countryId}
            onChange={onState}
          >
            <option value="">{hierarchy.countryId ? 'Select state' : 'Select country first'}</option>
            {states.map((s) => (
              <option key={s.stateId} value={String(s.stateId)}>
                {s.stateName}
              </option>
            ))}
          </Field>
          <MasterFieldError name="stateId" />
        </div>
      ) : null}
      {level === 'city' || level === 'route' || level === 'area' ? (
        <div className={PLACE_COL}>
          <ReqLabel required htmlFor="districtId">
            District
          </ReqLabel>
          <Field
            as="select"
            id="districtId"
            name="districtId"
            className="form-select"
            disabled={readOnly || !hierarchy.stateId}
            onChange={onDistrict}
          >
            <option value="">{hierarchy.stateId ? 'Select district' : 'Select state first'}</option>
            {districts.map((d) => (
              <option key={d.districtId} value={String(d.districtId)}>
                {d.districtName}
              </option>
            ))}
          </Field>
          <MasterFieldError name="districtId" />
        </div>
      ) : null}
      {level === 'route' || level === 'area' ? (
        <div className={PLACE_COL}>
          <ReqLabel required htmlFor="cityId">
            City
          </ReqLabel>
          <Field
            as="select"
            id="cityId"
            name="cityId"
            className="form-select"
            disabled={readOnly || !hierarchy.districtId}
            onChange={onCity}
          >
            <option value="">{hierarchy.districtId ? 'Select city' : 'Select district first'}</option>
            {cities.map((c) => (
              <option key={c.cityId} value={String(c.cityId)}>
                {c.cityName}
              </option>
            ))}
          </Field>
          <MasterFieldError name="cityId" />
        </div>
      ) : null}
      {includeRoute ? (
        <div className={PLACE_COL}>
          <ReqLabel htmlFor="routeId">Route</ReqLabel>
          <Field
            as="select"
            id="routeId"
            name="routeId"
            className="form-select"
            disabled={readOnly || !hierarchy.cityId}
          >
            <option value="">Optional route</option>
            {routes.map((r) => (
              <option key={r.routeId} value={String(r.routeId)}>
                {r.routeName}
              </option>
            ))}
          </Field>
        </div>
      ) : null}
    </>
  );
}
