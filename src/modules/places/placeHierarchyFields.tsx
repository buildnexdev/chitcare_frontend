import { Field } from 'formik';
import { useState, type ChangeEvent } from 'react';
import { usePlaceHierarchyLookups } from './usePlaceHierarchyLookups';

export type PlaceHierarchySelection = {
  countryId: string;
  stateId: string;
  districtId: string;
  cityId: string;
};

type Level = 'state' | 'district' | 'city' | 'route' | 'area';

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
      <div className="col-md-6">
        <label className="form-label branch-form-label">
          Country <span className="req">*</span>
        </label>
        <Field as="select" name="countryId" className="form-select" disabled={readOnly} onChange={onCountry}>
          <option value="">Select country</option>
          {countries.map((c) => (
            <option key={c.countryId} value={String(c.countryId)}>
              {c.countryName}
            </option>
          ))}
        </Field>
      </div>
      {level !== 'state' ? (
        <div className="col-md-6">
          <label className="form-label branch-form-label">
            State <span className="req">*</span>
          </label>
          <Field
            as="select"
            name="stateId"
            className="form-select"
            disabled={readOnly || !hierarchy.countryId}
            onChange={onState}
          >
            <option value="">Select state</option>
            {states.map((s) => (
              <option key={s.stateId} value={String(s.stateId)}>
                {s.stateName}
              </option>
            ))}
          </Field>
        </div>
      ) : null}
      {level === 'city' || level === 'route' || level === 'area' ? (
        <div className="col-md-6">
          <label className="form-label branch-form-label">
            District <span className="req">*</span>
          </label>
          <Field
            as="select"
            name="districtId"
            className="form-select"
            disabled={readOnly || !hierarchy.stateId}
            onChange={onDistrict}
          >
            <option value="">Select district</option>
            {districts.map((d) => (
              <option key={d.districtId} value={String(d.districtId)}>
                {d.districtName}
              </option>
            ))}
          </Field>
        </div>
      ) : null}
      {level === 'route' || level === 'area' ? (
        <div className="col-md-6">
          <label className="form-label branch-form-label">
            City <span className="req">*</span>
          </label>
          <Field
            as="select"
            name="cityId"
            className="form-select"
            disabled={readOnly || !hierarchy.districtId}
            onChange={onCity}
          >
            <option value="">Select city</option>
            {cities.map((c) => (
              <option key={c.cityId} value={String(c.cityId)}>
                {c.cityName}
              </option>
            ))}
          </Field>
        </div>
      ) : null}
      {includeRoute ? (
        <div className="col-md-6">
          <label className="form-label branch-form-label">Route</label>
          <Field as="select" name="routeId" className="form-select" disabled={readOnly || !hierarchy.cityId}>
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